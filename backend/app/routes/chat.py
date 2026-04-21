from sqlalchemy import or_
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.routes.auth import get_current_user
from app.models import User, ProcessedEmail, RawEmail
from app.schemas.chat import ChatQuery, ChatResponse, ChatSource
from app.services.ai_service import AIService
from app.services.vector_service import VectorService

router = APIRouter(prefix='/chat', tags=['chat'])


@router.post("/query", response_model=ChatResponse)
def chat_query(
    data: ChatQuery,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    query_embedding = AIService.generate_embedding(data.query)
    v_service = VectorService(data.account_id)
    vector_results = v_service.search(query_embedding, top_k=7)

    # Keyword fallback
    words = [w.strip() for w in data.query.split() if len(w.strip()) > 3]
    kw_results = []
    if words:
        filters = [ProcessedEmail.subject.ilike(f"%{w}%") for w in words]
        filters += [RawEmail.snippet.ilike(f"%{w}%") for w in words]
        kw_records = db.query(ProcessedEmail).join(RawEmail).filter(
            RawEmail.user_id == user.id,
            RawEmail.account_id == data.account_id,
            or_(*filters)
        ).limit(5).all()
        for r in kw_records:
            kw_results.append({
                "metadata": {
                    "processed_email_id": r.id,
                    "text_content": f"From: {r.sender_name} ({r.sender_email})\nSubject: {r.subject}\nSummary: {r.summary}"
                }
            })

    all_results = vector_results + kw_results
    seen_ids = set()
    context_parts = []
    sources_detailed = []

    for r in all_results:
        rid = r["metadata"]["processed_email_id"]
        if rid in seen_ids:
            continue
        email_record = db.query(ProcessedEmail).join(RawEmail).filter(
            ProcessedEmail.id == rid,
            RawEmail.user_id == user.id,
            RawEmail.account_id == data.account_id
        ).first()
        if email_record:
            ctx = f"Sender: {email_record.sender_name} <{email_record.sender_email}>\n"
            ctx += f"Subject: {email_record.subject}\n"
            ctx += f"Summary: {email_record.summary}\n"
            context_parts.append(ctx)
            sources_detailed.append(ChatSource(email_id=rid, subject=email_record.subject))
            seen_ids.add(rid)

    context = "\n---\n".join([f"Email {i+1}:\n{text}" for i, text in enumerate(context_parts[:10])])
    prompt = f"""You are MailWise AI, a professional Gmail assistant.
Use the following email context to answer the user's question.

Context:
{context}

User Query: {data.query}

Answer clearly and cite the sender and subject."""
    answer = AIService.chat_completion(prompt)
    return ChatResponse(
        answer=answer or "I'm sorry, I couldn't find any relevant emails to answer that.",
        sources=sources_detailed
    )
