"""Application configuration loaded from environment variables."""

import os
from pathlib import Path
from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent.parent
load_dotenv(BASE_DIR / ".env")


def normalize_database_url(url: str) -> str:
    """Ensure SQLAlchemy uses the psycopg v3 driver for postgres:// and postgresql:// URLs."""
    if url.startswith("postgres://"):
        return "postgresql+psycopg://" + url[len("postgres://") :]
    if url.startswith("postgresql://"):
        return "postgresql+psycopg://" + url[len("postgresql://") :]
    return url


DATABASE_URL: str = normalize_database_url(
    os.getenv(
        "DATABASE_URL",
        "postgresql+psycopg://localhost:5432/portfolio_db",
    )
)
ADMIN_PASSWORD: str = os.getenv("ADMIN_PASSWORD", "portfolio2026")
SECRET_KEY: str = os.getenv("SECRET_KEY", "dev-portfolio-secret-change-in-prod")
TOKEN_TTL_SECONDS: int = int(os.getenv("TOKEN_TTL_SECONDS", "86400"))

UPLOAD_DIR: Path = BASE_DIR / "uploads"
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
STATIC_DIR: Path = BASE_DIR / "static"
STATIC_DIR.mkdir(parents=True, exist_ok=True)

MAX_UPLOAD_BYTES: int = 5 * 1024 * 1024  # 5 MB
MAX_RESUME_BYTES: int = 10 * 1024 * 1024  # 10 MB
ALLOWED_IMAGE_MIME_TYPES: dict[str, str] = {
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".png": "image/png",
    ".webp": "image/webp",
    ".gif": "image/gif",
}
ALLOWED_IMAGE_EXTENSIONS: set[str] = set(ALLOWED_IMAGE_MIME_TYPES.keys())

ALLOWED_ROOT_MEDIA: set[str] = {
    "favicon.jpeg",
    "profile1.jpeg",
    "project1.jpeg",
    "project2.jpg",
    "project3.jpeg",
    "project4.jpg",
    "project5.jpg",
    "project6.jpg",
    "project7.jpeg",
}
RESUME_FILENAME: str = "THRINAADH_VARMA_GUNJE_RESUME.pdf"

# Admin notification channels (Email via SMTP, Phone SMS/WhatsApp via Twilio, Push via ntfy)
ADMIN_NOTIFY_EMAIL: str = os.getenv("ADMIN_NOTIFY_EMAIL", "gunjethrinaadhvarma999@gmail.com").strip()
SMTP_HOST: str = os.getenv("SMTP_HOST", "smtp.gmail.com").strip()
SMTP_PORT: int = int(os.getenv("SMTP_PORT", "587"))
SMTP_USER: str = os.getenv("SMTP_USER", "").strip()
SMTP_PASSWORD: str = os.getenv("SMTP_PASSWORD", "").strip()
SMTP_FROM_EMAIL: str = os.getenv("SMTP_FROM_EMAIL", SMTP_USER).strip()

ADMIN_NOTIFY_PHONE: str = os.getenv("ADMIN_NOTIFY_PHONE", "+917660900899").strip()
TWILIO_ACCOUNT_SID: str = os.getenv("TWILIO_ACCOUNT_SID", "").strip()
TWILIO_AUTH_TOKEN: str = os.getenv("TWILIO_AUTH_TOKEN", "").strip()
TWILIO_FROM_NUMBER: str = os.getenv("TWILIO_FROM_NUMBER", "").strip()

NTFY_TOPIC: str = os.getenv("NTFY_TOPIC", "").strip()
