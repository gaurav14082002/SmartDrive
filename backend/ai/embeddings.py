"""Embeddings provider factory.

Jina AI is the embeddings backend. Use ``ai.jina_embeddings.JinaEmbeddings``
directly when you need multimodal (text + image) inputs.
"""

from functools import lru_cache

from langchain_core.embeddings import Embeddings

from ai.jina_embeddings import JinaEmbeddings


@lru_cache(maxsize=1)
def get_embeddings() -> Embeddings:
    """Return a cached Jina embeddings instance configured from environment."""
    return JinaEmbeddings()
