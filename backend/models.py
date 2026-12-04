"""SQLAlchemy ORM models for portfolio projects, profile, experiences, and contact messages."""

from datetime import datetime
from sqlalchemy import Boolean, DateTime, Integer, LargeBinary, String, Text, func
from sqlalchemy.orm import Mapped, mapped_column

from backend.database import Base


class Project(Base):
    """Represents a portfolio project stored in PostgreSQL."""

    __tablename__ = "projects"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    tools: Mapped[str] = mapped_column(String(300), nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    category: Mapped[str] = mapped_column(String(100), nullable=False, default="AI / ML")
    image_url: Mapped[str | None] = mapped_column(String(500), nullable=True)
    image_bytes: Mapped[bytes | None] = mapped_column(LargeBinary, nullable=True)
    image_mime: Mapped[str | None] = mapped_column(String(100), nullable=True)
    live_url: Mapped[str | None] = mapped_column(String(500), nullable=True)
    github_url: Mapped[str | None] = mapped_column(String(500), nullable=True)
    is_existing: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    display_order: Mapped[int] = mapped_column(Integer, nullable=False, default=100)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
    )
    updated_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True),
        onupdate=func.now(),
        nullable=True,
    )


class ContactMessage(Base):
    """Represents a message submitted via the portfolio contact form."""

    __tablename__ = "contact_messages"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    name: Mapped[str] = mapped_column(String(150), nullable=False)
    email: Mapped[str] = mapped_column(String(255), nullable=False)
    phone: Mapped[str] = mapped_column(String(50), nullable=False)
    message: Mapped[str] = mapped_column(Text, nullable=False)
    is_read: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
    )


class PortfolioProfile(Base):
    """Singleton profile record storing editable bio, profile image, and resume PDF."""

    __tablename__ = "portfolio_profile"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, default=1)
    full_name: Mapped[str] = mapped_column(
        String(150), nullable=False, default="Gunje Thrinaadh Varma"
    )
    status_badge: Mapped[str] = mapped_column(
        String(180), nullable=False, default="Final-Year B.Tech CSE • AI/ML Engineer"
    )
    headline: Mapped[str] = mapped_column(
        String(280),
        nullable=False,
        default="Building intelligent, production-ready Machine Learning, Computer Vision, and Generative AI systems.",
    )
    bio: Mapped[str] = mapped_column(
        Text,
        nullable=False,
        default="Final-year Computer Science student at IIIT Ongole (RGUKT) focused on transforming complex data and neural architectures into scalable real-world applications.",
    )
    profile_image_url: Mapped[str | None] = mapped_column(
        String(500), nullable=True, default="/media/profile1.jpeg"
    )
    profile_image_bytes: Mapped[bytes | None] = mapped_column(LargeBinary, nullable=True)
    profile_image_mime: Mapped[str | None] = mapped_column(String(100), nullable=True)
    resume_filename: Mapped[str] = mapped_column(
        String(255),
        nullable=False,
        default="GUNJE_THRINAADH_VARMA_RESUME_06_06_2026.pdf",
    )
    resume_bytes: Mapped[bytes | None] = mapped_column(LargeBinary, nullable=True)
    updated_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True),
        onupdate=func.now(),
        nullable=True,
    )


class Experience(Base):
    """Represents a job role or internship entry stored in PostgreSQL."""

    __tablename__ = "experiences"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    entry_type: Mapped[str] = mapped_column(String(30), nullable=False, default="Internship")
    role: Mapped[str] = mapped_column(String(200), nullable=False)
    organization: Mapped[str] = mapped_column(String(200), nullable=False)
    subtitle: Mapped[str | None] = mapped_column(String(250), nullable=True)
    location: Mapped[str | None] = mapped_column(String(120), nullable=True)
    period: Mapped[str] = mapped_column(String(100), nullable=False)
    highlights: Mapped[str] = mapped_column(Text, nullable=False)
    is_current: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    display_order: Mapped[int] = mapped_column(Integer, nullable=False, default=100)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
    )
    updated_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True),
        onupdate=func.now(),
        nullable=True,
    )
