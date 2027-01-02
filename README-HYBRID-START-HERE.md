# Leo AI Hybrid Upgrade — Start Here

This package adds a backend gateway and a custom-model training starter to the existing Leo AI app.

## 1. Run the gateway on your laptop

Install Ollama and download a model, for example:

```bash
ollama pull qwen2.5:3b
```

In `backend/.env`, set `LEO_API_KEY` to a long random value. Do not share or commit this key. Then run `backend/run_windows.bat`. The launcher installs the Python requirements if needed, checks that a key is configured, and listens only on `127.0.0.1:8000`.

The laptop performs the Ollama inference. Keep Ollama and the gateway bound to the laptop; the phone connects through HTTPS as described below.

## 2. Give the phone a trusted HTTPS address

Leo's custom model form requires an HTTPS URL. A plain `http://192.168...` address will not work.

For a temporary test, install Cloudflare Tunnel (`cloudflared`) on the laptop. Keep the Leo gateway running, open another terminal, and run:

```bash
cloudflared tunnel --url http://127.0.0.1:8000
```

The command prints a temporary `https://...` address. Keep that terminal running while using Leo; the address changes when the tunnel restarts. This makes the gateway reachable through a public HTTPS hostname, so the gateway key is required. Do not share the URL or key. For a permanent setup, use a managed HTTPS reverse proxy/tunnel with access controls.

In Leo open **Teach → Model library → Add a model → My own address** and enter:

- Name: `Leo Laptop`
- Model: `leo-mini`
- Address: `https://THE-TUNNEL-HOST/v1/chat/completions`
- API key: the exact `LEO_API_KEY` value from `backend/.env`

Choose another supported alias (`leo-nano`, `leo-pro`, or `leo-ultra`) if configured for your laptop. The aliases route to configured models; they do not include new model weights. To use a cloud model, configure its provider key only in the gateway's `.env`.

## 3. Offline on the phone

Use the existing **On-phone** model entries and download a compatible model while online. After it is cached, local inference may work without internet, subject to WebGPU/WebView/device support. Cloud search, hosted models and remote tools will not work offline. Native Android LiteRT-LM integration remains a separate engineering step and needs real-device testing.

## 4. Train your Leo adapter

See `training/README.md`. The included sample dataset is only a format demonstration. Supply your own reviewed dataset and train on a CUDA GPU. The result is a LoRA adapter, not ChatGPT itself.

## Status and limitations

The source app is still a Capacitor web app. This upgrade adds a runnable backend and training starter; it does not include trained model weights, provider credentials, a deployed server, or a compiled/tested APK. The backend, training script and Android app must be integrated and tested in the target deployment before public release.

## 5. Leo's model tiers

See `docs/LEO_MODEL_TIERS.md` for the Nano / Mini / Pro / Ultra plan, hardware guidance, security notes and true on-device offline requirements. The gateway exposes `GET /v1/capabilities` and supports aliases `leo-nano`, `leo-mini`, `leo-pro`, and `leo-ultra`. Configure tier-specific local model tags and cloud credentials in the backend `.env` file.
