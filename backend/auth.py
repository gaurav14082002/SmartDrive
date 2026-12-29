from datetime import datetime, timedelta, timezone
import os
from pathlib import Path

from dotenv import load_dotenv
import jwt
from jwt import InvalidTokenError

load_dotenv(dotenv_path=Path(__file__).resolve().parent / ".env")

JWT_SECRET_KEY = os.getenv(
    "JWT_SECRET_KEY", "dev-secret-key-change-me-in-production-32b"
)
JWT_ALGORITHM = "HS256"
JWT_EXPIRE_DAYS = int(os.getenv("JWT_EXPIRE_DAYS", "7"))
COOKIE_SECURE = os.getenv("COOKIE_SECURE", "false").lower() == "true"

ACCESS_TOKEN_COOKIE = "access_token"
GUEST_COOKIE_NAME = "guest_id"
COOKIE_MAX_AGE = JWT_EXPIRE_DAYS * 24 * 60 * 60


def create_access_token(user_id: str, role: str = "learner") -> str:
    """Create a signed JWT token containing user_id (sub) and role."""
    now = datetime.now(timezone.utc)
    payload = {
        "sub": user_id,
        "role": role,
        "iat": now,
        "exp": now + timedelta(days=JWT_EXPIRE_DAYS),
    }
    return jwt.encode(payload, JWT_SECRET_KEY, algorithm=JWT_ALGORITHM)


def decode_access_token(token: str | None) -> dict | None:
    """Decode and validate a JWT token. Returns None if missing/invalid/expired."""
    if not token:
        return None
    try:
        return jwt.decode(token, JWT_SECRET_KEY, algorithms=[JWT_ALGORITHM])
    except InvalidTokenError:
        return None
