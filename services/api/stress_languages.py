"""Apply fixed degradations to the three language probes, retaining provenance."""
import json
from pathlib import Path
import argparse
import cv2
import numpy as np

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("source", type=Path)
parser.add_argument("output", type=Path)
args = parser.parse_args()
args.output.mkdir(parents=True, exist_ok=False)
cv2.setNumThreads(2)
manifest = []
for case in json.loads((args.source / "manifest.json").read_text(encoding="utf-8")):
    gray = cv2.imread(str(args.source / case["image"]), cv2.IMREAD_GRAYSCALE)
    scratch = gray.copy()
    cv2.line(scratch, (800, 170), (900, 300), 40, 3)
    broken = gray.copy()
    broken[247:254, 150:850] = 255
    shadow = (gray * np.linspace(1, 0.45, gray.shape[1], dtype=np.float32)).astype(np.uint8)
    for name, image in [("blur", cv2.GaussianBlur(gray, (15, 15), 3)),
                        ("small", cv2.resize(gray, None, fx=0.28, fy=0.28)),
                        ("scratch", scratch), ("broken", broken), ("shadow", shadow)]:
        filename = Path(case["image"]).stem + "-" + name + ".jpg"
        assert cv2.imwrite(str(args.output / filename), image)
        manifest.append({**case, "image": filename, "source_image": case["image"], "degradation": name})
(args.output / "manifest.json").write_text(json.dumps(manifest, ensure_ascii=False, indent=2), encoding="utf-8")
print(f"Created {len(manifest)} degraded probes.")
