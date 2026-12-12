"""Save PP-StructureV3 output for an offline engine comparison."""
import argparse
import os
from pathlib import Path
from time import perf_counter

os.environ.setdefault("PADDLE_PDX_DISABLE_MODEL_SOURCE_CHECK", "True")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("image", type=Path)
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    args.output.mkdir(parents=True, exist_ok=False)
    from paddleocr import PPStructureV3
    from runtime_policy import require_gpu
    device = require_gpu()
    started = perf_counter()
    pipeline = PPStructureV3(
        device=device,
        enable_mkldnn=False,
        use_doc_orientation_classify=False,
        use_doc_unwarping=False,
        use_textline_orientation=False,
        use_formula_recognition=False,
        use_seal_recognition=False,
        use_chart_recognition=False,
    )
    loaded = perf_counter()
    inputs = sorted(path for path in args.image.iterdir() if path.suffix.lower() in {".jpg", ".jpeg", ".png"}) if args.image.is_dir() else [args.image]
    for image in inputs:
        image_started = perf_counter()
        for result in pipeline.predict(input=str(image)):
            result.save_to_json(save_path=str(args.output))
            result.save_to_markdown(save_path=str(args.output))
        print(f"{image.name}: {perf_counter()-image_started:.2f}s", flush=True)
    print(f"Load {loaded-started:.2f}s; inference {perf_counter()-loaded:.2f}s")


if __name__ == "__main__":
    main()
