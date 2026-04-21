from sqlalchemy import Column, String, DateTime, ForeignKey
from sqlalchemy.orm import relationship

from app.models.base import Base, generate_uuid, TimestampMixin


class Session(Base, TimestampMixin):
    __tablename__ = "sessions"

    id = Column(String, primary_key=True, default=generate_uuid)
    account_id = Column(String, ForeignKey("accounts.id"))
    user_id = Column(String, ForeignKey("users.id"))
    refresh_token = Column(String)
    access_token = Column(String)
    token_expiry = Column(DateTime)

    account = relationship("Account", back_populates="sessions")
