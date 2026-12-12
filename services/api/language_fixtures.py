"""Create Arabic printed and composite handwritten-digit grade-sheet probes."""
import argparse
import gzip
import hashlib
import json
import os
from pathlib import Path
import struct
from urllib.request import urlopen

import arabic_reshaper
from bidi.algorithm import get_display
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageOps

SOURCE = "https://storage.googleapis.com/cvdf-datasets/mnist/"
NAMES_AR = ["لينا العمراني", "سمير بنيس", "نورا الإدريسي"]
NAMES_EN = ["Lina Amrani", "Samir Bennis", "Nora Idrissi"]


def download(directory, name):
    path = directory / name
    if not path.exists():
        with urlopen(SOURCE + name, timeout=60) as response:
            data = response.read(5_000_000)
        with path.open("xb") as output:
            output.write(data)
    return gzip.decompress(path.read_bytes())


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output", type=Path)
    parser.add_argument("--variants", type=int, default=1)
    parser.add_argument("--source", type=Path, help="Existing cached MNIST files")
    args = parser.parse_args()
    if not 1 <= args.variants <= 20:
        parser.error("Choose 1 to 20 variants.")
    args.output.mkdir(parents=True, exist_ok=False)
    source = args.source or args.output
    images = download(source, "t10k-images-idx3-ubyte.gz")
    labels = download(source, "t10k-labels-idx1-ubyte.gz")
    assert struct.unpack(">4I", images[:16]) == (2051, 10000, 28, 28)
    assert struct.unpack(">2I", labels[:8]) == (2049, 10000)
    pixels = np.frombuffer(images[16:], dtype=np.uint8).reshape(-1, 28, 28)
    values = np.frombuffer(labels[8:], dtype=np.uint8)
    digits = {str(i): int(np.flatnonzero(values == i)[0]) for i in range(10)}
    font = ImageFont.truetype(str(Path(os.environ["WINDIR"])/"Fonts"/"arial.ttf"), 38)
    manifest = []
    cases = [
        ("arabic-print", True, False),
        ("arabic-handwritten-digits", True, True),
        ("latin-handwritten-digits", False, True),
    ]
    for variant, (case, arabic, handwritten) in [(i, case) for i in range(args.variants) for case in cases]:
        digits = {str(i): int(np.flatnonzero(values == i)[variant]) for i in range(10)}
        numeric_marks = [14.5, 0, 20] if variant == 0 else [((variant*17 + i*23) % 81)/4 for i in range(3)]
        grade_text = [f"{value:g}" for value in numeric_marks]
        image = Image.new("RGB", (1000, 510), "white")
        draw = ImageDraw.Draw(image)
        for x in (60, 740, 940):
            draw.line((x, 70, x, 430), fill="black", width=3)
        for y in (70, 160, 250, 340, 430):
            draw.line((60, y, 940, y), fill="black", width=3)
        names = NAMES_AR if arabic else NAMES_EN
        headers = ["الاسم الكامل", "النقطة"] if arabic else ["Student name", "Mark"]
        for row, (name, mark) in enumerate(zip([headers[0], *names], [headers[1], *grade_text])):
            y = 115 + row*90
            display = get_display(arabic_reshaper.reshape(name)) if arabic else name
            draw.text((710 if arabic else 80, y), display, font=font, fill="black", anchor="rm" if arabic else "lm")
            if row == 0 or not handwritten:
                display = get_display(arabic_reshaper.reshape(mark)) if row == 0 and arabic else mark
                draw.text((760, y), display, font=font, fill="black", anchor="lm")
            else:
                x = 760
                for char in mark:
                    if char == ".":
                        draw.ellipse((x, y+13, x+4, y+17), fill="black")
                        x += 10
                    else:
                        glyph = ImageOps.invert(Image.fromarray(pixels[digits[char]])).resize((32, 48))
                        image.paste(glyph.convert("RGB"), (x, y-24))
                        x += 34
        filename = (f"v{variant}-" if args.variants > 1 else "") + case + ".jpg"
        image.save(args.output / filename, quality=93)
        manifest.append({"image": filename, "source_group": case, "script": "ar" if arabic else "en",
                         "kind": "composed MNIST digit crops" if handwritten else "synthetic print",
                         "names": names, "marks": numeric_marks, "digit_source_indices": digits,
                         "sha256": hashlib.sha256((args.output / filename).read_bytes()).hexdigest()})
    (args.output / "manifest.json").write_text(json.dumps(manifest, ensure_ascii=False, indent=2), encoding="utf-8")
    (args.output / "provenance.json").write_text(json.dumps({
        "source": SOURCE, "digit_source_indices": digits,
        "limitation": "Composed isolated real digits; not a natural handwritten teacher sheet.",
        "files": {path.name: hashlib.sha256(path.read_bytes()).hexdigest()
                  for path in source.glob("*.gz")},
    }, indent=2), encoding="utf-8")
    print(f"Created {len(manifest)} probes with manifest and source indices.")


if __name__ == "__main__":
    main()
