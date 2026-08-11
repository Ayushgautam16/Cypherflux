import os
import threading
import uuid
from pathlib import Path

os.environ.setdefault("USE_TF", "0")
os.environ.setdefault("USE_TORCH", "1")
os.environ.setdefault("ANONYMIZED_TELEMETRY", "False")

from langchain_chroma import Chroma
from langchain_community.embeddings import HuggingFaceEmbeddings
from langchain_core.documents import Document
from langchain_text_splitters import RecursiveCharacterTextSplitter

ROOT = Path(__file__).resolve().parent.parent
CHROMA_DIR = str(ROOT / "vector_db")
EMBEDDING_MODEL = "all-MiniLM-L6-v2"

_CHROMA_LOCK = threading.Lock()
_EMBEDDINGS = None


def get_embeddings():
    global _EMBEDDINGS
    if _EMBEDDINGS is not None:
        return _EMBEDDINGS
    try:
        import torch

        device = "cuda" if torch.cuda.is_available() else "cpu"
    except Exception:
        device = "cpu"

    _EMBEDDINGS = HuggingFaceEmbeddings(
        model_name=EMBEDDING_MODEL,
        model_kwargs={"device": device},
    )
    return _EMBEDDINGS


def _split_transcript(transcript: str) -> list[Document]:
    splitter = RecursiveCharacterTextSplitter(chunk_size=500, chunk_overlap=50)
    chunks = splitter.split_text(transcript or "")
    if not chunks:
        chunks = [transcript or "Empty transcript"]
    return [
        Document(page_content=chunk, metadata={"chunk_index": i})
        for i, chunk in enumerate(chunks)
    ]


def build_vector_store(transcript: str, collection_name: str | None = None) -> Chroma:
    """Build an in-memory vector store (avoids ChromaDB persistent tenant/thread issues)."""
    docs = _split_transcript(transcript)
    embeddings = get_embeddings()
    name = collection_name or f"meeting_{uuid.uuid4().hex[:12]}"

    with _CHROMA_LOCK:
        print(f"Building in-memory vector store: {name}")
        return Chroma.from_documents(
            documents=docs,
            embedding=embeddings,
            collection_name=name,
        )


def get_retriever(vector_store: Chroma, k: int = 4):
    return vector_store.as_retriever(
        search_type="similarity",
        search_kwargs={"k": k},
    )
