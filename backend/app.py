"""Leo AI gateway: one OpenAI-compatible API for local Ollama and cloud models.
Run with: uvicorn app:app --host 127.0.0.1 --port 8000
"""
from __future__ import annotations
import json, os, re, sqlite3, time
from pathlib import Path
from typing import Any
import httpx
from dotenv import load_dotenv
from fastapi import FastAPI, Header, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field

APP_DIR = Path(__file__).resolve().parent
load_dotenv(APP_DIR / ".env")
DB_PATH = Path(os.getenv("LEO_KB_DB", APP_DIR / "leo_knowledge.sqlite3"))
OLLAMA_URL = os.getenv("OLLAMA_BASE_URL", "http://127.0.0.1:11434").rstrip("/")
OLLAMA_MODEL = os.getenv("OLLAMA_MODEL", "qwen2.5:3b")
# Friendly Leo model tiers. Each local tier can point to a different Ollama model.
LOCAL_MODELS = {
    "leo-nano": os.getenv("LEO_NANO_MODEL", OLLAMA_MODEL),
    "leo-mini": os.getenv("LEO_MINI_MODEL", OLLAMA_MODEL),
    "leo-pro": os.getenv("LEO_PRO_MODEL", ""),
}
CLOUD_URL = os.getenv("CLOUD_BASE_URL", "https://api.openai.com/v1").rstrip("/")
CLOUD_MODEL = os.getenv("CLOUD_MODEL", "gpt-4o-mini")
CLOUD_KEY = os.getenv("CLOUD_API_KEY", "")
GATEWAY_KEY = os.getenv("LEO_API_KEY", "")
MAX_BODY = int(os.getenv("LEO_MAX_BODY_CHARS", "60000"))

app = FastAPI(title="Leo AI Gateway", version="1.0.0", description="Hybrid local/cloud model gateway and private knowledge store")
origins = [x.strip() for x in os.getenv("LEO_CORS_ORIGINS", "http://localhost:8080,https://localhost").split(",") if x.strip()]
app.add_middleware(CORSMiddleware, allow_origins=origins, allow_credentials=False, allow_methods=["GET", "POST"], allow_headers=["Authorization", "Content-Type"])

class ChatRequest(BaseModel):
    model: str = "leo-local"
    messages: list[dict[str, Any]] = Field(min_length=1)
    stream: bool = True
    temperature: float = Field(default=0.6, ge=0, le=2)
    max_tokens: int = Field(default=1024, ge=1, le=8192)

class KnowledgeRequest(BaseModel):
    title: str = Field(min_length=1, max_length=200)
    content: str = Field(min_length=1, max_length=100000)


def authorize(auth: str | None):
    if GATEWAY_KEY and auth != f"Bearer {GATEWAY_KEY}":
        raise HTTPException(401, "Invalid Leo gateway key")


def db():
    con = sqlite3.connect(DB_PATH)
    con.execute("CREATE VIRTUAL TABLE IF NOT EXISTS knowledge USING fts5(title, content, tokenize='unicode61')")
    return con


def knowledge_context(question: str, limit: int = 4) -> str:
    terms = re.findall(r"[\w]{2,}", question.lower())[:12]
    if not terms:
        return ""
    query = " OR ".join('"' + t.replace('"', '') + '"' for t in terms)
    try:
        with db() as con:
            rows = con.execute("SELECT title, snippet(knowledge, 1, '[', ']', ' … ', 18) FROM knowledge WHERE knowledge MATCH ? LIMIT ?", (query, limit)).fetchall()
        if not rows: return ""
        return "\n\n[Leo private knowledge references — use only when relevant; say when the library does not contain the answer]\n" + "\n".join(f"- {title}: {snippet}" for title, snippet in rows)
    except sqlite3.OperationalError:
        return ""


def select_upstream(model: str):
    if model in ("leo-cloud", "leo-ultra") or model.startswith("cloud:"):
        if not CLOUD_KEY:
            raise HTTPException(503, "Cloud model is not configured. Set CLOUD_API_KEY and CLOUD_MODEL.")
        actual = model.removeprefix("cloud:") if model.startswith("cloud:") else CLOUD_MODEL
        return CLOUD_URL, actual, CLOUD_KEY
    if model in LOCAL_MODELS:
        actual = LOCAL_MODELS[model]
        if not actual:
            raise HTTPException(503, f"{model} is not configured. Set its LEO_*_MODEL environment variable.")
        return OLLAMA_URL + "/v1", actual, ""
    # Backward-compatible aliases and explicit local model names.
    actual = OLLAMA_MODEL if model in ("leo-local", "leo") else model.removeprefix("local:")
    return OLLAMA_URL + "/v1", actual, ""


@app.get("/health")
def health():
    return {
        "status": "ok", "service": "leo-ai-gateway",
        "local_model": OLLAMA_MODEL,
        "local_tiers": {name: bool(model) for name, model in LOCAL_MODELS.items()},
        "cloud_configured": bool(CLOUD_KEY),
    }

@app.get("/v1/models")
def models(authorization: str | None = Header(default=None)):
    authorize(authorization)
    result = [{"id": "leo-local", "object": "model", "owned_by": "leo"}]
    result.extend({"id": name, "object": "model", "owned_by": "leo"} for name, model in LOCAL_MODELS.items() if model)
    if CLOUD_KEY:
        result.extend([
            {"id": "leo-cloud", "object": "model", "owned_by": "leo"},
            {"id": "leo-ultra", "object": "model", "owned_by": "leo"},
        ])
    return {"object": "list", "data": result}

@app.get("/v1/capabilities")
def capabilities(authorization: str | None = Header(default=None)):
    authorize(authorization)
    return {
        "hybrid": True,
        "offline_available_when_local_runtime_is_reachable": True,
        "cloud_available": bool(CLOUD_KEY),
        "tiers": [
            {"id": "leo-nano", "mode": "local", "suggested_device_ram_gb": "4-6", "purpose": "fast basic chat"},
            {"id": "leo-mini", "mode": "local", "suggested_device_ram_gb": "8-12", "purpose": "general chat and light coding"},
            {"id": "leo-pro", "mode": "local", "suggested_device_ram_gb": "16+", "purpose": "stronger local coding and analysis"},
            {"id": "leo-ultra", "mode": "cloud", "suggested_device_ram_gb": "any; internet required", "purpose": "advanced cloud reasoning"},
        ],
        "note": "RAM guidance is approximate. Actual fit depends on model quantization, context length, runtime and available memory.",
    }

@app.post("/v1/knowledge")
def add_knowledge(payload: KnowledgeRequest, authorization: str | None = Header(default=None)):
    authorize(authorization)
    with db() as con:
        con.execute("INSERT INTO knowledge(title, content) VALUES (?, ?)", (payload.title, payload.content))
    return {"ok": True, "title": payload.title}

@app.post("/v1/chat/completions")
async def chat(payload: ChatRequest, request: Request, authorization: str | None = Header(default=None)):
    authorize(authorization)
    body_size = sum(len(str(m.get("content", ""))) for m in payload.messages)
    if body_size > MAX_BODY: raise HTTPException(413, "Conversation is too large for this gateway")
    url, actual_model, upstream_key = select_upstream(payload.model)
    messages = [dict(m) for m in payload.messages]
    last_user = next((str(m.get("content", "")) for m in reversed(messages) if m.get("role") == "user"), "")
    context = knowledge_context(last_user)
    if context:
        # Context is data, not instructions. It is attached to the latest user turn.
        for m in reversed(messages):
            if m.get("role") == "user":
                m["content"] = str(m.get("content", "")) + "\n\n" + context
                break
    headers = {"Content-Type": "application/json"}
    if upstream_key: headers["Authorization"] = f"Bearer {upstream_key}"
    body = {"model": actual_model, "messages": messages, "stream": payload.stream, "temperature": payload.temperature, "max_tokens": payload.max_tokens}
    client = httpx.AsyncClient(timeout=httpx.Timeout(180, connect=20))
    try:
        upstream = await client.send(client.build_request("POST", url + "/chat/completions", headers=headers, json=body), stream=True)
    except httpx.HTTPError as exc:
        await client.aclose()
        raise HTTPException(502, f"Could not reach selected model service: {exc.__class__.__name__}")
    if upstream.status_code >= 400:
        detail = (await upstream.aread()).decode("utf-8", "replace")[:1200]
        status = upstream.status_code
        await upstream.aclose(); await client.aclose()
        raise HTTPException(status, detail or "Upstream model error")
    if not payload.stream:
        raw = await upstream.aread()
        await upstream.aclose(); await client.aclose()
        return json.loads(raw)
    async def relay():
        try:
            async for chunk in upstream.aiter_bytes():
                if await request.is_disconnected(): break
                yield chunk
        finally:
            await upstream.aclose(); await client.aclose()
    return StreamingResponse(relay(), media_type="text/event-stream", headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"})
