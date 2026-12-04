"""Stateless HMAC-SHA256 admin session token utilities."""

import base64
import hashlib
import hmac
import time
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from backend.config import ADMIN_PASSWORD, SECRET_KEY, TOKEN_TTL_SECONDS

bearer_scheme = HTTPBearer(auto_error=False)


def verify_admin_password(password: str) -> bool:
    """Compare supplied password with configured admin password in constant time."""
    return hmac.compare_digest(password.encode("utf-8"), ADMIN_PASSWORD.encode("utf-8"))


def create_admin_token() -> str:
    """Generate a signed admin bearer token with expiration timestamp."""
    exp = str(int(time.time()) + TOKEN_TTL_SECONDS)
    sig = hmac.new(
        SECRET_KEY.encode("utf-8"),
        exp.encode("utf-8"),
        hashlib.sha256,
    ).hexdigest()
    raw = f"{exp}.{sig}".encode("utf-8")
    return base64.urlsafe_b64encode(raw).decode("ascii")


def verify_admin_token(token: str) -> bool:
    """Validate token signature and expiration."""
    try:
        decoded = base64.urlsafe_b64decode(token.encode("ascii")).decode("utf-8")
        exp_str, sig = decoded.split(".", 1)
        expected_sig = hmac.new(
            SECRET_KEY.encode("utf-8"),
            exp_str.encode("utf-8"),
            hashlib.sha256,
        ).hexdigest()
        if not hmac.compare_digest(sig, expected_sig):
            return False
        return int(exp_str) > int(time.time())
    except Exception:
        return False


def require_admin(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
) -> None:
    """FastAPI dependency enforcing a valid admin bearer token."""
    if not credentials or not verify_admin_token(credentials.credentials):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Admin authentication required.",
        )
