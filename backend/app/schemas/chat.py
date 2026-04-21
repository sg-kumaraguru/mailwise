from typing import List, Optional
from pydantic import BaseModel


class ChatQuery(BaseModel):
    query: str
    account_id: str


class ChatSource(BaseModel):
    email_id: str
    subject: Optional[str] = None


class ChatResponse(BaseModel):
    answer: str
    sources: List[ChatSource]
