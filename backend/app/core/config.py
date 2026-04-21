import os
from pathlib import Path
from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent.parent.parent
load_dotenv(BASE_DIR / ".env")


class Settings:
    DATABASE_URL: str = os.getenv("DATABASE_URL", f"sqlite:///{BASE_DIR}/data/mailwise_db.sqlite")

    JWT_SECRET_KEY: str = os.getenv("JWT_SECRET_KEY", "super-secret-mailwise-key")
    JWT_ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24 * 7  # 1 week

    CORS_ORIGINS: list = [
        "http://localhost:5173",
        "http://localhost:5000",
        "http://127.0.0.1:5000",
    ]

    GOOGLE_CLIENT_ID: str = os.getenv("GOOGLE_CLIENT_ID", "")
    GOOGLE_CLIENT_SECRET: str = os.getenv("GOOGLE_CLIENT_SECRET", "")
    GOOGLE_REDIRECT_URI: str = os.getenv("GOOGLE_REDIRECT_URI", "http://localhost:8000/auth/callback")
    FRONTEND_URL: str = os.getenv("FRONTEND_URL", "http://localhost:5173")

    GROQ_API_KEY: str = os.getenv("GROQ_API_KEY", "")

    DATA_DIR: Path = BASE_DIR / "data"
    VECTOR_DIR: Path = DATA_DIR / "vectors"
    MODEL_CACHE_DIR: Path = DATA_DIR / "models"

    SYNC_INTERVAL_MINUTES: int = 10


settings = Settings()

settings.DATA_DIR.mkdir(exist_ok=True)
settings.VECTOR_DIR.mkdir(exist_ok=True)
settings.MODEL_CACHE_DIR.mkdir(exist_ok=True)
