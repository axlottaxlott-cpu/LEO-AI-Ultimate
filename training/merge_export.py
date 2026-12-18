"""Merge the trained Leo LoRA adapter into its base model so it can be converted for phones.
python merge_export.py --base-model Qwen/Qwen2.5-1.5B-Instruct --adapter outputs/leo-lora --output outputs/leo-merged
"""
import argparse, torch
from transformers import AutoModelForCausalLM, AutoTokenizer
from peft import PeftModel
p = argparse.ArgumentParser()
p.add_argument('--base-model', required=True); p.add_argument('--adapter', required=True); p.add_argument('--output', default='outputs/leo-merged')
a = p.parse_args()
tok = AutoTokenizer.from_pretrained(a.base_model, trust_remote_code=True)
m = AutoModelForCausalLM.from_pretrained(a.base_model, torch_dtype=torch.float16, trust_remote_code=True)
m = PeftModel.from_pretrained(m, a.adapter).merge_and_unload()
m.save_pretrained(a.output, safe_serialization=True); tok.save_pretrained(a.output)
print('Merged model saved to', a.output)
