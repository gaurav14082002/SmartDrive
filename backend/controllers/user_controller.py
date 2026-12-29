from datetime import datetime, timezone
import hashlib
import hmac
import secrets

from beanie import PydanticObjectId
from bson.errors import InvalidId
from fastapi import HTTPException

from models.chat_session import ChatSession
from models.user import User
from schemas.user import UserCreate, UserLogin, UserResponse, UserUpdate


async def merge_guest_sessions_to_user(
    guest_id: str | None,
    user_id: PydanticObjectId,
) -> int:
    """Link all guest chat_sessions to a real user and remove TTL expiry."""
    if not guest_id:
        return 0

    result = await ChatSession.find(
        ChatSession.guest_id == guest_id
    ).update_many(
        {
            "$set": {
                "user_id": user_id,
                "guest_id": None,
                "expires_at": None,
                "updated_at": datetime.now(timezone.utc),
            }
        }
    )
    return getattr(result, "modified_count", 0)


def _hash_password(password: str) -> str:
    """Hash a plaintext password using scrypt with a random salt."""
    salt = secrets.token_hex(16)
    derived = hashlib.scrypt(
        password.encode("utf-8"),
        salt=salt.encode("utf-8"),
        n=16384,
        r=8,
        p=1,
    )
    return f"{salt}${derived.hex()}"


def _verify_password(password: str, stored_hash: str) -> bool:
    """Verify a plaintext password against a stored scrypt hash."""
    try:
        salt, hex_hash = stored_hash.split("$", 1)
    except ValueError:
        return False

    derived = hashlib.scrypt(
        password.encode("utf-8"),
        salt=salt.encode("utf-8"),
        n=16384,
        r=8,
        p=1,
    )
    return hmac.compare_digest(derived.hex(), hex_hash)


def _to_user_response(user: User) -> UserResponse:
    """Convert User document to safe public UserResponse."""
    return UserResponse(
        id=str(user.id),
        name=user.name,
        phone_number=user.phone_number,
        email=user.email,
        location=user.location,
        area=user.area,
        role=user.role,
        is_active=user.is_active,
        created_at=user.created_at,
    )


async def _find_user_or_404(user_id: str) -> User:
    """Validate a MongoDB user ID and return the User document, or raise 400/404."""
    try:
        object_id = PydanticObjectId(user_id)
    except (InvalidId, ValueError, TypeError) as err:
        raise HTTPException(status_code=400, detail="Invalid user ID format") from err

    user = await User.get(object_id)
    if user is None:
        raise HTTPException(status_code=404, detail="User not found")
    return user


async def create_user(
    payload: UserCreate,
    guest_id: str | None = None,
) -> UserResponse:
    """Register a new user in the users collection."""
    phone = payload.phone_number.strip()
    if not phone:
        raise HTTPException(status_code=400, detail="Phone number is required")

    if await User.find_one(User.phone_number == phone):
        raise HTTPException(status_code=409, detail="Phone number already registered")

    clean_email = payload.email.strip().lower() if payload.email else None
    if clean_email and await User.find_one(User.email == clean_email):
        raise HTTPException(status_code=409, detail="Email already registered")

    user = User(
        name=payload.name.strip(),
        phone_number=phone,
        email=clean_email,
        password_hash=_hash_password(payload.password),
        location=payload.location.strip(),
        area=payload.area.strip(),
    )
    await user.insert()
    await merge_guest_sessions_to_user(guest_id=guest_id, user_id=user.id)
    return _to_user_response(user)


async def login_user(
    payload: UserLogin,
    guest_id: str | None = None,
) -> UserResponse:
    """Authenticate a user by phone number and password."""
    phone = payload.phone_number.strip()
    user = await User.find_one(User.phone_number == phone)

    if user is None or not _verify_password(payload.password, user.password_hash):
        raise HTTPException(status_code=401, detail="Invalid phone number or password")

    if not user.is_active:
        raise HTTPException(status_code=403, detail="User account is disabled")

    await merge_guest_sessions_to_user(guest_id=guest_id, user_id=user.id)
    return _to_user_response(user)


async def list_users() -> dict[str, list[UserResponse]]:
    """Fetch all registered users."""
    users = await User.find_all().to_list()
    return {"users": [_to_user_response(u) for u in users]}


async def get_user_by_id(user_id: str) -> UserResponse:
    """Fetch a single user by ID."""
    user = await _find_user_or_404(user_id)
    return _to_user_response(user)


async def update_user(user_id: str, payload: UserUpdate) -> UserResponse:
    """Update allowed user profile fields."""
    user = await _find_user_or_404(user_id)
    updates = payload.model_dump(exclude_unset=True)

    if "email" in updates:
        clean_email = updates["email"].strip().lower() if updates["email"] else None
        if clean_email and clean_email != user.email:
            existing = await User.find_one(User.email == clean_email)
            if existing is not None:
                raise HTTPException(status_code=409, detail="Email already registered")
        updates["email"] = clean_email

    for field, value in updates.items():
        if value is not None or field == "email":
            setattr(user, field, value.strip() if isinstance(value, str) else value)

    await user.save()
    return _to_user_response(user)
