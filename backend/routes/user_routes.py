from fastapi import APIRouter, Cookie, HTTPException, Response

from auth import (
    ACCESS_TOKEN_COOKIE,
    COOKIE_MAX_AGE,
    COOKIE_SECURE,
    GUEST_COOKIE_NAME,
    create_access_token,
    decode_access_token,
)
from controllers.user_controller import (
    create_user,
    get_user_by_id,
    list_users,
    login_user,
    update_user,
)
from schemas.user import UserCreate, UserLogin, UserResponse, UserUpdate

router = APIRouter(prefix="/users", tags=["Users"])


def _set_auth_cookie(response: Response, user: UserResponse) -> None:
    """Issue HttpOnly JWT cookie and remove guest_id cookie."""
    token = create_access_token(user_id=user.id, role=user.role)
    response.set_cookie(
        key=ACCESS_TOKEN_COOKIE,
        value=token,
        max_age=COOKIE_MAX_AGE,
        httponly=True,
        samesite="lax",
        secure=COOKIE_SECURE,
        path="/",
    )
    response.delete_cookie(key=GUEST_COOKIE_NAME, path="/")


@router.post("", response_model=UserResponse, status_code=201)
async def create_user_route(
    payload: UserCreate,
    response: Response,
    guest_id: str | None = Cookie(default=None),
):
    user = await create_user(payload=payload, guest_id=guest_id)
    _set_auth_cookie(response, user)
    return user


@router.post("/login", response_model=UserResponse)
async def login_user_route(
    payload: UserLogin,
    response: Response,
    guest_id: str | None = Cookie(default=None),
):
    user = await login_user(payload=payload, guest_id=guest_id)
    _set_auth_cookie(response, user)
    return user


@router.post("/logout")
def logout_user_route(response: Response):
    """Clear JWT auth cookie."""
    response.delete_cookie(key=ACCESS_TOKEN_COOKIE, path="/")
    return {"message": "Logged out successfully"}


@router.get("/me", response_model=UserResponse)
async def get_current_user_route(
    access_token: str | None = Cookie(default=None),
):
    """Return currently logged-in user based on JWT cookie."""
    token_data = decode_access_token(access_token)
    if not token_data or not token_data.get("sub"):
        raise HTTPException(status_code=401, detail="Not authenticated")
    return await get_user_by_id(user_id=token_data["sub"])


@router.get("")
async def get_users_route():
    return await list_users()


@router.get("/{user_id}", response_model=UserResponse)
async def get_user_route(user_id: str):
    return await get_user_by_id(user_id=user_id)


@router.patch("/{user_id}", response_model=UserResponse)
async def update_user_route(user_id: str, payload: UserUpdate):
    return await update_user(user_id=user_id, payload=payload)
