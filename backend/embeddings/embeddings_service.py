
import os
import asyncio
from pathlib import Path  # OC — resolve backend/.env reliably

from dotenv import load_dotenv
from langchain_community.embeddings import JinaEmbeddings

# load_dotenv()  # OC — cwd-dependent; delete this line after review manually
load_dotenv(dotenv_path=Path(__file__).resolve().parent.parent / ".env")  # OC — always load backend/.env

embeddings = JinaEmbeddings(
    jina_api_key=os.getenv("JINA_API_KEY"),
    # model_name="jina-embeddings-v5-omni-small"  # OC — hardcoded model; delete this line after review manually
    model_name=os.getenv("JINA_EMBEDDING_MODEL", "jina-embeddings-v5-omni-small"),  # OC — use value from .env
)


async def generate_embedding(text: str) -> list[float]:
    """Generate embedding for a single text."""

    vector = await asyncio.to_thread(
        embeddings.embed_query,
        text
    )

    return vector


async def generate_embeddings(texts: list[str]) -> list[list[float]]:
    """Generate embeddings for multiple texts."""

    vectors = await asyncio.to_thread(
        embeddings.embed_documents,
        texts
    )

    return vectors
