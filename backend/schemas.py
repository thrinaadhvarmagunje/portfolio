"""Pydantic request and response schemas with URL sanitization."""

from datetime import datetime
from urllib.parse import urlparse
from pydantic import BaseModel, ConfigDict, Field, field_validator


def normalize_optional_http_url(value: str | None) -> str | None:
    """Validate and normalize an optional HTTP/HTTPS URL."""
    if value is None:
        return None
    cleaned = value.strip()
    if not cleaned:
        return None
    parsed = urlparse(cleaned)
    if parsed.scheme not in {"http", "https"} or not parsed.netloc:
        raise ValueError("URL must start with http:// or https://")
    return cleaned


def normalize_optional_image_url(value: str | None) -> str | None:
    """Allow safe HTTP/HTTPS URLs or local /media/ and /uploads/ paths."""
    if value is None:
        return None
    cleaned = value.strip()
    if not cleaned:
        return None
    if cleaned.startswith(("/media/", "/uploads/", "/api/projects/", "/api/profile/")):
        return cleaned
    return normalize_optional_http_url(cleaned)


class ProjectOut(BaseModel):
    """Serialized project returned to the frontend."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    title: str
    tools: str
    description: str
    category: str
    image_url: str | None
    live_url: str | None
    github_url: str | None
    is_existing: bool
    display_order: int
    created_at: datetime
    updated_at: datetime | None


class ContactCreate(BaseModel):
    """Incoming payload from the portfolio contact form."""

    name: str = Field(..., min_length=2, max_length=150)
    email: str = Field(..., min_length=5, max_length=255)
    phone: str = Field(..., min_length=5, max_length=50)
    message: str = Field(..., min_length=5, max_length=3000)

    @field_validator("name", "phone", "message")
    @classmethod
    def strip_required(cls, v: str) -> str:
        cleaned = v.strip()
        if not cleaned:
            raise ValueError("Field cannot be empty")
        return cleaned

    @field_validator("email")
    @classmethod
    def validate_email(cls, v: str) -> str:
        cleaned = v.strip()
        if "@" not in cleaned or "." not in cleaned.split("@")[-1]:
            raise ValueError("Please enter a valid email address")
        return cleaned


class ContactOut(BaseModel):
    """Serialized contact submission for admin review."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    email: str
    phone: str
    message: str
    is_read: bool
    notification_status: str = "saved_in_inbox"
    created_at: datetime


class AdminLoginRequest(BaseModel):
    """Admin authentication request."""

    password: str = Field(..., min_length=1, max_length=200)


class AdminLoginResponse(BaseModel):
    """Signed admin token response."""

    token: str
    expires_in: int


class ProfileOut(BaseModel):
    """Serialized portfolio owner profile metadata."""

    model_config = ConfigDict(from_attributes=True)

    full_name: str
    status_badge: str
    headline: str
    bio: str
    profile_image_url: str | None
    resume_filename: str
    has_custom_resume: bool = False
    updated_at: datetime | None


class ExperiencePayload(BaseModel):
    """Validated payload for creating or updating a job or internship entry."""

    entry_type: str = Field(default="Internship", max_length=30)
    role: str = Field(..., min_length=2, max_length=200)
    organization: str = Field(..., min_length=2, max_length=200)
    subtitle: str | None = Field(default=None, max_length=250)
    location: str | None = Field(default=None, max_length=120)
    period: str = Field(..., min_length=2, max_length=100)
    highlights: str = Field(..., min_length=5, max_length=4000)
    is_current: bool = False

    @field_validator("entry_type")
    @classmethod
    def validate_entry_type(cls, v: str) -> str:
        cleaned = v.strip().capitalize()
        if cleaned not in {"Job", "Internship"}:
            raise ValueError("entry_type must be 'Job' or 'Internship'")
        return cleaned

    @field_validator("role", "organization", "period", "highlights")
    @classmethod
    def strip_required_fields(cls, v: str) -> str:
        cleaned = v.strip()
        if not cleaned:
            raise ValueError("Field cannot be empty")
        return cleaned

    @field_validator("subtitle", "location")
    @classmethod
    def strip_optional_fields(cls, v: str | None) -> str | None:
        if v is None:
            return None
        cleaned = v.strip()
        return cleaned or None


class ExperienceOut(BaseModel):
    """Serialized job or internship experience item."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    entry_type: str
    role: str
    organization: str
    subtitle: str | None
    location: str | None
    period: str
    highlights: str
    is_current: bool
    display_order: int
    created_at: datetime
    updated_at: datetime | None
