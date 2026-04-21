from sqlalchemy import Column, String, ForeignKey
from sqlalchemy.orm import relationship

from app.models.base import Base, generate_uuid, TimestampMixin


class Account(Base, TimestampMixin):
    __tablename__ = "accounts"

    id = Column(String, primary_key=True, default=generate_uuid)
    user_id = Column(String, ForeignKey("users.id"), unique=True, nullable=False)  # One-to-one
    google_id = Column(String, unique=True, index=True)
    email = Column(String, unique=True, index=True)
    name = Column(String)

    # Relationships
    user = relationship("User", back_populates="account")
    sessions = relationship("Session", back_populates="account", cascade="all, delete-orphan")
    raw_emails = relationship("RawEmail", back_populates="account", cascade="all, delete-orphan")
    tasks = relationship("Task", back_populates="account", cascade="all, delete-orphan")
