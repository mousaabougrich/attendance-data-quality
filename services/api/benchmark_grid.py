import argparse
import json
import os
from pathlib import Path
from time import perf_counter


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("images", type=Path)
    parser.add_argument("output", type=Path)
    parser.add_argument("--language", choices=("ar", "latin"), default="latin")
    args = parser.parse_args()
    root = Path(__file__).parent.resolve()
    os.environ["PADDLE_PDX_CACHE_HOME"] = str(root / "models/paddlex")
    os.environ["PADDLE_PDX_DISABLE_MODEL_SOURCE_CHECK"] = "True"
    from grid_paddle import GridRecognizer
    args.output.mkdir(parents=True, exist_ok=False)
    model = GridRecognizer(args.language)
    for path in sorted(args.images.glob("*.jpg")):
        started = perf_counter()
        try:
            result = {"rows": model.extract(path)}
        except ValueError as error:
            result = {"error": str(error)}
        result.update(image=path.name, seconds=round(perf_counter()-started, 3))
        (args.output / (path.stem + ".json")).write_text(json.dumps(result, ensure_ascii=False, indent=2), encoding="utf-8")
        print(json.dumps(result, ensure_ascii=True), flush=True)


if __name__ == "__main__":
    main()
