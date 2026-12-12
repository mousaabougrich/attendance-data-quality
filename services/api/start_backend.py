"""Start the local development preview."""
import argparse
import os
from pathlib import Path
import socket
import uvicorn

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("--lan", action="store_true", help="Allow a phone on the local network to connect")
args = parser.parse_args()
root = Path(__file__).parent.resolve()
os.environ["PADDLE_PDX_CACHE_HOME"] = str(root / "models" / "paddlex")
os.environ["HF_HOME"] = str(root / "models" / "huggingface")
os.environ["PADDLE_PDX_DISABLE_MODEL_SOURCE_CHECK"] = "True"
os.environ["MOUSAAID_LOCAL_PREVIEW"] = "1"
host = socket.gethostbyname(socket.gethostname()) if args.lan else "127.0.0.1"
print(f"Experimental preview URL: http://{host}:8082", flush=True)
print("Use fictional sheets for this local HTTP preview. Real student data requires HTTPS.", flush=True)
from server import app, get_engine
print("Loading PaddleOCR-VL 1.8 on CUDA...", flush=True)
get_engine()
uvicorn.run(app, host="0.0.0.0" if args.lan else "127.0.0.1", port=8082, access_log=False)
