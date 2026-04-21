import enum
from sqlalchemy import Column, String, Text, DateTime, ForeignKey, Enum
from sqlalchemy.orm import relationship

from app.models.base import Base, generate_uuid, TimestampMixin


class TaskPriorityEnum(str, enum.Enum):
    low = "low"
    medium = "medium"
    high = "high"


class TaskStatusEnum(str, enum.Enum):
    pending = "pending"
    completed = "completed"


class Task(Base, TimestampMixin):
    __tablename__ = "tasks"

    id = Column(String, primary_key=True, default=generate_uuid)
    user_id = Column(String, ForeignKey("users.id"))
    account_id = Column(String, ForeignKey("accounts.id"), nullable=True)
    source_email_id = Column(String, ForeignKey("raw_emails.id"), nullable=True)
    title = Column(String)
    description = Column(Text)
    due_date = Column(DateTime, nullable=True)
    deadline = Column(String, nullable=True)
    priority = Column(Enum(TaskPriorityEnum), default=TaskPriorityEnum.medium)
    status = Column(Enum(TaskStatusEnum), default=TaskStatusEnum.pending)

    user = relationship("User", back_populates="tasks")
    account = relationship("Account", back_populates="tasks")
    source_email = relationship("RawEmail", back_populates="tasks")
