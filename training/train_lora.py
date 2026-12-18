"""Starter supervised fine-tuning for a Leo instruction model using LoRA.
This creates an adapter, not a new foundation model. Run on a CUDA Linux machine.
"""
import argparse, json
from datasets import Dataset
from transformers import AutoTokenizer, AutoModelForCausalLM, TrainingArguments, Trainer, DataCollatorForSeq2Seq, BitsAndBytesConfig
from peft import LoraConfig, get_peft_model, prepare_model_for_kbit_training
import torch

p = argparse.ArgumentParser()
p.add_argument('--base-model', default='Qwen/Qwen2.5-3B-Instruct')
p.add_argument('--data', default='data/leo_sample.jsonl')
p.add_argument('--output', default='outputs/leo-qwen-lora')
p.add_argument('--epochs', type=float, default=3)
p.add_argument('--max-length', type=int, default=2048)
p.add_argument('--full-precision', action='store_true', help='Do not load base weights in 4-bit')
a = p.parse_args()
if not torch.cuda.is_available(): raise SystemExit('CUDA GPU required for this starter recipe. Use a cloud GPU or adapt for CPU (very slow).')
rows=[]
with open(a.data, encoding='utf-8') as f:
    for line in f:
        if line.strip(): rows.append(json.loads(line))
if not rows: raise SystemExit('Training file is empty')
tok=AutoTokenizer.from_pretrained(a.base_model, trust_remote_code=True)
if tok.pad_token is None: tok.pad_token=tok.eos_token

def encode(row):
    msgs=row['messages']
    text=tok.apply_chat_template(msgs, tokenize=False, add_generation_prompt=False)
    ids=tok(text, truncation=True, max_length=a.max_length, add_special_tokens=False)['input_ids']
    # Mask only system/user message spans; retain all assistant response spans.
    labels=ids.copy()
    previous=0
    for i,m in enumerate(msgs):
        prefix=tok.apply_chat_template(msgs[:i+1], tokenize=False, add_generation_prompt=False)
        end=min(len(tok(prefix, add_special_tokens=False)['input_ids']),len(labels))
        if m['role'] != 'assistant':
            labels[previous:end]=[-100]*(end-previous)
        previous=end
    return {'input_ids':ids,'attention_mask':[1]*len(ids),'labels':labels}

ds=Dataset.from_list(rows).map(encode, remove_columns=list(rows[0].keys()))
quant=None
if not a.full_precision:
    quant=BitsAndBytesConfig(load_in_4bit=True, bnb_4bit_quant_type='nf4', bnb_4bit_compute_dtype=torch.bfloat16 if torch.cuda.is_bf16_supported() else torch.float16, bnb_4bit_use_double_quant=True)
model=AutoModelForCausalLM.from_pretrained(a.base_model, quantization_config=quant, device_map='auto', torch_dtype='auto', trust_remote_code=True)
if quant: model=prepare_model_for_kbit_training(model)
model=get_peft_model(model, LoraConfig(r=16,lora_alpha=32,lora_dropout=0.05,bias='none',task_type='CAUSAL_LM',target_modules='all-linear'))
model.print_trainable_parameters()
args=TrainingArguments(output_dir=a.output, num_train_epochs=a.epochs, per_device_train_batch_size=1, gradient_accumulation_steps=8, learning_rate=2e-4, logging_steps=5, save_strategy='epoch', gradient_checkpointing=True, fp16=not torch.cuda.is_bf16_supported(), bf16=torch.cuda.is_bf16_supported(), report_to='none', remove_unused_columns=False)
trainer=Trainer(model=model,args=args,train_dataset=ds,data_collator=DataCollatorForSeq2Seq(tok, model=model, label_pad_token_id=-100, pad_to_multiple_of=8))
trainer.train(); trainer.save_model(a.output); tok.save_pretrained(a.output)
print(f'Leo LoRA adapter saved to: {a.output}')
