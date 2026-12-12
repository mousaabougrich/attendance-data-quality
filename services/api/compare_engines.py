"""Run fixed, reproducible engine configurations and save raw results and timings."""
import argparse
import json
import os
from pathlib import Path
from time import perf_counter


def create_pipeline(engine, language="en"):
    from runtime_policy import require_gpu
    device = require_gpu(minimum_ram_gb=6 if engine == "vl" else 2)
    if engine == "vl":
        from paddleocr import PaddleOCRVL
        return PaddleOCRVL(pipeline_version="v1.5", device=device, enable_mkldnn=False,
                           vl_rec_backend="native", use_doc_orientation_classify=False,
                           use_doc_unwarping=False, use_layout_detection=False)
    from paddleocr import PPStructureV3
    recognition = {"text_recognition_model_name": "arabic_PP-OCRv5_mobile_rec"} if language == "ar" else {}
    return PPStructureV3(device=device, enable_mkldnn=False, cpu_threads=2,
                         use_region_detection=engine == "full",
                         use_doc_orientation_classify=False, use_doc_unwarping=False,
                         use_textline_orientation=False, use_formula_recognition=False,
                         use_seal_recognition=False, use_chart_recognition=False, **recognition)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("engine", choices=("vl", "fast", "full", "reuse"))
    parser.add_argument("--language", choices=("en", "ar"), default="en")
    parser.add_argument("image", type=Path)
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    root = Path(__file__).parent.resolve()
    os.environ["PADDLE_PDX_CACHE_HOME"] = str(root / "models/paddlex")
    os.environ["HF_HOME"] = str(root / "models/huggingface")
    os.environ["PADDLE_PDX_DISABLE_MODEL_SOURCE_CHECK"] = "True"
    args.output.mkdir(parents=True, exist_ok=False)
    start = perf_counter()
    pipeline = create_pipeline(args.engine, args.language)
    print(f"Loaded in {perf_counter()-start:.2f}s", flush=True)
    inputs = sorted(args.image.glob("*.jpg")) if args.image.is_dir() else [args.image]
    timings = []
    for image in inputs:
        start = perf_counter()
        options = {"prompt_label": "table", "max_new_tokens": 384, "max_pixels": 262144} if args.engine == "vl" else {}
        if args.engine == "reuse":
            options = {"use_table_orientation_classify": False, "use_ocr_results_with_table_cells": False}
        for result in pipeline.predict(input=str(image), **options):
            result.save_to_json(save_path=str(args.output))
        elapsed = round(perf_counter()-start, 3)
        timings.append({"image": image.name, "seconds": elapsed})
        print(json.dumps(timings[-1]), flush=True)
        (args.output / "timings.json").write_text(json.dumps(timings, indent=2), encoding="utf-8")


if __name__ == "__main__":
    main()
