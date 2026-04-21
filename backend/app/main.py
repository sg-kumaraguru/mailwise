from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager

from app.core.config import settings
from app.core.database import engine
from app.models.base import Base
from app.core.worker import start_worker
from app.routes import (
    auth_router,
    accounts_router,
    emails_router,
    tasks_router,
    chat_router,
    settings_router,
)


@asynccontextmanager
async def lifespan(app: FastAPI):

    Base.metadata.create_all(bind=engine)
    start_worker()
    yield


app = FastAPI(title="MailWise API", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include routers
app.include_router(auth_router)
app.include_router(accounts_router)
app.include_router(emails_router)
app.include_router(tasks_router)
app.include_router(chat_router)
app.include_router(settings_router)


@app.get("/")
def root():
    return {"name": "MailWise API", "status": "running"}


if __name__ == "__main__":
    import uvicorn

    uvicorn.run("app.main:app", host="0.0.0.0", port=8000, reload=True)
