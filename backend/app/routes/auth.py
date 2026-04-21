import os
from fastapi import APIRouter, Depends, HTTPException, Request
from fastapi.responses import RedirectResponse
from sqlalchemy.orm import Session

from google_auth_oauthlib.flow import Flow
from googleapiclient.discovery import build

from app.core.config import settings
from app.core.database import get_db
from app.core.security import create_user_token, decode_token
from app.models import User, Account, Session as UserSession
from app.schemas.auth import UserResponse

router = APIRouter(prefix='/gmail', tags=['auth'])

os.environ["OAUTHLIB_INSECURE_TRANSPORT"] = "1"

SCOPES = [
    "openid",
    "https://www.googleapis.com/auth/userinfo.email",
    "https://www.googleapis.com/auth/userinfo.profile",
    "https://www.googleapis.com/auth/gmail.readonly",
    "https://www.googleapis.com/auth/gmail.send",
    "https://www.googleapis.com/auth/gmail.modify"
]
auth_state = {}


def get_flow():
    flow = Flow.from_client_config(
        {
            "web": {
                "client_id": settings.GOOGLE_CLIENT_ID,
                "client_secret": settings.GOOGLE_CLIENT_SECRET,
                "auth_uri": "https://accounts.google.com/o/oauth2/auth",
                "token_uri": "https://oauth2.googleapis.com/token",
                "redirect_uris": [settings.GOOGLE_REDIRECT_URI]
            }
        },
        scopes=SCOPES
    )
    flow.redirect_uri = settings.GOOGLE_REDIRECT_URI
    return flow


@router.get("/google")
def connect_google():
    flow = get_flow()
    url, state = flow.authorization_url(access_type="offline", prompt="consent")
    auth_state[state] = {"code_verifier": flow.code_verifier}
    return RedirectResponse(url)


@router.get("/callback")
def callback(request: Request, db: Session = Depends(get_db)):
    state = request.query_params.get("state")
    data = auth_state.pop(state, None)
    if not data:
        raise HTTPException(status_code=400, detail="Invalid state or session expired")

    flow = get_flow()
    flow.code_verifier = data.get("code_verifier")
    auth_url = str(request.url)
    if "localhost" in auth_url and auth_url.startswith("https"):
        auth_url = auth_url.replace("https", "http", 1)
    flow.fetch_token(authorization_response=auth_url)

    creds = flow.credentials
    service = build("oauth2", "v2", credentials=creds)
    profile = service.userinfo().get().execute()

    google_id = profile["id"]
    email = profile["email"]
    name = profile["name"]

    user = db.query(User).filter(User.email == email).first()
    if not user:
        user = User(email=email)
        db.add(user)
        db.commit()
        db.refresh(user)
    else:
        pass

    account = db.query(Account).filter(Account.google_id == google_id).first()
    if not account:
        account = Account(google_id=google_id, email=email, name=name, user_id=user.id)
        db.add(account)
    else:
        account.user_id = user.id
    db.commit()
    db.refresh(account)

    refresh_token = creds.refresh_token
    if not refresh_token:
        old_session = db.query(UserSession).filter(UserSession.account_id == account.id).first()
        if old_session:
            refresh_token = old_session.refresh_token

    db_session = UserSession(
        account_id=account.id,
        user_id=user.id,
        refresh_token=refresh_token,
        access_token=creds.token,
        token_expiry=creds.expiry
    )
    db.add(db_session)
    db.commit()

    jwt_token = create_user_token(user.id)
    frontend_url = settings.FRONTEND_URL
    return RedirectResponse(f"{frontend_url}/dashboard?token={jwt_token}&connected=true")


# Dependency to get current user from token
async def get_current_user(
    request: Request,
    db: Session = Depends(get_db)
) -> User:
    from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
    security = HTTPBearer(auto_error=False)
    credentials: HTTPAuthorizationCredentials = await security(request)
    token = None
    if credentials:
        token = credentials.credentials
    else:
        token = request.query_params.get("token")

    if not token:
        raise HTTPException(status_code=401, detail="Authentication credentials missing.")

    payload = decode_token(token)
    if not payload:
        raise HTTPException(status_code=401, detail="Invalid or expired token")

    user_id = payload.get("user_id") or payload.get("sub")
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=401, detail="User not found")
    return user


@router.get("/user", response_model=UserResponse)
def me(user: User = Depends(get_current_user)):
    return {"id": user.id, "email": user.email}


@router.get("/me")
def get_linked_accounts(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    accounts = db.query(Account).filter(Account.user_id == user.id).all()
    return accounts


@router.post("/logout")
def logout_account(account_id: str, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    db.query(UserSession).filter(
        UserSession.account_id == account_id,
        UserSession.user_id == user.id
    ).delete()
    db.commit()
    return {"status": "logged_out"}
