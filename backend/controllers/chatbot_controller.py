
from datetime import datetime, timedelta, timezone

from beanie import PydanticObjectId
from bson.errors import InvalidId
from dotenv import load_dotenv
from fastapi import HTTPException
from langchain_core.messages import HumanMessage,BaseMessage
from langgraph.graph.message import add_messages
from langchain_groq import ChatGroq
# from langchain_community.embeddings import JinaEmbeddings
from langgraph.checkpoint.memory import InMemorySaver
from langgraph.graph import StateGraph, START, END
from typing import TypedDict, Annotated
from pathlib import Path
from pydantic import BaseModel
import os

from models.chat_session import ChatMessageItem, ChatSession

GUEST_SESSION_TTL_DAYS = 7

# load_dotenv()
load_dotenv(dotenv_path=Path(__file__).resolve().parent.parent / ".env")

# # Jina Embeddings
# embeddings = JinaEmbeddings(
#     jina_api_key=os.getenv("JINA_API_KEY"),
#     model_name="jina-embeddings-v5-omni-small"
# )

# text = "I want to learn artificial intelligence."

# vector = embeddings.embed_query(text)

# print(vector)
# print(len(vector))



# Groq LLM
model = ChatGroq(
    model=os.getenv("GROQ_MODEL", "openai/gpt-oss-20b")
)

class UserMessage(BaseModel):
    """Request payload for POST /chatbot/message."""

    message: str
    conversation_id: str | None = None
    thread_id: str = "default"


class ChatState(TypedDict):
    messages: Annotated[list[BaseMessage], add_messages]


def llm_chat_node(state: ChatState) -> dict:
    """LangGraph node that sends the current chat state messages to Groq LLM and returns the AI reply."""
    response = model.invoke(state["messages"])
    return {"messages": [response]}


graph = StateGraph(ChatState)
graph.add_node("llm_chat_node", llm_chat_node)
graph.add_edge(START, "llm_chat_node")
graph.add_edge("llm_chat_node", END)
memory = InMemorySaver()
workflow = graph.compile(checkpointer=memory)


def _serialize_messages(messages: list[ChatMessageItem]) -> list[dict]:
    """Convert stored ChatMessageItem list into JSON-serializable dicts."""
    return [
        {
            "role": msg.role,
            "content": msg.content,
            "created_at": msg.created_at.isoformat(),
        }
        for msg in messages
    ]


async def _get_owned_session(
    conversation_id: str,
    user_id: str | None = None,
    guest_id: str | None = None,
) -> ChatSession:
    """Load a ChatSession from DB and verify it belongs to the user or guest."""
    try:
        object_id = PydanticObjectId(conversation_id)
    except (InvalidId, ValueError, TypeError) as err:
        raise HTTPException(
            status_code=400, detail="Invalid conversation ID format"
        ) from err

    session = await ChatSession.get(object_id)
    if session is None:
        raise HTTPException(status_code=404, detail="Conversation not found")

    if user_id:
        try:
            user_object_id = PydanticObjectId(user_id)
        except (InvalidId, ValueError, TypeError) as err:
            raise HTTPException(status_code=401, detail="Invalid user token") from err

        if session.user_id != user_object_id:
            raise HTTPException(
                status_code=403, detail="Not authorized to access this conversation"
            )
    else:
        if not guest_id or session.guest_id != guest_id:
            raise HTTPException(
                status_code=403, detail="Not authorized to access this conversation"
            )

    return session


def _make_session_title(messages: list[ChatMessageItem]) -> str:
    """Build a short display title from the first user message."""
    for msg in messages:
        if msg.role == "user" and msg.content.strip():
            text = " ".join(msg.content.strip().split())
            return text if len(text) <= 40 else text[:37] + "..."
    return "New conversation"


async def list_chat_sessions(
    user_id: str | None = None,
    guest_id: str | None = None,
) -> dict:
    """Return all conversations for the logged-in user or guest, newest first."""
    if user_id:
        try:
            user_object_id = PydanticObjectId(user_id)
        except (InvalidId, ValueError, TypeError) as err:
            raise HTTPException(status_code=401, detail="Invalid user token") from err
        sessions = (
            await ChatSession.find(ChatSession.user_id == user_object_id)
            .sort("-updated_at")
            .to_list()
        )
    elif guest_id:
        sessions = (
            await ChatSession.find(ChatSession.guest_id == guest_id)
            .sort("-updated_at")
            .to_list()
        )
    else:
        return {"sessions": []}

    return {
        "sessions": [
            {
                "conversation_id": str(s.id),
                "title": _make_session_title(s.messages),
                "message_count": len(s.messages),
                "updated_at": s.updated_at.isoformat(),
            }
            for s in sessions
        ]
    }


async def get_chat_session(
    conversation_id: str,
    user_id: str | None = None,
    guest_id: str | None = None,
) -> dict:
    """Fetch a user's or guest's conversation messages from MongoDB."""
    session = await _get_owned_session(
        conversation_id,
        user_id=user_id,
        guest_id=guest_id,
    )
    return {
        "conversation_id": str(session.id),
        "messages": _serialize_messages(session.messages),
    }


async def user_chat_message(
    payload: UserMessage,
    user_id: str | None = None,
    guest_id: str | None = None,
) -> dict:
    """Load or create the user's/guest's chat session, call the LLM, save both messages to DB, and return the full thread."""
    print(payload)
    now = datetime.now(timezone.utc)

    # 1. Load existing session (with ownership check) or create a new one
    if payload.conversation_id:
        session = await _get_owned_session(
            payload.conversation_id,
            user_id=user_id,
            guest_id=guest_id,
        )
    elif user_id:
        session = ChatSession(
            guest_id=None,
            user_id=PydanticObjectId(user_id),
            messages=[],
            created_at=now,
            updated_at=now,
            expires_at=None,  # Logged-in user chats never auto-expire
        )
        await session.insert()
    else:
        session = ChatSession(
            guest_id=guest_id,
            user_id=None,
            messages=[],
            created_at=now,
            updated_at=now,
            expires_at=now + timedelta(days=GUEST_SESSION_TTL_DAYS),
        )
        await session.insert()

    # 2. Invoke LLM (old DB messages are intentionally NOT sent to LLM here)
    config = {"configurable": {"thread_id": payload.thread_id}}
    result = workflow.invoke(
        {"messages": [HumanMessage(content=payload.message)]},
        config=config,
    )
    print("result:", result, flush=True)
    reply = str(result["messages"][-1].content)

    # 3. Save user message and AI reply in MongoDB
    session.messages.append(
        ChatMessageItem(role="user", content=payload.message, created_at=now)
    )
    session.messages.append(
        ChatMessageItem(
            role="assistant",
            content=reply,
            created_at=datetime.now(timezone.utc),
        )
    )
    session.updated_at = datetime.now(timezone.utc)
    await session.save()

    return {
        "conversation_id": str(session.id),
        "reply": reply,
        "messages": _serialize_messages(session.messages),
    }