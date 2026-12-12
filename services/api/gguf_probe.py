"""Run the official VL GGUF in a local CUDA server, with cleanup on completion."""
import argparse
import base64
import json
from io import BytesIO
from pathlib import Path
import re
import socket
import subprocess
import time
from urllib.request import Request, urlopen
from urllib.error import URLError
from PIL import Image, ImageOps
from runtime_policy import acquire_inference_slot


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("images", type=Path)
    parser.add_argument("output", type=Path)
    parser.add_argument("--max-edge", type=int, default=1000)
    parser.add_argument("--models", type=Path, default=Path(__file__).parent / "models/vl-gguf")
    parser.add_argument('--max-tokens', type=int, default=512, choices=range(1, 3001), metavar='1..3000')
    args = parser.parse_args()
    if not 256 <= args.max_edge <= 1000:
        parser.error("Choose an image edge limit between 256 and 1000.")
    args.output.mkdir(parents=True, exist_ok=False)
    acquire_inference_slot()
    root = Path(__file__).parent.resolve()
    binary = next((root / ".tools/b13146").rglob("llama-server.exe"))
    models = args.models.resolve()
    projectors = sorted(models.glob('*mmproj.gguf'))
    weights = sorted(path for path in models.glob('*.gguf') if 'mmproj' not in path.name)
    if len(weights) != 1 or len(projectors) != 1:
        raise ValueError('Expected one GGUF model and one vision projector.')
    with socket.socket() as listener:
        listener.bind(("127.0.0.1", 0))
        port = listener.getsockname()[1]
    address = f"http://127.0.0.1:{port}"
    log_path = args.output / "server.log"
    with log_path.open("wb") as log:
        process = subprocess.Popen([
            str(binary), "-m", str(weights[0]),
            "--mmproj", str(projectors[0]),
            "--host", "127.0.0.1", "--port", str(port),
            "--n-gpu-layers", "all", "--fit", "off", "--device", "CUDA0", "--verbosity", "5", "--ctx-size", "4096",
            "--batch-size", "256", "--ubatch-size", "128",
            "--threads", "2", "--parallel", "1", "--temp", "0", "--alias", "paddle-vl",
        ], stdout=log, stderr=log, cwd=binary.parent)
        try:
            deadline = time.monotonic() + 90
            while True:
                if process.poll() is not None:
                    raise RuntimeError("The CUDA server could not load. Inspect server.log.")
                try:
                    with urlopen(address + "/health", timeout=2) as response:
                        if response.status == 200:
                            break
                except (URLError, TimeoutError):
                    pass
                if time.monotonic() > deadline:
                    raise TimeoutError("The CUDA server did not become ready within 90 seconds.")
                time.sleep(0.5)
            text = log_path.read_text(encoding="utf-8", errors="replace")
            offload = re.search(r"offloaded (\d+)/(\d+) layers to GPU", text)
            if not offload or offload[1] != offload[2]:
                raise RuntimeError("Full GPU layer offload was not confirmed. CPU fallback is disabled.")
            timings = []
            for image in sorted(args.images.glob("*.jpg")):
                with Image.open(image) as original:
                    resized = ImageOps.exif_transpose(original).convert("RGB")
                    resized.thumbnail((args.max_edge, args.max_edge))
                    buffer = BytesIO()
                    resized.save(buffer, format="JPEG", quality=93)
                encoded = base64.b64encode(buffer.getvalue()).decode("ascii")
                payload = {
                    "model": "paddle-vl", "temperature": 0, "max_tokens": args.max_tokens,
                    "messages": [{"role": "user", "content": [
                        {"type": "image_url", "image_url": {"url": "data:image/jpeg;base64," + encoded}},
                        {"type": "text", "text": "Table Recognition:"},
                    ]}],
                }
                started = time.perf_counter()
                request = Request(address + "/v1/chat/completions", data=json.dumps(payload).encode(),
                                  headers={"Content-Type": "application/json"})
                with urlopen(request, timeout=60) as response:
                    result = json.load(response)
                choice = result["choices"][0]
                content = choice["message"]["content"]
                record = {"parsing_res_list": [{"block_label": "table", "block_content": content}],
                          "finish_reason": choice["finish_reason"]}
                if choice["finish_reason"] == "length":
                    record = {"error": "Generation reached the token limit; table requires review."}
                (args.output / (image.stem + "_res.json")).write_text(json.dumps(record, ensure_ascii=False), encoding="utf-8")
                timings.append({"image": image.name, "seconds": round(time.perf_counter()-started, 3)})
                print(json.dumps(timings[-1]), flush=True)
                (args.output / "timings.json").write_text(json.dumps(timings, indent=2), encoding="utf-8")
        finally:
            process.terminate()
            try:
                process.wait(timeout=5)
            except subprocess.TimeoutExpired:
                process.kill()
                process.wait()


if __name__ == "__main__":
    main()

