"""Live smoke test for the Jina embeddings integration.

Run from the backend/ directory:

    .venv/Scripts/python.exe scripts/jina_smoke_test.py

The script hits the real Jina API using JINA_API_KEY from backend/.env and
checks text, multilingual, image-URL, base64, batching, and async behaviour.
It exits non-zero if any assertion fails.
"""

from __future__ import annotations

import asyncio
import math
import sys
from pathlib import Path

# Make `ai` importable when this file is run directly.
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from ai import JinaEmbeddings, get_embeddings  # noqa: E402
from ai.jina_embeddings import JinaEmbeddingError  # noqa: E402

TEXTS = {
    "en": "A beautiful sunset over the beach",
    "fr": "Un beau coucher de soleil sur la plage",
    "zh": "海滩上美丽的日落",
    "ja": "浜辺に沈む美しい夕日",
}

IMAGE_URL = (
    "https://images.unsplash.com/photo-1460627390041-532a28402358"
    "?w=640&q=80&fm=jpg&fit=crop"
)

# 28x56 beach-coloured PNG, the same inline image used in the curl example.
BASE64_IMAGE = (
    "iVBORw0KGgoAAAANSUhEUgAAABwAAAA4CAIAAABhUg/jAAAAMklEQVR4nO3MQREAMAgAoLko"
    "FreTiSzhy4MARGe9bX99lEqlUqlUKpVKpVKpVCqVHksHaBwCA2cPf0cAAAAASUVORK5CYII="
)

TEXT_SIMILARITY_FLOOR = 0.65
TEXT_SIMILARITY_MEAN_FLOOR = 0.75
CROSS_MODAL_FLOOR = 0.15
DETERMINISM_FLOOR = 0.999

failures: list[str] = []


def cosine(left: list[float], right: list[float]) -> float:
    """Cosine similarity; vectors are already normalized so this is a dot product."""
    dot = sum(a * b for a, b in zip(left, right))
    norm = math.sqrt(sum(a * a for a in left)) * math.sqrt(sum(b * b for b in right))
    return dot / norm if norm else 0.0


def check(condition: bool, message: str) -> None:
    status = "PASS" if condition else "FAIL"
    print(f"  [{status}] {message}")
    if not condition:
        failures.append(message)


def vector_preview(vector: list[float], size: int = 3) -> str:
    return "[" + ", ".join(f"{value:+.4f}" for value in vector[:size]) + ", ...]"


def main() -> int:
    backend = get_embeddings()
    print(f"Provider: {type(backend).__name__}")
    if not isinstance(backend, JinaEmbeddings):
        print("Provider did not resolve to Jina; aborting.")
        return 2

    print(f"Model:    {backend.model}")
    print(f"Base URL: {backend.base_url}")
    print(f"Tasks:    docs={backend.document_task!r} query={backend.query_task!r}")

    with backend:
        # 1. Plain query embedding ------------------------------------------
        print("\n1) Query embedding")
        query_vector = backend.embed_query(TEXTS["en"])
        print(f"  dims={len(query_vector)}  {vector_preview(query_vector)}")
        check(len(query_vector) > 0, "embed_query returns a non-empty vector")

        # 2. Multilingual texts ---------------------------------------------
        print("\n2) Multilingual text embeddings")
        language_vectors = {
            language: backend.embed_texts([text], task=backend.query_task)[0]
            for language, text in TEXTS.items()
        }
        for language, vector in language_vectors.items():
            print(f"  {language}: dims={len(vector)}  {vector_preview(vector)}")
            check(
                len(vector) == len(query_vector),
                f"'{language}' vector has the same dimension as the query vector",
            )

        print("\n   Pairwise cosine similarity (all four mean the same thing):")
        languages = list(language_vectors)
        pairwise_similarities: list[float] = []
        for index, left in enumerate(languages):
            for right in languages[index + 1 :]:
                similarity = cosine(
                    language_vectors[left], language_vectors[right]
                )
                pairwise_similarities.append(similarity)
                print(f"    {left}-{right}: {similarity:.4f}")
                check(
                    similarity >= TEXT_SIMILARITY_FLOOR,
                    f"{left}-{right} similarity {similarity:.4f} >= {TEXT_SIMILARITY_FLOOR}",
                )
        mean_similarity = sum(pairwise_similarities) / len(pairwise_similarities)
        check(
            mean_similarity >= TEXT_SIMILARITY_MEAN_FLOOR,
            f"mean language similarity {mean_similarity:.4f} >= {TEXT_SIMILARITY_MEAN_FLOOR}",
        )

        # 3. Documents use the passage task --------------------------------
        print("\n3) Document embeddings (embed_documents)")
        document_vectors = backend.embed_documents(list(TEXTS.values()))
        check(
            len(document_vectors) == len(TEXTS),
            "embed_documents returns one vector per input text",
        )
        check(
            all(len(vector) == len(query_vector) for vector in document_vectors),
            "document vectors share the query dimension",
        )
        check(
            cosine(document_vectors[0], query_vector) > 0.5,
            "passage and query embeddings of the same sentence are similar "
            f"(cosine={cosine(document_vectors[0], query_vector):.4f})",
        )

        # 4. Images: URL and base64 ----------------------------------------
        print("\n4) Image embeddings")
        url_vector = backend.embed_image(IMAGE_URL)
        base64_vector = backend.embed_image(BASE64_IMAGE)
        print(f"  url:    dims={len(url_vector)}  {vector_preview(url_vector)}")
        print(f"  base64: dims={len(base64_vector)}  {vector_preview(base64_vector)}")
        check(
            len(url_vector) == len(query_vector),
            "image URL vector shares the text dimension",
        )
        check(
            len(base64_vector) == len(query_vector),
            "base64 image vector shares the text dimension",
        )
        check(
            vector_preview(url_vector) != vector_preview(base64_vector),
            "different images produce different vectors",
        )

        print("\n   Cross-modal cosine similarity:")
        for language, vector in language_vectors.items():
            similarity = cosine(vector, url_vector)
            print(f"    text-{language} vs image: {similarity:.4f}")
            check(
                similarity >= CROSS_MODAL_FLOOR,
                f"text-{language} vs image similarity {similarity:.4f} >= {CROSS_MODAL_FLOOR}",
            )

        # 5. Mixed batch keeps input order ---------------------------------
        print("\n5) Mixed batch ordering")
        # Use the document task so the mixed batch is comparable with the
        # passage embeddings produced by embed_documents/embed_image above.
        mixed = backend.embed_multimodal(
            [{"text": TEXTS["en"]}, {"image": IMAGE_URL}]
        )
        check(
            cosine(mixed[0], document_vectors[0]) >= DETERMINISM_FLOOR,
            "mixed batch item 0 matches the text-only document embedding",
        )
        check(
            cosine(mixed[1], url_vector) >= DETERMINISM_FLOOR,
            "mixed batch item 1 matches the image-only embedding",
        )

        # 6. Determinism and async parity ----------------------------------
        print("\n6) Determinism and async parity")
        repeat_vector = backend.embed_query(TEXTS["en"])
        check(
            cosine(query_vector, repeat_vector) >= DETERMINISM_FLOOR,
            "repeated query embeddings are stable",
        )
        async_vector = asyncio.run(backend.aembed_query(TEXTS["en"]))
        async_similarity = cosine(query_vector, async_vector)
        check(
            len(async_vector) == len(query_vector)
            and async_similarity >= DETERMINISM_FLOOR,
            f"aembed_query matches embed_query (cosine={async_similarity:.4f})",
        )

    print("\n" + "=" * 60)
    if failures:
        print(f"RESULT: {len(failures)} check(s) FAILED")
        for failure in failures:
            print(f"  - {failure}")
        return 1
    print("RESULT: all checks passed")
    return 0


if __name__ == "__main__":
    try:
        raise SystemExit(main())
    except JinaEmbeddingError as err:
        print(f"\nJina API error: {err}")
        raise SystemExit(1)
    except ValueError as err:
        print(f"\nConfiguration error: {err}")
        raise SystemExit(2)
