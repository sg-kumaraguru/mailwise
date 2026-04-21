from app.routes.auth import router as auth_router
from app.routes.accounts import router as accounts_router
from app.routes.emails import router as emails_router
from app.routes.tasks import router as tasks_router
from app.routes.chat import router as chat_router
from app.routes.settings import router as settings_router

__all__ = [
    "auth_router",
    "accounts_router",
    "emails_router",
    "tasks_router",
    "chat_router",
    "settings_router",
]
