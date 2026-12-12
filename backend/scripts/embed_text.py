import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from ai import get_embeddings


def create_embedding(text: str) -> list[float]:
    embeddings = get_embeddings()
    vector = embeddings.embed_query(text)
    print("Text:", text)
    print("Dimensions:", len(vector))
    print("Embedding (first 10):", vector[:10])
    return vector


if __name__ == "__main__":
    dummy_text = "Patient driving instructor for nervous beginners in Faridabad."
    create_embedding(dummy_text)
