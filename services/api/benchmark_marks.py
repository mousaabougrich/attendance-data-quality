"""Generate fictional marks sheets and verify photo-to-XLSX against ground truth."""

import argparse
import json
import os
import subprocess
import sys
from pathlib import Path
from tempfile import TemporaryDirectory

import cv2
import numpy as np
from openpyxl import load_workbook
from PIL import Image, ImageDraw, ImageFont

SAMPLES = [
    ("clean", "eng", ("Student name", "Mark"),
     [("Lina Amrani", "14.50"), ("Samir Bennis", "0"), ("Nora Idrissi", "")]),
    ("perspective", "fra", ("Note", "Nom complet"),
     [("17,25", "Ines Alami"), ("", "Yanis Fassi"), ("20", "Meriem Tazi")]),
]


def make_image(path, header, rows, skewed, font_path):
    image = Image.new("L", (960, 515), 255)
    draw = ImageDraw.Draw(image)
    font = ImageFont.truetype(str(font_path), 42)
    edges = (80, 255, 880) if skewed else (80, 684, 880)
    for y in range(75, 436, 90):
        draw.line((edges[0], y, edges[-1], y), fill=10, width=4)
    for x in edges:
        draw.line((x, 75, x, 435), fill=10, width=4)
    for i, row in enumerate([header, *rows]):
        for j, value in enumerate(row):
            draw.text((edges[j]+19, 120+i*90), value, fill=8, font=font, anchor="lm")
    if skewed:
        corners = np.float32([[0, 0], [959, 0], [959, 514], [0, 514]])
        skew = np.float32([[46, 50], [960, 16], [1010, 512], [10, 562]])
        matrix = cv2.getPerspectiveTransform(corners, skew)
        photo = cv2.warpPerspective(np.asarray(image), matrix, (1024, 580), borderValue=224)
        shadow = np.linspace(1, 0.78, photo.shape[1], dtype=np.float32)
        image = Image.fromarray((photo * shadow).astype(np.uint8))
    image.save(path, quality=90)


def verify(path, rows, name_index):
    expected = [(row[name_index], float(row[1-name_index].replace(",", ".")) if row[1-name_index] else None)
                for row in rows]
    with path.open("rb") as source:
        book = load_workbook(source, read_only=True)
        try:
            actual = list(book["Marks"].values)[1:]
        finally:
            book.close()
    observed = [(row[0], row[1]) for row in actual]
    if observed != expected:
        raise AssertionError(f"Expected {expected!r}; read {observed!r}; review {actual!r}")
    assert all(row[4] == index for index, row in enumerate(actual, start=2))
    assert all(row[2] == "Blank mark" if row[1] is None else not row[2] for row in actual)
    return len(observed) * 2


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output_dir", type=Path)
    parser.add_argument("--font", type=Path, default=Path(os.environ.get("WINDIR", "C:/Windows"))/"Fonts"/"arial.ttf")
    args = parser.parse_args()
    args.output_dir.mkdir(parents=True, exist_ok=False)
    converter = Path(__file__).with_name("scan_marks.py")
    failures = []
    for label, language, headers, rows in SAMPLES:
        image = args.output_dir / f"{label}.jpg"
        output = args.output_dir / f"{label}.xlsx"
        make_image(image, headers, rows, label == "perspective", args.font)
        run = subprocess.run([sys.executable, str(converter), str(image), str(output), "--language", language],
                             capture_output=True, encoding="utf-8")
        if run.returncode:
            failures.append(label)
            print(json.dumps({"case": label, "error": run.stderr.strip()}))
            continue
        try:
            count = verify(output, rows, 1 if label == "perspective" else 0)
            print(json.dumps({"case": label, "exact_cells": count, **json.loads(run.stdout)}))
        except AssertionError as error:
            failures.append(label)
            print(json.dumps({"case": label, "error": str(error), **json.loads(run.stdout)}))

    with TemporaryDirectory() as temporary:
        invalid = Path(temporary) / "no-grid.jpg"
        output = Path(temporary) / "invalid.xlsx"
        Image.new("L", (800, 500), 255).save(invalid)
        run = subprocess.run([sys.executable, str(converter), str(invalid), str(output)],
                             capture_output=True, encoding="utf-8")
        assert run.returncode == 1 and "ruled table" in run.stderr and not output.exists(), run.stderr
        print("Negative check passed: a blank image did not produce a workbook.")
    if failures:
        sys.exit("Failed cases: " + ", ".join(failures))


if __name__ == "__main__":
    main()
