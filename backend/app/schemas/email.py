from typing import Optional
from datetime import datetime
from pydantic import BaseModel


class EmailBase(BaseModel):
    id: str
    subject: Optional[str] = None
    sender_name: Optional[str] = None
    sender_email: Optional[str] = None
    summary: Optional[str] = None
    priority: Optional[str] = "low"
    priority_reason: Optional[str] = None
    category: Optional[str] = None
    is_spam: bool = False
    spam_confidence: float = 0.0
    processed_at: datetime
    archived: bool = False

    class Config:
        from_attributes = True


class EmailDetail(EmailBase):
    body: Optional[str] = None


class SendEmailRequest(BaseModel):
    account_id: Optional[str] = None
    to: str
    subject: str
    body: str


class ForwardEmailRequest(BaseModel):
    to: str
    comment: Optional[str] = ""


class SuggestReplyResponse(BaseModel):
    suggestion: str


class SyncResponse(BaseModel):
    status: str


class BulkDeleteSpamResponse(BaseModel):
    deleted: int
