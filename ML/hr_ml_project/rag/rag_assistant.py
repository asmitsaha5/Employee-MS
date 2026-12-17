"""Policy-grounded answers using the project's persisted Chroma index."""
from __future__ import annotations

import os
import sys
from pathlib import Path
from typing import Any

import chromadb
import ollama
from sentence_transformers import SentenceTransformer

ROOT = Path(__file__).resolve().parents[1]
DB_DIR = ROOT / "rag" / "chroma_db"
POLICY_DIR = ROOT / "rag" / "policies"
EMBED_MODEL = os.getenv("RAG_EMBED_MODEL", "all-MiniLM-L6-v2")
LLM_MODEL = os.getenv("OLLAMA_MODEL", "llama3.2")
SIM_THRESHOLD = float(os.getenv("RAG_SIM_THRESHOLD", "0.25"))
TOP_K = int(os.getenv("RAG_TOP_K", "4"))
REFUSAL = "I can only answer questions about company policy."

_client = None
_collection = None
_embedder = None
_ollama = None


def _get_collection():
    global _client, _collection
    if _collection is not None:
        return _collection
    _client = chromadb.PersistentClient(path=str(DB_DIR))
    collections = _client.list_collections()
    # Support both Chroma releases that return collection objects and releases
    # that return names. Prefer a populated collection so the existing index is reused.
    for item in collections:
        name = item if isinstance(item, str) else item.name
        collection = _client.get_collection(name=name)
        if collection.count() > 0:
            _collection = collection
            return _collection
    if collections:
        item = collections[0]
        name = item if isinstance(item, str) else item.name
        _collection = _client.get_collection(name=name)
    else:
        _collection = _client.get_or_create_collection(
            name="policies", metadata={"hnsw:space": "cosine"}
        )
    return _collection


def _get_embedder():
    global _embedder
    if _embedder is None:
        _embedder = SentenceTransformer(EMBED_MODEL)
    return _embedder


def _get_ollama():
    global _ollama
    if _ollama is None:
        _ollama = ollama.Client(host=os.getenv("OLLAMA_HOST", "http://localhost:11434"))
    return _ollama


def ingest() -> int:
    files = sorted(POLICY_DIR.glob("*.txt"))
    if not files:
        raise FileNotFoundError(f"No .txt policy files found in {POLICY_DIR}")
    documents, metadatas, ids = [], [], []
    for file_path in files:
        words = file_path.read_text(encoding="utf-8").split()
        chunk_size, overlap = 180, 30
        for start in range(0, len(words), chunk_size - overlap):
            chunk = " ".join(words[start:start + chunk_size]).strip()
            if not chunk:
                continue
            documents.append(chunk)
            metadatas.append({"source": file_path.name, "chunk": len(documents)})
            ids.append(f"{file_path.stem}-{start}")
    embeddings = _get_embedder().encode(documents, normalize_embeddings=True).tolist()
    _get_collection().upsert(ids=ids, documents=documents, metadatas=metadatas,
                             embeddings=embeddings)
    return len(documents)


def status() -> dict[str, Any]:
    try:
        count = _get_collection().count()
    except Exception as exc:
        return {"status": "index unavailable", "indexed_chunks": 0, "error": str(exc)}
    if count < 1:
        return {"status": "no indexed policy documents", "indexed_chunks": 0}
    try:
        response = _get_ollama().list()
        models = response.get("models", []) if isinstance(response, dict) else response.models
        available = [m.get("name", m.get("model", "")) if isinstance(m, dict) else getattr(m, "model", "") for m in models]
        if not any(name.split(":")[0] == LLM_MODEL.split(":")[0] for name in available):
            return {"status": f"Ollama model {LLM_MODEL} is not installed", "indexed_chunks": count}
    except Exception as exc:
        return {"status": "Ollama is unavailable", "indexed_chunks": count, "error": str(exc)}
    return {"status": "ready", "indexed_chunks": count, "model": LLM_MODEL}


def ask(question: str) -> dict[str, Any]:
    collection = _get_collection()
    if collection.count() < 1:
        return {"answer": "No indexed policy documents are available to answer this question yet.",
                "sources": [], "top_similarity": 0.0}

    embedding = _get_embedder().encode(question, normalize_embeddings=True).tolist()
    result = collection.query(query_embeddings=[embedding], n_results=TOP_K,
                              include=["documents", "metadatas", "distances"])
    docs = (result.get("documents") or [[]])[0]
    metadata = (result.get("metadatas") or [[]])[0]
    distances = (result.get("distances") or [[]])[0]
    hits = []
    for doc, meta, distance in zip(docs, metadata, distances):
        similarity = max(0.0, min(1.0, 1.0 - float(distance)))
        if doc and similarity >= SIM_THRESHOLD:
            source = (meta or {}).get("source") or (meta or {}).get("file") or (meta or {}).get("filename") or "Policy document"
            hits.append({"text": doc, "source": Path(str(source)).name, "similarity": similarity})

    if not hits:
        return {"answer": REFUSAL, "sources": [], "top_similarity": round(1.0 - float(distances[0]), 3) if distances else 0.0}

    context = "\n\n".join(f"[{hit['source']}] {hit['text']}" for hit in hits)
    prompt = (
        "You are a company policy assistant. Answer only using the policy context below. "
        "If the context does not contain the answer, reply exactly: " + REFUSAL + " "
        "Cite each supporting source file name in square brackets.\n\n"
        f"Policy context:\n{context}\n\nQuestion: {question}\nAnswer:"
    )
    response = _get_ollama().chat(model=LLM_MODEL, messages=[{"role": "user", "content": prompt}])
    message = response.get("message", {}) if isinstance(response, dict) else response.message
    answer = message.get("content", "") if isinstance(message, dict) else message.content
    return {"answer": answer or REFUSAL,
            "sources": list(dict.fromkeys(hit["source"] for hit in hits)),
            "top_similarity": round(max(hit["similarity"] for hit in hits), 3)}


if __name__ == "__main__":
    command = sys.argv[1] if len(sys.argv) > 1 else ""
    if command == "ingest":
        print(f"Indexed {ingest()} policy chunks")
    elif command == "ask" and len(sys.argv) > 2:
        print(ask(" ".join(sys.argv[2:])))
    else:
        print("Usage: python -m rag.rag_assistant ingest | ask <question>")
