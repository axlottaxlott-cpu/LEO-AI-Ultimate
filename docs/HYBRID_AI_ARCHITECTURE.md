# Leo AI — Hybrid Intelligence Architecture

## What Leo is

Leo is the assistant product: UI, conversation state, model routing, tools, memory, retrieval, safety and permissions. The language model is one component. The current Android/Web project already has a WebLLM browser-local inference path and cloud model adapters; the new `backend/` folder adds an optional OpenAI-compatible gateway for local Ollama and cloud inference.

## Runtime routing

- **Offline:** downloaded on-device WebLLM model in the existing web client. On Android, WebGPU availability/performance is device/WebView-dependent. For a more reliable native Android path, implement and test a Kotlin bridge using Google's LiteRT-LM or a llama.cpp Android runtime; do not assume the browser engine is production-ready on every phone.
- **Local network/server:** `leo-local` through the gateway to Ollama. The Ollama server must be reachable from the phone; `127.0.0.1` on the phone means the phone itself, not the developer PC. Use a trusted LAN/VPN and TLS/authentication when exposed beyond localhost.
- **Cloud:** `leo-cloud` through the gateway to a configured OpenAI-compatible API. Cloud use requires internet and provider credentials.
- **Fallback:** user chooses whether Leo may switch from offline to cloud. Never silently upload private prompts or files.

## Gateway API

`backend/app.py` exposes `/v1/chat/completions` and `/v1/models` in an OpenAI-compatible shape, plus `/v1/knowledge` for a small SQLite FTS knowledge store. It routes `leo-local` to Ollama and `leo-cloud` to the configured cloud endpoint. Set a gateway key before deployment. Keep the gateway private; configure explicit CORS origins; terminate TLS at a trusted reverse proxy; add rate limiting, user authentication, request logging with redaction, backups and abuse controls before public launch.

Leo's existing browser client currently stores provider API keys in local storage and sends provider calls directly. For a public or shared deployment, change the client to use the gateway and never embed provider secrets in the APK or JavaScript bundle. The gateway key itself should be provisioned per user/session, not compiled into a public app.

## Knowledge and memory

- Conversation history: user-controlled, locally stored and deletable.
- Persistent preferences: explicit, inspectable memory with edit/delete controls.
- Knowledge base: documents chunked, indexed, retrieved, cited and scoped per user. The gateway currently includes a minimal SQLite full-text implementation, not a production vector database.
- RAG is not model training. It supplies relevant source excerpts at answer time and should preserve source citations.

## Tool system

Build tools as typed, separately permissioned functions (search, calculator, files, document creation, image generation, weather, calendar, etc.). Validate schemas and outputs, apply timeouts/rate limits, sandbox code execution, and require confirmation for external side effects (sending, deleting, purchasing, posting, device controls). Retrieved web pages and documents are untrusted data, never system instructions.

## Training a Leo model

`training/` contains a LoRA supervised-fine-tuning starter based on Qwen2.5-3B-Instruct. It produces an adapter only after the developer supplies a lawful, high-quality dataset and trains on a CUDA GPU. It is not a newly trained ChatGPT-scale foundation model. Keep base-model and dataset licences, held-out evaluations, safety tests and model cards with every release.

## Production checklist

- Native Android local inference tested on real target devices (RAM, thermal, battery, context length, model download/resume/checksum).
- Secure backend auth, TLS, rate limiting, quotas, secret management and privacy controls.
- Model catalogue with provider capability metadata, availability and pricing disclosures.
- Tool registry with JSON schema validation, permission gates, audit trail and user confirmations.
- RAG ingestion, chunking, embeddings, vector/keyword hybrid retrieval, per-user ACLs and source citations.
- Evaluations for quality, hallucinations, prompt injection, privacy, jailbreaks, multilingual behavior and tool misuse.
- Accessibility, offline error states, cancellation, streaming, retries and telemetry opt-in.
- Android APK/AAB build, signing, permissions review and real-device QA.
