"""FastAPI application for Gunje Thrinaadh Varma's AI/ML Portfolio."""

from contextlib import asynccontextmanager
from pathlib import Path
import time

from fastapi import Depends, FastAPI, File, Form, HTTPException, Query, UploadFile, status
from fastapi.responses import FileResponse, Response
from fastapi.staticfiles import StaticFiles
from sqlalchemy import asc, desc, or_, select, text
from sqlalchemy.orm import Session

from backend.auth import create_admin_token, require_admin, verify_admin_password
from backend.config import (
    ALLOWED_IMAGE_EXTENSIONS,
    ALLOWED_IMAGE_MIME_TYPES,
    ALLOWED_ROOT_MEDIA,
    BASE_DIR,
    MAX_UPLOAD_BYTES,
    RESUME_FILENAME,
    STATIC_DIR,
    TOKEN_TTL_SECONDS,
    UPLOAD_DIR,
)
from backend.database import Base, SessionLocal, engine, get_db
from backend.models import ContactMessage, Project
from backend.schemas import (
    AdminLoginRequest,
    AdminLoginResponse,
    ContactCreate,
    ContactOut,
    ProjectOut,
    normalize_optional_http_url,
    normalize_optional_image_url,
)
from backend.seed import seed_existing_projects


@asynccontextmanager
async def lifespan(_app: FastAPI):
    """Ensure database schema exists and seed existing projects on startup."""
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        db.execute(text("ALTER TABLE projects ADD COLUMN IF NOT EXISTS image_bytes BYTEA"))
        db.execute(text("ALTER TABLE projects ADD COLUMN IF NOT EXISTS image_mime VARCHAR(100)"))
        db.commit()
        seed_existing_projects(db)
    finally:
        db.close()
    yield


app = FastAPI(
    title="Gunje Thrinaadh Varma | Portfolio API",
    version="1.0.0",
    lifespan=lifespan,
)

app.mount("/static", StaticFiles(directory=STATIC_DIR), name="static")
app.mount("/uploads", StaticFiles(directory=UPLOAD_DIR), name="uploads")


async def read_uploaded_image(image_file: UploadFile) -> tuple[bytes, str]:
    """Validate and read an uploaded project image for PostgreSQL persistence."""
    original_name = image_file.filename or ""
    ext = Path(original_name).suffix.lower()
    if ext not in ALLOWED_IMAGE_EXTENSIONS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Unsupported image format. Use JPG, PNG, WEBP, or GIF.",
        )

    content = await image_file.read(MAX_UPLOAD_BYTES + 1)
    if len(content) > MAX_UPLOAD_BYTES:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail="Image size exceeds the 5 MB limit.",
        )
    if not content:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Uploaded image file is empty.",
        )

    mime_type = ALLOWED_IMAGE_MIME_TYPES[ext]
    return content, mime_type


def remove_uploaded_image(image_url: str | None) -> None:
    """Delete a previously uploaded image file when replaced or removed."""
    if not image_url or not image_url.startswith("/uploads/"):
        return
    filename = Path(image_url).name
    target = (UPLOAD_DIR / filename).resolve()
    if target.parent == UPLOAD_DIR.resolve() and target.is_file():
        target.unlink()


def clean_required_text(value: str, field_name: str, min_len: int = 2, max_len: int = 300) -> str:
    """Trim and validate a required text field from form submissions."""
    cleaned = value.strip()
    if len(cleaned) < min_len:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=f"{field_name} must be at least {min_len} characters.",
        )
    if len(cleaned) > max_len:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=f"{field_name} must be at most {max_len} characters.",
        )
    return cleaned


def parse_optional_urls(
    live_url: str | None,
    github_url: str | None,
    image_url: str | None,
) -> tuple[str | None, str | None, str | None]:
    """Validate optional URL fields and convert validation errors into HTTP 422."""
    try:
        return (
            normalize_optional_http_url(live_url),
            normalize_optional_http_url(github_url),
            normalize_optional_image_url(image_url),
        )
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=str(exc),
        ) from exc


# ---------------------------------------------------------------------------
# Health & Auth Endpoints
# ---------------------------------------------------------------------------


@app.get("/api/health")
def health_check(db: Session = Depends(get_db)) -> dict[str, str]:
    """Verify FastAPI and PostgreSQL connectivity."""
    db.execute(text("SELECT 1"))
    return {"status": "ok", "database": "postgresql"}


@app.post("/api/auth/login", response_model=AdminLoginResponse)
def admin_login(payload: AdminLoginRequest) -> AdminLoginResponse:
    """Authenticate portfolio owner and issue a signed bearer token."""
    if not verify_admin_password(payload.password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid admin password.",
        )
    return AdminLoginResponse(token=create_admin_token(), expires_in=TOKEN_TTL_SECONDS)


@app.get("/api/auth/verify", dependencies=[Depends(require_admin)])
def verify_admin_session() -> dict[str, bool]:
    """Check whether the caller's admin bearer token is still valid."""
    return {"authenticated": True}


# ---------------------------------------------------------------------------
# Project Endpoints
# ---------------------------------------------------------------------------


@app.get("/api/projects", response_model=list[ProjectOut])
def list_projects(
    category: str | None = Query(default=None),
    search: str | None = Query(default=None),
    db: Session = Depends(get_db),
) -> list[Project]:
    """Return portfolio projects, showing newly added upcoming projects first."""
    stmt = select(Project)

    if category and category.lower() != "all":
        stmt = stmt.where(Project.category == category)

    if search and search.strip():
        term = f"%{search.strip()}%"
        stmt = stmt.where(
            or_(
                Project.title.ilike(term),
                Project.tools.ilike(term),
                Project.description.ilike(term),
                Project.category.ilike(term),
            )
        )

    stmt = stmt.order_by(
        asc(Project.is_existing),
        asc(Project.display_order),
        desc(Project.created_at),
        desc(Project.id),
    )
    return list(db.scalars(stmt).all())


@app.post(
    "/api/projects",
    response_model=ProjectOut,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(require_admin)],
)
async def create_project(
    title: str = Form(...),
    tools: str = Form(...),
    description: str = Form(...),
    category: str = Form("AI / ML"),
    live_url: str | None = Form(default=None),
    github_url: str | None = Form(default=None),
    image_url: str | None = Form(default=None),
    image_file: UploadFile | None = File(default=None),
    db: Session = Depends(get_db),
) -> Project:
    """Create a new portfolio project with an optional deployed prototype link and image."""
    clean_title = clean_required_text(title, "Title", 2, 200)
    clean_tools = clean_required_text(tools, "Tools", 2, 300)
    clean_desc = clean_required_text(description, "Description", 10, 2000)
    clean_cat = clean_required_text(category, "Category", 2, 100)
    parsed_live, parsed_github, parsed_image = parse_optional_urls(
        live_url, github_url, image_url
    )

    uploaded_bytes: bytes | None = None
    uploaded_mime: str | None = None
    if image_file and image_file.filename:
        uploaded_bytes, uploaded_mime = await read_uploaded_image(image_file)

    project = Project(
        title=clean_title,
        tools=clean_tools,
        description=clean_desc,
        category=clean_cat,
        image_url=parsed_image,
        image_bytes=uploaded_bytes,
        image_mime=uploaded_mime,
        live_url=parsed_live,
        github_url=parsed_github,
        is_existing=False,
        display_order=0,
    )
    db.add(project)
    db.commit()
    db.refresh(project)

    if uploaded_bytes is not None:
        project.image_url = f"/api/projects/{project.id}/image?v={int(time.time())}"
        db.commit()
        db.refresh(project)

    return project


@app.get("/api/projects/{project_id}/image")
def get_project_image(project_id: int, db: Session = Depends(get_db)) -> Response:
    """Serve an uploaded project cover image stored in PostgreSQL."""
    project = db.get(Project, project_id)
    if not project or not project.image_bytes:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Project image not found.")
    return Response(
        content=project.image_bytes,
        media_type=project.image_mime or "image/jpeg",
        headers={"Cache-Control": "public, max-age=86400"},
    )


@app.put(
    "/api/projects/{project_id}",
    response_model=ProjectOut,
    dependencies=[Depends(require_admin)],
)
async def update_project(
    project_id: int,
    title: str = Form(...),
    tools: str = Form(...),
    description: str = Form(...),
    category: str = Form("AI / ML"),
    live_url: str | None = Form(default=None),
    github_url: str | None = Form(default=None),
    image_url: str | None = Form(default=None),
    clear_image: bool = Form(default=False),
    image_file: UploadFile | None = File(default=None),
    db: Session = Depends(get_db),
) -> Project:
    """Update an existing or upcoming project in PostgreSQL."""
    project = db.get(Project, project_id)
    if not project:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Project not found.")

    project.title = clean_required_text(title, "Title", 2, 200)
    project.tools = clean_required_text(tools, "Tools", 2, 300)
    project.description = clean_required_text(description, "Description", 10, 2000)
    project.category = clean_required_text(category, "Category", 2, 100)

    parsed_live, parsed_github, parsed_image = parse_optional_urls(
        live_url, github_url, image_url
    )
    project.live_url = parsed_live
    project.github_url = parsed_github

    if image_file and image_file.filename:
        old_image = project.image_url
        uploaded_bytes, uploaded_mime = await read_uploaded_image(image_file)
        project.image_bytes = uploaded_bytes
        project.image_mime = uploaded_mime
        project.image_url = f"/api/projects/{project.id}/image?v={int(time.time())}"
        remove_uploaded_image(old_image)
    elif clear_image:
        remove_uploaded_image(project.image_url)
        project.image_bytes = None
        project.image_mime = None
        project.image_url = None
    elif parsed_image is not None:
        if project.image_url != parsed_image:
            remove_uploaded_image(project.image_url)
        project.image_bytes = None
        project.image_mime = None
        project.image_url = parsed_image

    db.commit()
    db.refresh(project)
    return project


@app.delete(
    "/api/projects/{project_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    dependencies=[Depends(require_admin)],
)
def delete_project(project_id: int, db: Session = Depends(get_db)) -> None:
    """Delete a project and any uploaded image associated with it."""
    project = db.get(Project, project_id)
    if not project:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Project not found.")

    image_to_remove = project.image_url
    db.delete(project)
    db.commit()
    remove_uploaded_image(image_to_remove)


# ---------------------------------------------------------------------------
# Contact Message Endpoints
# ---------------------------------------------------------------------------


@app.post("/api/contact", response_model=ContactOut, status_code=status.HTTP_201_CREATED)
def submit_contact_message(
    payload: ContactCreate,
    db: Session = Depends(get_db),
) -> ContactMessage:
    """Persist a visitor contact form submission in PostgreSQL."""
    msg = ContactMessage(
        name=payload.name,
        email=payload.email,
        phone=payload.phone,
        message=payload.message,
    )
    db.add(msg)
    db.commit()
    db.refresh(msg)
    return msg


@app.get(
    "/api/contact",
    response_model=list[ContactOut],
    dependencies=[Depends(require_admin)],
)
def list_contact_messages(db: Session = Depends(get_db)) -> list[ContactMessage]:
    """Return all submitted contact messages newest-first for the portfolio owner."""
    stmt = select(ContactMessage).order_by(desc(ContactMessage.created_at), desc(ContactMessage.id))
    return list(db.scalars(stmt).all())


@app.patch(
    "/api/contact/{message_id}/read",
    response_model=ContactOut,
    dependencies=[Depends(require_admin)],
)
def mark_message_read(message_id: int, db: Session = Depends(get_db)) -> ContactMessage:
    """Mark a contact message as read."""
    msg = db.get(ContactMessage, message_id)
    if not msg:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Message not found.")
    msg.is_read = True
    db.commit()
    db.refresh(msg)
    return msg


@app.delete(
    "/api/contact/{message_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    dependencies=[Depends(require_admin)],
)
def delete_contact_message(message_id: int, db: Session = Depends(get_db)) -> None:
    """Delete a contact message."""
    msg = db.get(ContactMessage, message_id)
    if not msg:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Message not found.")
    db.delete(msg)
    db.commit()


# ---------------------------------------------------------------------------
# Frontend & Asset Routes
# ---------------------------------------------------------------------------


@app.get("/media/{filename}")
def serve_root_media(filename: str) -> FileResponse:
    """Serve whitelisted legacy portfolio images from the repository root."""
    if filename not in ALLOWED_ROOT_MEDIA:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Media file not found.")
    file_path = BASE_DIR / filename
    if not file_path.is_file():
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Media file not found.")
    return FileResponse(file_path)


@app.get("/resume")
def download_resume() -> FileResponse:
    """Serve the portfolio owner's PDF resume."""
    resume_path = BASE_DIR / RESUME_FILENAME
    if not resume_path.is_file():
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Resume not found.")
    return FileResponse(
        resume_path,
        media_type="application/pdf",
        filename=RESUME_FILENAME,
    )


@app.get("/")
def serve_home() -> FileResponse:
    """Serve the portfolio single-page frontend."""
    return FileResponse(BASE_DIR / "index.html")
