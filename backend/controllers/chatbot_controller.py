
from dotenv import load_dotenv
from langchain_core.messages import HumanMessage,BaseMessage
from langgraph.graph.message import add_messages
from langchain_groq import ChatGroq
# from langchain_community.embeddings import JinaEmbeddings
from langgraph.graph import StateGraph, START, END
from typing import TypedDict, Annotated
from pathlib import Path
from pydantic import BaseModel
import os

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


class ChatState(TypedDict):
    messages: Annotated[list[BaseMessage], add_messages]


def llm_chat_node(state: ChatState) -> dict:
    response = model.invoke(state["messages"])
    return {"messages": [response]}


graph = StateGraph(ChatState)
graph.add_node("llm_chat_node", llm_chat_node)
graph.add_edge(START, "llm_chat_node")
graph.add_edge("llm_chat_node", END)
print(ChatState)

workflow = graph.compile()


def user_chat_message(payload: UserMessage) -> str:
    result = workflow.invoke({"messages": [HumanMessage(content=payload.message)]})
    print("result:", result, flush=True)
    reply = result["messages"][-1].content
    return reply