# Mousaaid synthetic LoRA pilot v1

Submitted privately on Kaggle on 2026-12-26. See [script](../../../ml/kaggle/train.py) and [instructions](../../../ml/kaggle/README.md). Requested NVIDIA T4, one device used. Actual allocation, runtime, memory, quality and completion are unverified.

[Official PaddleOCR-VL 1.8 checkpoint, Apache 2.0](https://huggingface.co/PaddlePaddle/PaddleOCR-VL-1.8/tree/7ce6ff8e4aac449e61f6086641912161b09216ae). This experiment uses Transformers 5.25.0 and PEFT 0.22.0 with rank 8, alpha 16, query and value projection adapters and 24 AdamW updates. The source revision pins the model files. No adapter hash is available until training succeeds.

Synthetic fixture v1 uses 520 × 216 clean Latin tables with leading zeros and empty absences. Indices 0–23 train and 24–27 evaluate. Record before/after token loss, peak memory and any failure. No deployment decision until evaluation on unseen real layouts and phone hardware.
