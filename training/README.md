# Train a custom Leo model (LoRA starter)

This folder is a reproducible starting point for adapting an existing open-weight instruction model to Leo's style and domain. It does **not** train a ChatGPT-scale foundation model from scratch and does not include model weights.

## Prepare data

Edit `data/leo_sample.jsonl`. Each line must be JSON with a `messages` array containing `system`, `user`, and `assistant` turns. Use examples you own or are licensed to use. Remove private information. A handful of examples is only a smoke test; useful fine-tuning normally needs hundreds or thousands of high-quality, diverse, reviewed examples plus held-out evaluation data.

## Train

Use a CUDA-enabled Linux machine or GPU notebook. The 3B base model and training stack need substantial disk, RAM and GPU memory; 4-bit LoRA reduces but does not remove hardware requirements.

```bash
cd training
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
python train_lora.py --base-model Qwen/Qwen2.5-3B-Instruct --data data/leo_sample.jsonl --output outputs/leo-qwen-lora --epochs 3
```

The result is a LoRA adapter. To deploy it, merge it with the exact same base model using PEFT, evaluate it, then quantize/export to a runtime supported by the target device (for Android, investigate LiteRT-LM or llama.cpp/GGUF). Do not ship a multi-gigabyte model inside the APK by default; provide an explicit model download manager with licence, checksum, storage and Wi-Fi controls.

## Quality gates

Keep a separate test set. Evaluate factuality, instruction following, refusal behavior, tool-call correctness, multilingual quality, latency, memory and battery use. Compare the fine-tuned adapter against the untouched base model. Fine-tuning changes response behavior; it does not automatically add current knowledge, web access, tools, or reasoning guarantees. Use retrieval and tools for those capabilities.

## One-click on your laptop (v1.8.1)

Double-click `TRAIN_LEO_WINDOWS.bat` (needs an NVIDIA GPU, 8 GB+ VRAM). It builds `data/leo_train.jsonl` (hand-written Leo conversations + every knowledge note in the app), trains a LoRA, and merges it to `outputs/leo-merged`. Add your own examples to `data/my_examples.jsonl` (same format as `leo_sample.jsonl`) and run again. About 90 examples teach Leo's *style and manners*; they do not add new knowledge or beat the base model. Aim for hundreds of reviewed examples.

## Use it in Leo

- **On a laptop/server (easiest):** serve `outputs/leo-merged` with Ollama or llama.cpp, point `backend/.env` at it (see `docs/LEO_MODEL_TIERS.md`), and add it in Leo's Model library as a custom endpoint.
- **On the phone itself:** convert the merged model with MLC (`mlc_llm convert_weight` + `gen_config`), host the files on HTTPS, then add a custom on-phone model id. This step needs the MLC toolchain and was not run here.
