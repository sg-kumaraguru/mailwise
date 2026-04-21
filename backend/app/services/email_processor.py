import json
import re
from sqlalchemy.orm import Session

from app.models import (
    RawEmail, ProcessedEmail, EmailEmbedding, ContentTypeEnum,
    Task, UserSettings
)
from app.services.ai_service import AIService
from app.services.vector_service import VectorService


def process_email(raw: RawEmail, db: Session):
    try:
        settings = db.query(UserSettings).filter(
            UserSettings.user_id == raw.user_id
        ).first()

        if not settings:
            settings = UserSettings(user_id=raw.user_id)
            db.add(settings)
            db.commit()
            db.refresh(settings)

        ai_data = AIService.analyze_email(raw.snippet, user_settings=settings) or {}

        full_msg = json.loads(raw.raw_payload)
        headers = full_msg.get("payload", {}).get("headers", [])
        header_map = {h["name"].lower(): h["value"] for h in headers}

        subject = header_map.get("subject", "(No Subject)")
        from_header = header_map.get("from", "")

        sender_name = from_header
        sender_email = from_header
        match = re.search(r'(.*)<(.*)>', from_header)
        if match:
            sender_name = match.group(1).strip()
            sender_email = match.group(2).strip()

        processed = ProcessedEmail(
            raw_email_id=raw.id,
            sender_email=sender_email or ai_data.get("sender", "Unknown"),
            sender_name=sender_name or ai_data.get("sender", "Unknown Sender"),
            subject=subject if subject != "(No Subject)" else ai_data.get("subject", "(No Subject)"),
            summary=ai_data.get("summary", raw.snippet[:200] if raw.snippet else ""),
            priority=ai_data.get("priority", "low"),
            priority_reason=ai_data.get("priority_reason", ""),
            category=ai_data.get("category", "Inbox"),
            is_spam=ai_data.get("is_spam", False),
            spam_confidence=ai_data.get("spam_confidence", 0.0)
        )
        db.add(processed)
        db.commit()
        db.refresh(processed)

        for task_data in ai_data.get("tasks", []):
            if task_data.get("title"):
                task = Task(
                    user_id=raw.user_id,
                    account_id=raw.account_id,
                    source_email_id=raw.id,
                    title=task_data.get("title", "Untitled Task"),
                    description=task_data.get("description", ""),
                    deadline=task_data.get("deadline"),
                    priority=ai_data.get("priority", "medium")
                )
                db.add(task)

        text_to_embed = processed.summary or raw.snippet or processed.subject
        if text_to_embed:
            embedding_vec = AIService.generate_embedding(text_to_embed)

            emb = EmailEmbedding(
                processed_email_id=processed.id,
                content_type=ContentTypeEnum.summary,
                text_content=text_to_embed[:1000],
                embedding_json=json.dumps(embedding_vec)
            )
            db.add(emb)
            db.commit()

            try:
                v_service = VectorService(raw.account_id or "default")
                v_service.add_vector(embedding_vec, {
                    "processed_email_id": processed.id,
                    "text_content": text_to_embed[:500],
                    "subject": processed.subject,
                    "sender": processed.sender_name
                })
            except Exception as e:
                print(f"Vector store error (non-critical): {e}")

        print(f"Processed: {processed.subject[:50]}...")

    except Exception as e:
        print(f"Error processing email {raw.id}: {e}")
        db.rollback()
        raise
