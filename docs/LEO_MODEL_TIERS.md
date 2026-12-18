# Leo model tiers: hybrid online + offline plan

Leo uses one chat interface with multiple model tiers. The tier names are product aliases, not claims that Leo has trained its own foundation model.

| Tier | Route | Intended use | Approximate device RAM guidance |
|---|---|---|---|
| Leo Nano | Local | Fast basic chat, short answers | 4–6 GB |
| Leo Mini | Local | General chat and light coding | 8–12 GB |
| Leo Pro | Local | Stronger coding and analysis | 16 GB+ |
| Leo Ultra | Cloud | Advanced reasoning using a configured hosted model | Internet required; phone RAM is not the limiting factor |

These are planning ranges, not guarantees. Quantization, context length, Android/WebView overhead, runtime and free memory all affect whether a model fits. Model weights also need storage space. A phone may run a smaller model than its total RAM suggests because Android and other apps need memory too.

## Configure the local tiers

The gateway uses Ollama's OpenAI-compatible endpoint. Install Ollama on a trusted computer/server, pull model tags that are available in your Ollama installation, and set the matching environment variables in `backend/.env`:

```env
OLLAMA_BASE_URL=http://127.0.0.1:11434
LEO_NANO_MODEL=<small-quantized-model-tag>
LEO_MINI_MODEL=<medium-quantized-model-tag>
LEO_PRO_MODEL=<larger-quantized-model-tag>
```

The example `.env.example` contains illustrative tags only. Check the model provider's license and hardware requirements before downloading. For an Android phone to use a computer-hosted local model, both devices need a private trusted network path to the gateway. This is not the same as fully on-device offline inference.

For true phone-only offline inference, integrate a native Android runtime (for example, LiteRT-LM or another supported on-device runtime), download model weights with user consent, and test on each target device. The current Capacitor app's existing on-phone model entries are not proof that every model runs offline on every phone.

## Configure cloud intelligence

Set these only on the backend server, never in the Android app or a public repository:

```env
CLOUD_BASE_URL=https://api.openai.com/v1
CLOUD_MODEL=<model-available-to-your-account>
CLOUD_API_KEY=<secret>
LEO_API_KEY=<separate-long-random-gateway-secret>
```

`leo-ultra` and `leo-cloud` route to the configured cloud model. A provider account, valid API key, billing/usage limits and network access are required. The API key is not included in this project.

## API routes

- `GET /health` — gateway health and configured tier status.
- `GET /v1/models` — aliases currently exposed by the gateway.
- `GET /v1/capabilities` — tier descriptions and approximate RAM guidance.
- `POST /v1/chat/completions` — OpenAI-compatible chat endpoint.
- `POST /v1/knowledge` — add a text item to the local SQLite FTS knowledge store.

## ChatGPT-like product architecture

A ChatGPT-like experience is more than a model. Leo's roadmap should include:

1. Model routing and provider adapters.
2. Conversation state and user-controlled memory.
3. Retrieval over user-approved files and knowledge sources.
4. Tool calling with explicit permissions and confirmations for consequential actions.
5. Web search with source attribution when online.
6. Multimodal input (images, audio and documents) where the selected model/runtime supports it.
7. Streaming responses, cancellation, retries and graceful fallback.
8. Safety filters, rate limits, secret management and audit logs.
9. Evaluation datasets and regression tests before model or prompt releases.
10. Native Android offline inference and device-aware model downloads.

The included LoRA training starter creates an adapter for a selected base model; it does not train a frontier-scale model or make a small model equivalent to ChatGPT. A useful first custom model is a carefully evaluated Leo-tuned adapter on a licensed open-weight base model.
