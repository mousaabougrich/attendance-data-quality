"""Run a real synthetic image through the authenticated HTTP application."""
import os
from pathlib import Path
from fastapi.testclient import TestClient
from server import app

root = Path(__file__).parent
os.environ["PADDLE_PDX_CACHE_HOME"] = str(root / "models" / "paddlex")
os.environ["HF_HOME"] = str(root / "models" / "huggingface")
os.environ["PADDLE_PDX_DISABLE_MODEL_SOURCE_CHECK"] = "True"
os.environ["MOUSAAID_LOCAL_PREVIEW"] = "1"
with TestClient(app) as client:
    response = client.post("/extract", content=(root / "artifacts/comparison-fixtures/clean.jpg").read_bytes())
    assert response.status_code == 200, response.text
    rows = response.json()["rows"]
    assert [row["name"] for row in rows] == ["Lina Amrani", "Samir Bennis", "Nora Idrissi"], rows
    assert [row["mark"] for row in rows] == [14.5, 0, None], rows
    assert all(row["issues"] for row in rows)
    print("Real HTTP extraction verified: 3 names, decimal mark, zero and unresolved blank.")
