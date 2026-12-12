"""Download the official lower-overhead VL model and verified CUDA llama.cpp build."""
import hashlib
import json
from pathlib import Path
from urllib.request import urlopen
from zipfile import ZipFile

ROOT = Path(__file__).parent.resolve()
REVISION = "cc977c16989848c264d813ec1705cb181b7a21ee"
REPO = "PaddlePaddle/PaddleOCR-VL-1.5-GGUF"
TAG = "b13146"
ASSETS = {
    "llama-b13146-bin-win-cuda-12.4-x64.zip": "e37933603b409a1e0d92e13ae335a8e06986300c72e930d7571174141dff4ca0",
    "cudart-llama-bin-win-cuda-12.4-x64.zip": "8c79a9b226de4b3cacfd1f83d24f962d0773be79f1e7b75c6af4ded7e32ae1d6",
}


def digest(path):
    with path.open("rb") as file:
        return hashlib.file_digest(file, "sha256").hexdigest()


def download(url, path, expected):
    if path.exists() and digest(path) == expected:
        return
    temporary = path.with_suffix(path.suffix + ".partial")
    hasher = hashlib.sha256()
    with urlopen(url, timeout=60) as response, temporary.open("wb") as output:
        while chunk := response.read(1024 * 1024):
            output.write(chunk)
            hasher.update(chunk)
    if hasher.hexdigest() != expected:
        raise ValueError(f"Checksum mismatch for {path.name}")
    temporary.replace(path)
    print(f"Verified {path.name}", flush=True)


def main():
    models = ROOT / "models" / "vl-gguf"
    binaries = ROOT / ".tools" / TAG
    models.mkdir(parents=True, exist_ok=True)
    binaries.mkdir(parents=True, exist_ok=True)
    with urlopen(f"https://huggingface.co/api/models/{REPO}/revision/{REVISION}?blobs=true", timeout=30) as response:
        info = json.load(response)
    manifest = {"repository": REPO, "revision": REVISION, "llama_tag": TAG, "files": {}}
    for item in info["siblings"]:
        name = item["rfilename"]
        if not name.endswith(".gguf"):
            continue
        sha = item["lfs"]["sha256"]
        download(f"https://huggingface.co/{REPO}/resolve/{REVISION}/{name}", models / name, sha)
        manifest["files"][name] = sha
    for name, sha in ASSETS.items():
        archive = binaries / name
        download(f"https://github.com/ggml-org/llama.cpp/releases/download/{TAG}/{name}", archive, sha)
        with ZipFile(archive) as source:
            for member in source.infolist():
                target = (binaries / member.filename).resolve()
                if not target.is_relative_to(binaries.resolve()):
                    raise ValueError("Unexpected archive path.")
            source.extractall(binaries)
    (models / "provenance.json").write_text(json.dumps(manifest, indent=2), encoding="utf-8")
    print("Official GGUF files and CUDA binaries ready.", flush=True)


if __name__ == "__main__":
    main()
