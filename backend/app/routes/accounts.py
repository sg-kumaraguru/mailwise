from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.routes.auth import get_current_user
from app.models import User, Account

router = APIRouter(prefix='/accounts', tags=['accounts'])


@router.get("/")
def list_accounts(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    accounts = db.query(Account).filter(Account.user_id == user.id).all()
    return [{"id": a.id, "email": a.email, "name": a.name} for a in accounts]


@router.delete("/{account_id}")
def remove_account(account_id: str, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    account = db.query(Account).filter(
        Account.id == account_id,
        Account.user_id == user.id
    ).first()
    if account:
        db.delete(account)
        db.commit()
    return {"status": "removed"}
