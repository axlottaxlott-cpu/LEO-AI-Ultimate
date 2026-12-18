# Leo AI Hybrid Upgrade — Start Here

This package adds a backend gateway and a custom-model training starter to the existing Leo AI app.

## 1. Run the gateway locally

Install Ollama on your computer and download a model, for example:

```bash
ollama pull qwen2.5:3b
```

Then:

```bash
cd backend
python -m venv .venv
# Windows: .venv\\Scripts\\activate
# macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
copy .env.example .env   # Windows; edit values before deployment
# macOS/Linux: cp .env.example .env
uvicorn app:app --host 0.0.0.0 --port 8000
```

For a phone to reach the computer, set `OLLAMA_BASE_URL` to the Ollama host as seen by the gateway, and configure the gateway's reachable HTTPS address in Leo's custom model entry. Do not expose Ollama or the gateway directly to the public internet.

## 2. Connect Leo

In Leo open **Teach → Model library → Add a model → My own address**. Enter:

- Name: `Leo Local Gateway`
- Model: `leo-local`
- Address: `https://YOUR-PRIVATE-GATEWAY/v1/chat/completions`
- API key: your gateway bearer key

The current UI's custom endpoint requires HTTPS. For local development use a trusted HTTPS tunnel or reverse proxy; do not weaken the production client to accept arbitrary cleartext endpoints. To use cloud, add a second entry with model `leo-cloud`; configure the cloud provider key only on the gateway.

## 3. Offline on the phone

Use the existing **On-phone** model entries and download a compatible model while online. After it is cached, local inference may work without internet, subject to WebGPU/WebView/device support. Cloud search, hosted models and remote tools will not work offline. Native Android LiteRT-LM integration remains a separate engineering step and needs real-device testing.

## 4. Train your Leo adapter

See `training/README.md`. The included sample dataset is only a format demonstration. Supply your own reviewed dataset and train on a CUDA GPU. The result is a LoRA adapter, not ChatGPT itself.

## Status and limitations

The source app is still a Capacitor web app. This upgrade adds a runnable backend and training starter; it does not include trained model weights, provider credentials, a deployed server, or a compiled/tested APK. The backend, training script and Android app must be integrated and tested in the target deployment before public release.

## 5. Leo's ChatGPT-like model tiers

See `docs/LEO_MODEL_TIERS.md` for the Nano / Mini / Pro / Ultra plan, hardware guidance, security notes and true on-device offline requirements. The gateway now exposes `GET /v1/capabilities` and supports the aliases `leo-nano`, `leo-mini`, `leo-pro`, and `leo-ultra`. Configure tier-specific local model tags and cloud credentials in the backend `.env` file. These are routing aliases; no foundation model weights are bundled or claimed to be trained.
