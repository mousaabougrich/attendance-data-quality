"""Send fictional multilingual sheets to an already-running preview worker."""
import json
import os
from pathlib import Path
from time import perf_counter
from urllib.request import Request, urlopen

import arabic_reshaper
from bidi.algorithm import get_display
from PIL import Image, ImageDraw, ImageFont


def fixture(language):
    header = {"en": ["ID", "Student name", "Mark"],
              "fr": ["Code", "Nom complet", "Note"],
              "ar": ["رمز مسار", "الاسم الكامل", "النقطة"]}[language]
    names = (["لينا العمراني", "سمير بنيس", "نورا الإدريسي"] if language == "ar"
             else ["Lina Amrani", "Samir Bennis", "Nora Idrissi"])
    marks = ["14,5" if language == "fr" else "14.5", "0", ""]
    rows = [header] + [[f"{i+1:03}", name, marks[i]] for i, name in enumerate(names)]
    if language == "ar":
        rows = [row[::-1] for row in rows]
    image = Image.new("RGB", (1000, 500), "white")
    draw = ImageDraw.Draw(image)
    font = ImageFont.truetype(str(Path(os.environ["WINDIR"]) / "Fonts/arial.ttf"), 36)
    xs = [40, 250, 750, 960]
    for x in xs:
        draw.line((x, 50, x, 450), fill="black", width=3)
    for y in range(50, 451, 100):
        draw.line((40, y, 960, y), fill="black", width=3)
    for r, row in enumerate(rows):
        for c, cell in enumerate(row):
            text = get_display(arabic_reshaper.reshape(cell)) if language == "ar" else cell
            draw.text(((xs[c]+xs[c+1])//2, 100+100*r), text, anchor="mm", font=font, fill="black")
    return image, rows


def main():
    folder = Path(__file__).parent / "artifacts" / "multilingual-preview"
    folder.mkdir(parents=True, exist_ok=True)
    failed = False
    for language in ("en", "fr", "ar"):
        image, expected = fixture(language)
        path = folder / f"{language}.jpg"
        image.save(path, quality=95)
        request = Request("http://127.0.0.1:8082/extract", data=path.read_bytes(), headers={
            "Content-Type": "image/jpeg", "X-OCR-Language": language})
        started = perf_counter()
        with urlopen(request, timeout=110) as response:
            result = json.load(response)
        elapsed = perf_counter() - started
        actual = result["table"]
        (folder / f"{language}.json").write_text(json.dumps(result, ensure_ascii=False), encoding="utf8")
        correct = sum(r < len(actual) and c < len(actual[r]) and actual[r][c] == cell
                      for r, row in enumerate(expected) for c, cell in enumerate(row))
        print(f"{language}: {correct}/12 exact cells, {elapsed:.2f}s, {result['engine']}", flush=True)
        if actual != expected or result["requires_review"] is not True:
            failed = True
            print("Review fixture mismatch in", path.with_suffix(".json"))
    return int(failed)


if __name__ == "__main__":
    raise SystemExit(main())
