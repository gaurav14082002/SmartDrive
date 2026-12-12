"""Jina AI multimodal embeddings provider (text + image) for LangChain.

Wraps https://api.jina.ai/v1/embeddings behind the LangChain ``Embeddings``
interface so it can be dropped into the RAG pipeline alongside the HF provider.
"""

from __future__ import annotations

import asyncio
import os
import time
from pathlib import Path
from typing import Any

import httpx
from dotenv import load_dotenv
from langchain_core.embeddings import Embeddings

load_dotenv(dotenv_path=Path(__file__).resolve().parent.parent / ".env")

DEFAULT_JINA_MODEL = "jina-embeddings-v5-omni-small"
DEFAULT_JINA_BASE_URL = "https://api.jina.ai/v1/embeddings"
DEFAULT_JINA_DOCUMENT_TASK = "retrieval.passage"
DEFAULT_JINA_QUERY_TASK = "retrieval.query"

_RETRYABLE_STATUS_CODES = {429, 500, 502, 503, 504}


class JinaEmbeddingError(RuntimeError):
    """Raised when the Jina embeddings API cannot produce embeddings."""


class JinaEmbeddings(Embeddings):
    """LangChain ``Embeddings`` implementation backed by Jina AI.

    Text is embedded with the document task for ``embed_documents`` and the
    query task for ``embed_query``. ``embed_multimodal`` additionally accepts
    image URLs, local file paths, and raw base64 strings, which lets the same
    vector space hold driver photos, scanned documents, and review text.
    """

    def __init__(
        self,
        model: str | None = None,
        *,
        api_key: str | None = None,
        base_url: str | None = None,
        document_task: str | None = None,
        query_task: str | None = None,
        dimensions: int | None = None,
        normalized: bool = True,
        timeout: float = 60.0,
        max_batch_size: int = 64,
        max_retries: int = 3,
        client: httpx.Client | None = None,
        async_client: httpx.AsyncClient | None = None,
    ) -> None:
        key = api_key or os.getenv("JINA_API_KEY")
        if not key:
            raise ValueError(
                "JINA_API_KEY is not set. Add JINA_API_KEY to backend/.env before "
                "generating Jina embeddings."
            )

        self.model = model or os.getenv("JINA_EMBEDDING_MODEL", DEFAULT_JINA_MODEL)
        self.base_url = base_url or os.getenv(
            "JINA_EMBEDDING_BASE_URL", DEFAULT_JINA_BASE_URL
        )
        self.document_task = document_task or os.getenv(
            "JINA_EMBEDDING_DOCUMENT_TASK", DEFAULT_JINA_DOCUMENT_TASK
        )
        self.query_task = query_task or os.getenv(
            "JINA_EMBEDDING_QUERY_TASK", DEFAULT_JINA_QUERY_TASK
        )
        self.dimensions = dimensions or _optional_int(
            os.getenv("JINA_EMBEDDING_DIMENSIONS")
        )
        self.normalized = normalized
        self.max_batch_size = max(1, max_batch_size)
        self.max_retries = max(1, max_retries)
        self._api_key = key
        self._timeout = timeout

        self._client = client or httpx.Client(timeout=timeout)
        self._async_client = async_client or httpx.AsyncClient(timeout=timeout)
        self._owns_client = client is None
        self._owns_async_client = async_client is None

    # ---------------------------------------------------------------- LangChain
    def embed_documents(self, texts: list[str]) -> list[list[float]]:
        """Embed document chunks for indexing."""
        return self.embed_texts(texts, task=self.document_task)

    def embed_query(self, text: str) -> list[float]:
        """Embed a single search query."""
        return self.embed_texts([text], task=self.query_task)[0]

    async def aembed_documents(self, texts: list[str]) -> list[list[float]]:
        """Asynchronously embed document chunks for indexing."""
        return await self.aembed_texts(texts, task=self.document_task)

    async def aembed_query(self, text: str) -> list[float]:
        """Asynchronously embed a single search query."""
        return (await self.aembed_texts([text], task=self.query_task))[0]

    # ------------------------------------------------------------------ helpers
    def embed_texts(
        self, texts: list[str], *, task: str | None = None
    ) -> list[list[float]]:
        """Embed plain texts with an explicit task (defaults to document task)."""
        return self.embed_multimodal(
            [{"text": text} for text in texts], task=task or self.document_task
        )

    async def aembed_texts(
        self, texts: list[str], *, task: str | None = None
    ) -> list[list[float]]:
        """Asynchronously embed plain texts with an explicit task."""
        return await self.aembed_multimodal(
            [{"text": text} for text in texts], task=task or self.document_task
        )

    def embed_image(self, image: str, *, task: str | None = None) -> list[float]:
        """Embed a single image URL, local path, or raw base64 string."""
        return self.embed_multimodal(
            [{"image": image}], task=task or self.document_task
        )[0]

    async def aembed_image(
        self, image: str, *, task: str | None = None
    ) -> list[float]:
        """Asynchronously embed a single image."""
        return (
            await self.aembed_multimodal(
                [{"image": image}], task=task or self.document_task
            )
        )[0]

    def embed_multimodal(
        self,
        inputs: list[str | dict[str, Any]],
        *,
        task: str | None = None,
    ) -> list[list[float]]:
        """Embed a mixed batch of ``{"text": ...}`` / ``{"image": ...}`` items.

        A bare string is treated as text. Inputs are sent in chunks of
        ``max_batch_size`` and results are returned in the original order.
        """
        items = [self._to_input(item) for item in inputs]
        if not items:
            return []

        vectors: list[list[float]] = []
        for chunk in _chunked(items, self.max_batch_size):
            vectors.extend(
                self._post(self._payload(chunk, task or self.document_task))
            )
        return vectors

    async def aembed_multimodal(
        self,
        inputs: list[str | dict[str, Any]],
        *,
        task: str | None = None,
    ) -> list[list[float]]:
        """Asynchronously embed a mixed batch of text and image items."""
        items = [self._to_input(item) for item in inputs]
        if not items:
            return []

        vectors: list[list[float]] = []
        for chunk in _chunked(items, self.max_batch_size):
            vectors.extend(
                await self._apost(self._payload(chunk, task or self.document_task))
            )
        return vectors

    # ------------------------------------------------------------------- config
    def _payload(self, items: list[dict[str, Any]], task: str) -> dict[str, Any]:
        payload: dict[str, Any] = {
            "model": self.model,
            "task": task,
            "normalized": self.normalized,
            "input": items,
        }
        if self.dimensions is not None:
            payload["dimensions"] = self.dimensions
        return payload

    def _headers(self) -> dict[str, str]:
        return {
            "Authorization": f"Bearer {self._api_key}",
            "Content-Type": "application/json",
            "Accept": "application/json",
        }

    @staticmethod
    def _to_input(item: str | dict[str, Any]) -> dict[str, Any]:
        if isinstance(item, str):
            if not item.strip():
                raise ValueError("Embedding text must not be empty")
            return {"text": item}
        if isinstance(item, dict):
            if not any(key in item for key in ("text", "image")):
                raise ValueError(
                    "Embedding dict items need a 'text' or 'image' key, got: "
                    f"{sorted(item)}"
                )
            return dict(item)
        raise TypeError(
            "Embedding input must be a string or a {'text'|'image': ...} dict, "
            f"got {type(item).__name__}"
        )

    # ------------------------------------------------------------------ transport
    def _post(self, payload: dict[str, Any]) -> list[list[float]]:
        expected = len(payload["input"])
        last_error: Exception | None = None

        for attempt in range(1, self.max_retries + 1):
            try:
                response = self._client.post(
                    self.base_url, json=payload, headers=self._headers()
                )
            except httpx.HTTPError as err:
                last_error = err
                if attempt == self.max_retries:
                    break
                time.sleep(_backoff_seconds(attempt))
                continue

            if response.status_code == 200:
                return self._parse_response(response, expected)

            if (
                response.status_code in _RETRYABLE_STATUS_CODES
                and attempt < self.max_retries
            ):
                time.sleep(_backoff_seconds(attempt))
                continue

            raise JinaEmbeddingError(_error_message(response))

        raise JinaEmbeddingError(
            f"Jina embeddings request failed after {self.max_retries} attempts: "
            f"{last_error}"
        )

    async def _apost(self, payload: dict[str, Any]) -> list[list[float]]:
        expected = len(payload["input"])
        last_error: Exception | None = None

        for attempt in range(1, self.max_retries + 1):
            try:
                response = await self._async_client.post(
                    self.base_url, json=payload, headers=self._headers()
                )
            except httpx.HTTPError as err:
                last_error = err
                if attempt == self.max_retries:
                    break
                await asyncio.sleep(_backoff_seconds(attempt))
                continue

            if response.status_code == 200:
                return self._parse_response(response, expected)

            if (
                response.status_code in _RETRYABLE_STATUS_CODES
                and attempt < self.max_retries
            ):
                await asyncio.sleep(_backoff_seconds(attempt))
                continue

            raise JinaEmbeddingError(_error_message(response))

        raise JinaEmbeddingError(
            f"Jina embeddings request failed after {self.max_retries} attempts: "
            f"{last_error}"
        )

    @staticmethod
    def _parse_response(
        response: httpx.Response, expected: int
    ) -> list[list[float]]:
        try:
            body = response.json()
        except ValueError as err:
            raise JinaEmbeddingError(
                f"Jina returned a non-JSON response: {response.text[:300]}"
            ) from err

        data = body.get("data")
        if not isinstance(data, list):
            raise JinaEmbeddingError(
                f"Jina response is missing the 'data' list: {str(body)[:300]}"
            )
        if len(data) != expected:
            raise JinaEmbeddingError(
                f"Expected {expected} embeddings, received {len(data)}"
            )

        vectors: list[list[float]] = []
        for item in sorted(data, key=lambda row: row.get("index", 0)):
            embedding = item.get("embedding")
            if not isinstance(embedding, list) or not embedding:
                raise JinaEmbeddingError(
                    "Jina response contained an empty or malformed embedding"
                )
            vectors.append([float(value) for value in embedding])
        return vectors

    # -------------------------------------------------------------- lifecycle
    def close(self) -> None:
        """Close the underlying HTTP client if this instance created it."""
        if self._owns_client:
            self._client.close()

    async def aclose(self) -> None:
        """Close the underlying async HTTP client if this instance created it."""
        if self._owns_async_client:
            await self._async_client.aclose()

    def __enter__(self) -> "JinaEmbeddings":
        return self

    def __exit__(self, *_: object) -> None:
        self.close()

    async def __aenter__(self) -> "JinaEmbeddings":
        return self

    async def __aexit__(self, *_: object) -> None:
        await self.aclose()


def _chunked(items: list[dict[str, Any]], size: int) -> list[list[dict[str, Any]]]:
    return [items[index : index + size] for index in range(0, len(items), size)]


def _backoff_seconds(attempt: int) -> float:
    return min(2**attempt * 0.5, 8.0)


def _optional_int(raw: str | None) -> int | None:
    if raw is None or not raw.strip():
        return None
    return int(raw)


def _error_message(response: httpx.Response) -> str:
    return (
        f"Jina embeddings API returned HTTP {response.status_code}: "
        f"{response.text[:500]}"
    )
