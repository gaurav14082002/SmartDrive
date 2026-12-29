from uuid import uuid4

from fastapi import APIRouter, Cookie, Response

from auth import (
    ACCESS_TOKEN_COOKIE,
    COOKIE_MAX_AGE,
    COOKIE_SECURE,
    GUEST_COOKIE_NAME,
    decode_access_token,
)
from controllers.chatbot_controller import (
    UserMessage,
    get_chat_session,
    list_chat_sessions,
    user_chat_message,
)

router = APIRouter(prefix="/chatbot", tags=["Chatbot"])


@router.post("/message")
async def chat_message_route(
    payload: UserMessage,
    response: Response,
    access_token: str | None = Cookie(default=None),
    guest_id: str | None = Cookie(default=None),
):
    """Use JWT user_id when logged in, otherwise fall back to guest_id cookie."""
    token_data = decode_access_token(access_token)
    user_id = token_data.get("sub") if token_data else None

    if user_id:
        # Logged-in user: always use JWT identity, never guest_id
        if guest_id:
            response.delete_cookie(key=GUEST_COOKIE_NAME, path="/")
        return await user_chat_message(
            payload=payload,
            user_id=user_id,
            guest_id=None,
        )

    # Guest user: keep using guest_id cookie
    active_guest_id = guest_id
    if not active_guest_id:
        active_guest_id = str(uuid4())
        response.set_cookie(
            key=GUEST_COOKIE_NAME,
            value=active_guest_id,
            max_age=COOKIE_MAX_AGE,
            httponly=True,
            samesite="lax",
            secure=COOKIE_SECURE,
            path="/",
        )

    return await user_chat_message(
        payload=payload,
        user_id=None,
        guest_id=active_guest_id,
    )


@router.get("/sessions")
async def list_chat_sessions_route(
    access_token: str | None = Cookie(default=None),
    guest_id: str | None = Cookie(default=None),
):
    """List all conversations for the current logged-in user or guest."""
    token_data = decode_access_token(access_token)
    user_id = token_data.get("sub") if token_data else None

    return await list_chat_sessions(
        user_id=user_id,
        guest_id=None if user_id else guest_id,
    )


@router.get("/sessions/{conversation_id}")
async def get_chat_session_route(
    conversation_id: str,
    access_token: str | None = Cookie(default=None),
    guest_id: str | None = Cookie(default=None),
):
    """Load an existing conversation verified against JWT user_id or guest_id."""
    token_data = decode_access_token(access_token)
    user_id = token_data.get("sub") if token_data else None

    return await get_chat_session(
        conversation_id=conversation_id,
        user_id=user_id,
        guest_id=None if user_id else guest_id,
    )
