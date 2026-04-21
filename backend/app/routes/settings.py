import json
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.routes.auth import get_current_user
from app.models import User, UserSettings
from app.schemas.settings import SettingsResponse, SettingsUpdate

router = APIRouter(prefix='/settings', tags=['settings'])


@router.get("/", response_model=SettingsResponse)
def get_settings(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    settings = db.query(UserSettings).filter(UserSettings.user_id == user.id).first()
    if not settings:
        settings = UserSettings(user_id=user.id)
        db.add(settings)
        db.commit()
        db.refresh(settings)
    return {
        "priority_rules": settings.priority_rules,
        "categories": json.loads(settings.categories)
    }


@router.patch("/", response_model=SettingsResponse)
def update_settings(
    data: SettingsUpdate,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    settings = db.query(UserSettings).filter(UserSettings.user_id == user.id).first()
    if not settings:
        settings = UserSettings(user_id=user.id)
        db.add(settings)

    if data.priority_rules is not None:
        settings.priority_rules = data.priority_rules
    if data.categories is not None:
        settings.categories = json.dumps(data.categories)

    db.commit()
    db.refresh(settings)
    return {
        "priority_rules": settings.priority_rules,
        "categories": json.loads(settings.categories)
    }
