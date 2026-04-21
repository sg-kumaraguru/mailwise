from sqlalchemy.orm import declarative_base
import uuid
from datetime import datetime
from sqlalchemy import Column, String, DateTime

Base = declarative_base()


def generate_uuid():
    return str(uuid.uuid4())


class TimestampMixin:
    created_at = Column(DateTime, default=datetime.utcnow)
