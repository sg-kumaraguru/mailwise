from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.routes.auth import get_current_user
from app.models import User, Account, RawEmail, ProcessedEmail, Task, Session as UserSession
from app.schemas.email import (
    EmailBase, EmailDetail, SendEmailRequest, ForwardEmailRequest,
    SuggestReplyResponse, SyncResponse, BulkDeleteSpamResponse
)
from app.services.gmail_service import GmailService
from app.services.sync_service import sync_account
from app.services.ai_service import AIService
from app.utils.gmail_parser import decode_gmail_body

router = APIRouter(prefix='/emails', tags=['emails'])


def get_session_for_account(db: Session, user_id: str, account_id: str) -> UserSession:
    session = db.query(UserSession).filter(
        UserSession.user_id == user_id,
        UserSession.account_id == account_id
    ).first()
    if not session:
        raise ValueError("No active session for this account")
    return session


@router.get("/", response_model=List[EmailBase])
def get_emails(
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
    view: str = Query("inbox"),
    account_id: Optional[str] = Query(None)
):
    if not account_id:
        raise HTTPException(status_code=400, detail="account_id is required")

    query = db.query(ProcessedEmail).join(RawEmail).filter(
        RawEmail.user_id == user.id,
        RawEmail.account_id == account_id
    )
    if view == "archive":
        query = query.filter(ProcessedEmail.archived == True)
    elif view == "spam":
        query = query.filter(
            ProcessedEmail.archived == False,
            ProcessedEmail.is_spam == True,
            ProcessedEmail.spam_confidence > 0.6
        )
    else:  # inbox
        query = query.filter(
            ProcessedEmail.archived == False,
            (ProcessedEmail.is_spam == False) | (ProcessedEmail.spam_confidence <= 0.6)
        )
    return query.order_by(ProcessedEmail.processed_at.desc()).limit(100).all()


@router.get("/counts")
def get_counts(
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
    account_id: Optional[str] = Query(None)
):
    if not account_id:
        raise HTTPException(status_code=400, detail="account_id is required")

    inbox = db.query(ProcessedEmail).join(RawEmail).filter(
        RawEmail.user_id == user.id,
        RawEmail.account_id == account_id,
        ProcessedEmail.archived == False,
        (ProcessedEmail.is_spam == False) | (ProcessedEmail.spam_confidence <= 0.6)
    ).count()

    spam = db.query(ProcessedEmail).join(RawEmail).filter(
        RawEmail.user_id == user.id,
        RawEmail.account_id == account_id,
        ProcessedEmail.archived == False,
        ProcessedEmail.is_spam == True,
        ProcessedEmail.spam_confidence > 0.6
    ).count()

    archive = db.query(ProcessedEmail).join(RawEmail).filter(
        RawEmail.user_id == user.id,
        RawEmail.account_id == account_id,
        ProcessedEmail.archived == True
    ).count()

    tasks = db.query(Task).filter(
        Task.user_id == user.id,
        Task.status == "pending"
    ).count()

    return {"inbox": inbox, "spam": spam, "archive": archive, "tasks": tasks}


@router.post("/send")
def send_email(
    data: SendEmailRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    account_id = data.account_id
    if not account_id:
        account = db.query(Account).filter(Account.user_id == user.id).first()
        if not account:
            raise HTTPException(status_code=400, detail="No linked account")
        account_id = account.id

    try:
        session = get_session_for_account(db, user.id, account_id)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

    service = GmailService(session, db)
    result = service.send_message(data.to, data.subject, data.body)
    if result:
        return {"status": "sent", "message_id": result.get("id")}
    raise HTTPException(status_code=500, detail="Failed to send email")


@router.post("/bulk-delete-spam", response_model=BulkDeleteSpamResponse)
def bulk_delete_spam(
    account_id: str,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    spam_emails = db.query(ProcessedEmail).join(RawEmail).filter(
        RawEmail.user_id == user.id,
        RawEmail.account_id == account_id,
        ProcessedEmail.archived == False,
        ProcessedEmail.is_spam == True,
        ProcessedEmail.spam_confidence > 0.6
    ).all()

    try:
        session = get_session_for_account(db, user.id, account_id)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

    service = GmailService(session, db)
    count = 0
    for e in spam_emails:
        try:
            service.delete_message(e.raw_email.gmail_message_id)
            db.delete(e)
            count += 1
        except Exception:
            continue
    db.commit()
    return {"deleted": count}


@router.post("/sync", response_model=SyncResponse)
def trigger_sync(
    account_id: str,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    try:
        session = get_session_for_account(db, user.id, account_id)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

    sync_account(session, db)
    return {"status": "success"}


@router.post("/{email_id}/suggest-reply", response_model=SuggestReplyResponse)
def suggest_reply_endpoint(
    email_id: str,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    email = db.query(ProcessedEmail).join(RawEmail).filter(
        ProcessedEmail.id == email_id,
        RawEmail.user_id == user.id
    ).first()
    if not email:
        raise HTTPException(status_code=404, detail="Email not found")

    account = db.query(Account).filter(Account.id == email.raw_email.account_id).first()
    my_name = account.name if account else user.email
    body = decode_gmail_body(email.raw_email.raw_payload)
    suggestion = AIService.suggest_reply(body, sender_name=email.sender_name, my_name=my_name)
    return {"suggestion": suggestion}


@router.get("/{email_id}", response_model=EmailDetail)
def get_email_detail(
    email_id: str,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    email = db.query(ProcessedEmail).join(RawEmail).filter(
        ProcessedEmail.id == email_id,
        RawEmail.user_id == user.id
    ).first()
    if not email:
        raise HTTPException(status_code=404, detail="Email not found")

    return {
        "id": email.id,
        "subject": email.subject,
        "sender_name": email.sender_name,
        "sender_email": email.sender_email,
        "summary": email.summary,
        "body": decode_gmail_body(email.raw_email.raw_payload),
        "priority": email.priority,
        "priority_reason": email.priority_reason,
        "category": email.category,
        "is_spam": email.is_spam,
        "spam_confidence": email.spam_confidence,
        "processed_at": email.processed_at,
        "archived": email.archived
    }


@router.post("/{email_id}/archive")
def archive_email(
    email_id: str,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    email = db.query(ProcessedEmail).join(RawEmail).filter(
        ProcessedEmail.id == email_id,
        RawEmail.user_id == user.id
    ).first()
    if not email:
        raise HTTPException(status_code=404, detail="Email not found")

    try:
        session = get_session_for_account(db, user.id, email.raw_email.account_id)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

    service = GmailService(session, db)
    service.archive_message(email.raw_email.gmail_message_id)
    email.archived = True
    db.commit()
    return {"status": "archived"}


@router.post("/{email_id}/delete")
def delete_email(
    email_id: str,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    email = db.query(ProcessedEmail).join(RawEmail).filter(
        ProcessedEmail.id == email_id,
        RawEmail.user_id == user.id
    ).first()
    if not email:
        raise HTTPException(status_code=404, detail="Email not found")

    try:
        session = get_session_for_account(db, user.id, email.raw_email.account_id)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

    service = GmailService(session, db)
    service.delete_message(email.raw_email.gmail_message_id)
    db.delete(email)
    db.commit()
    return {"status": "deleted"}


@router.post("/{email_id}/forward")
def forward_email(
    email_id: str,
    data: ForwardEmailRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    email_record = db.query(ProcessedEmail).join(RawEmail).filter(
        ProcessedEmail.id == email_id,
        RawEmail.user_id == user.id
    ).first()
    if not email_record:
        raise HTTPException(status_code=404, detail="Email not found")

    try:
        session = get_session_for_account(db, user.id, email_record.raw_email.account_id)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

    service = GmailService(session, db)
    if data.to == "reply":
        result = service.reply_to_message(email_record.raw_email.gmail_message_id, data.comment or "")
    else:
        result = service.forward_message(email_record.raw_email.gmail_message_id, data.to, data.comment or "")
    if result:
        return {"status": "success", "message_id": result.get("id")}
    raise HTTPException(status_code=500, detail="Failed to forward")
