import enum
from datetime import datetime
from sqlalchemy import Column, String, DateTime, Text, Boolean, Float, ForeignKey, Enum, Integer
from sqlalchemy.orm import relationship

from app.models.base import Base, generate_uuid, TimestampMixin


class ContentTypeEnum(str, enum.Enum):
    summary = "summary"
    body = "body"


class RawEmail(Base, TimestampMixin):
    __tablename__ = "raw_emails"

    id = Column(String, primary_key=True, default=generate_uuid)
    user_id = Column(String, ForeignKey("users.id"))
    account_id = Column(String, ForeignKey("accounts.id"), nullable=True)
    gmail_message_id = Column(String, index=True)
    thread_id = Column(String, index=True)
    raw_payload = Column(Text)
    snippet = Column(Text)
    internal_date = Column(DateTime)

    # Relationships
    user = relationship("User", back_populates="raw_emails")
    account = relationship("Account", back_populates="raw_emails")
    processed_email = relationship("ProcessedEmail", back_populates="raw_email", uselist=False, cascade="all, delete-orphan")
    tasks = relationship("Task", back_populates="source_email")


class ProcessedEmail(Base, TimestampMixin):
    __tablename__ = "processed_emails"

    id = Column(String, primary_key=True, default=generate_uuid)
    raw_email_id = Column(String, ForeignKey("raw_emails.id"), unique=True)
    sender_email = Column(String)
    sender_name = Column(String)
    subject = Column(String)
    summary = Column(Text)
    priority = Column(String)
    priority_reason = Column(Text)
    category = Column(String)
    is_spam = Column(Boolean, default=False)
    spam_confidence = Column(Float, default=0.0)
    processed_at = Column(DateTime, default=datetime.utcnow)
    archived = Column(Boolean, default=False)

    # Relationships
    raw_email = relationship("RawEmail", back_populates="processed_email")
    embeddings = relationship("EmailEmbedding", back_populates="processed_email", cascade="all, delete-orphan")


class EmailEmbedding(Base, TimestampMixin):
    __tablename__ = "email_embeddings"

    id = Column(String, primary_key=True, default=generate_uuid)
    processed_email_id = Column(String, ForeignKey("processed_emails.id"))
    content_type = Column(Enum(ContentTypeEnum))
    chunk_index = Column(Integer, default=0)
    text_content = Column(Text)
    embedding_json = Column(Text)

    processed_email = relationship("ProcessedEmail", back_populates="embeddings")
