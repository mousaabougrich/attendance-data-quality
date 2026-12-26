"""Small Kaggle compatibility test for the Mousaaid reader. Synthetic data only."""
import json
import os
from pathlib import Path
import subprocess
import sys

os.environ["HF_HUB_DISABLE_XET"] = "1"
os.environ["HF_HUB_DISABLE_PROGRESS_BARS"] = "1"
subprocess.run([sys.executable, "-m", "pip", "install", "-q", "--disable-pip-version-check",
                "transformers==5.25.0", "peft==0.22.0"], check=True)

import torch
from PIL import Image, ImageDraw, ImageFont
from transformers import AutoModelForImageTextToText, AutoProcessor
from peft import LoraConfig, get_peft_model

BASE = "PaddlePaddle/PaddleOCR-VL-1.8"
REV = "7ce6ff8e4aac449e61f6086641912161b09216ae"
torch.manual_seed(42)
if not torch.cuda.is_available():
    raise RuntimeError("No GPU allocated")
gpu = torch.cuda.get_device_name(0)
print("GPU", gpu, flush=True)
processor = AutoProcessor.from_pretrained(BASE, revision=REV)
base = AutoModelForImageTextToText.from_pretrained(
    BASE, revision=REV, dtype=torch.float16, attn_implementation="eager").to("cuda")
targets = [name for name, layer in base.named_modules()
           if ".language_model." in name and name.endswith((".q_proj", ".v_proj"))
           and isinstance(layer, torch.nn.Linear)]
if not targets:
    raise RuntimeError("No compatible attention layers")
model = get_peft_model(base, LoraConfig(r=8, lora_alpha=16, target_modules=targets, bias="none"))
model.print_trainable_parameters()
params = [p for p in model.parameters() if p.requires_grad]
for p in params:
    p.data = p.data.float()
optimizer = torch.optim.AdamW(params, lr=0.0001)
font = ImageFont.truetype("DejaVuSans.ttf", 19)


def example(index):
    # IDs, names and dates vary by source. Hold out the last four sheets.
    day = index + 1
    rows = [["ID", "Nom", f"{day:02}/09", f"{day+1:02}/09", "Note"]]
    names = ["Lina", "Amine", "Yasmin", "Karim", "Nora", "Sami", "Ines", "Ali"]
    for i in range(3):
        n = 3 * index + i
        rows.append([f"{n+1:04}", names[n % len(names)], "A" if n % 4 == 0 else "",
                     "A" if n % 5 == 2 else "", f"{8+n%13}"])
    image = Image.new("RGB", (520, 216), "white")
    draw = ImageDraw.Draw(image)
    for r, row in enumerate(rows):
        for c, text in enumerate(row):
            x, y = 10 + c * 100, 12 + r * 48
            draw.rectangle((x, y, x+100, y+48), outline="black")
            draw.text((x+7, y+11), text, font=font, fill="black")
    answer = "".join("".join("<fcel>"+s if s else "<ecel>" for s in row)+"<nl>" for row in rows)
    messages = [{"role":"user","content":[{"type":"image","image":image},
                                           {"type":"text","text":"Table Recognition:"}]}]
    data = processor.apply_chat_template(messages, add_generation_prompt=True, tokenize=True,
                                          return_dict=True, return_tensors="pt")
    suffix = processor.tokenizer.encode(answer, add_special_tokens=False) + [processor.tokenizer.eos_token_id]
    ids = data["input_ids"]
    target = torch.tensor([suffix], dtype=ids.dtype)
    data["labels"] = torch.cat([torch.full_like(ids, -100), target], dim=1)
    data["input_ids"] = torch.cat([ids, target], dim=1)
    data["attention_mask"] = torch.ones_like(data["input_ids"])
    for field in ("token_type_ids", "mm_token_type_ids"):
        if field in data:
            data[field] = torch.cat([data[field], torch.zeros_like(target)], dim=1)
    return {k:v for k,v in data.items() if isinstance(v, torch.Tensor)}


def loss(batch):
    inputs = {k:v.to("cuda", dtype=torch.float16 if v.is_floating_point() else v.dtype)
              for k,v in batch.items()}
    value = model(**inputs, use_cache=False).loss
    if not torch.isfinite(value):
        raise RuntimeError("Invalid training loss")
    return value


@torch.no_grad()
def evaluate(samples):
    model.eval()
    return sum(loss(x).item() for x in samples)/len(samples)


validation = [example(i) for i in range(24,28)]
before = evaluate(validation)
print("Held-out loss before", before, flush=True)
model.train()
for step in range(24):
    optimizer.zero_grad(set_to_none=True)
    value = loss(example(step))
    value.backward()
    torch.nn.utils.clip_grad_norm_(params, 1.0, error_if_nonfinite=True)
    optimizer.step()
    if (step+1) % 6 == 0:
        print("Step", step+1, "loss", value.item(), flush=True)
after = evaluate(validation)
metrics = dict(model=BASE, revision=REV, gpu=gpu, steps=24, synthetic_validation_sheets=4,
               initial_loss=before, final_loss=after, peak_bytes=torch.cuda.max_memory_allocated())
model.save_pretrained("/kaggle/working/mousaaid-pilot", safe_serialization=True)
Path("/kaggle/working/metrics.json").write_text(json.dumps(metrics, indent=2))
print(metrics, flush=True)
