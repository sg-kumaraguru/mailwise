from sqlalchemy.orm import Session

from app.core.database import SessionLocal
from app.models import Session as UserSession, RawEmail
from app.services.gmail_service import GmailService
from app.services.email_processor import process_email


def sync_all_accounts():
    db = SessionLocal()
    try:
        sessions = db.query(UserSession).all()
        print(f"🔄 Syncing {len(sessions)} account(s)...")
        for session in sessions:
            try:
                sync_account(session, db)
            except Exception as e:
                print(f"❌ Sync Error for session {session.id}: {e}")
    finally:
        db.close()


def sync_account(session: UserSession, db: Session):
    service = GmailService(session, db)

    messages = service.list_messages(max_results=20)
    print(f"📧 Found {len(messages)} messages for account {session.account_id}")

    for msg_info in messages:
        try:
            existing_raw = db.query(RawEmail).filter(
                RawEmail.gmail_message_id == msg_info["id"]
            ).first()

            if existing_raw:
                # Check if processed email exists
                if not existing_raw.processed_email:
                    process_email(existing_raw, db)
                continue

            full_msg = service.get_message(msg_info["id"])
            if not full_msg:
                continue

            import json
            from datetime import datetime

            raw = RawEmail(
                user_id=session.user_id,
                account_id=session.account_id,
                gmail_message_id=full_msg["id"],
                thread_id=full_msg["threadId"],
                raw_payload=json.dumps(full_msg),
                snippet=full_msg.get("snippet", ""),
                internal_date=datetime.fromtimestamp(int(full_msg["internalDate"]) / 1000)
            )
            db.add(raw)
            db.commit()
            db.refresh(raw)

            process_email(raw, db)

        except Exception as e:
            print(f"Error processing message {msg_info.get('id')}: {e}")
            db.rollback()
