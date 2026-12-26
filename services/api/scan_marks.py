"""Read one printed, ruled name-and-mark table into a reviewable Excel file."""

import argparse
import base64
import json
import re
import subprocess
import unicodedata
from io import BytesIO
from pathlib import Path
from time import perf_counter

import cv2
import numpy as np
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill
from PIL import Image, ImageOps
from reconcile import reconcile

NAME_HEADERS = {"name", "full name", "student name", "nom", "nom complet", "الاسم", "الاسم الكامل"}
MARK_HEADERS = {"mark", "marks", "grade", "score", "note", "notes", "النقطة", "النقط", "الدرجة"}
ID_HEADERS = {"id", "student id", "massar id", "code massar", "رمز مسار"}
REVIEW_THRESHOLD = 75
MAX_PIXELS = 24_000_000
MAX_CELLS = 600


def read_image(path):
    if path.stat().st_size > 20_000_000:
        raise ValueError("The image exceeds the 20 MB limit.")
    with Image.open(path) as image:
        if image.format not in {"JPEG", "PNG"} or image.width * image.height > MAX_PIXELS:
            raise ValueError("Use a JPEG or PNG within the 24 megapixel limit.")
        gray = np.array(ImageOps.exif_transpose(image).convert("L"))
    scale = min(1, 2400 / max(gray.shape))
    return cv2.resize(gray, None, fx=scale, fy=scale, interpolation=cv2.INTER_AREA) if scale < 1 else gray


def ink_mask(gray):
    return cv2.adaptiveThreshold(gray, 255, cv2.ADAPTIVE_THRESH_GAUSSIAN_C,
                                 cv2.THRESH_BINARY_INV, 31, 13)


def straighten(gray):
    contours, _ = cv2.findContours(ink_mask(gray), cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    for contour in sorted(contours, key=cv2.contourArea, reverse=True)[:8]:
        if cv2.contourArea(contour) < gray.size * 0.15:
            break
        polygon = cv2.approxPolyDP(contour, 0.018 * cv2.arcLength(contour, True), True)
        if len(polygon) != 4 or not cv2.isContourConvex(polygon):
            continue
        points = sorted(polygon.reshape(4, 2), key=lambda point: point[1])
        tl, tr = sorted(points[:2], key=lambda point: point[0])
        bl, br = sorted(points[2:], key=lambda point: point[0])
        width = round(max(np.linalg.norm(tr-tl), np.linalg.norm(br-bl)))
        height = round(max(np.linalg.norm(bl-tl), np.linalg.norm(br-tr)))
        if min(width, height) < 100:
            continue
        transform = cv2.getPerspectiveTransform(
            np.float32([tl, tr, br, bl]),
            np.float32([[0, 0], [width-1, 0], [width-1, height-1], [0, height-1]]),
        )
        return cv2.warpPerspective(gray, transform, (width, height), borderValue=255)
    raise ValueError("Could not find a complete ruled table. Include all four corners.")


def line_centers(mask, axis):
    length = mask.shape[axis]
    kernel = (max(12, length // 8), 1) if axis == 1 else (1, max(12, length // 8))
    rules = cv2.morphologyEx(mask, cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_RECT, kernel))
    # Long surviving horizontal segments still identify a damaged row boundary.
    coverage = 0.2 if axis == 1 else 0.65
    indices = np.flatnonzero(np.count_nonzero(rules, axis=axis) >= length * coverage)
    runs = np.split(indices, np.flatnonzero(np.diff(indices) > 1) + 1)
    centers = [int(round(run.mean())) for run in runs if run.size]
    return centers if all(b-a >= 15 for a, b in zip(centers, centers[1:])) else []


def cell_images(gray):
    mask = ink_mask(gray)
    rows, columns = line_centers(mask, 1), line_centers(mask, 0)
    if len(rows) < 3 or len(columns) < 3 or (len(rows)-1)*(len(columns)-1) > MAX_CELLS:
        raise ValueError("Expected one printed grid with a header and at least two columns.")
    cells = []
    for top, bottom in zip(rows, rows[1:]):
        for left, right in zip(columns, columns[1:]):
            pad = max(3, min(10, (bottom-top)//9, (right-left)//9))
            crop = mask[top+pad:bottom-pad, left+pad:right-pad]
            if not np.any(crop):
                cells.append(None)
                continue
            x, y, width, height = cv2.boundingRect(crop)
            text = 255 - crop[y:y+height, x:x+width]
            if height < 40:
                text = cv2.resize(text, None, fx=40/height, fy=40/height, interpolation=cv2.INTER_CUBIC)
            bordered = cv2.copyMakeBorder(text, 18, 18, 18, 18, cv2.BORDER_CONSTANT, value=255)
            ok, png = cv2.imencode(".png", bordered)
            if not ok:
                raise ValueError("Could not encode a table cell.")
            cells.append(base64.b64encode(png).decode("ascii"))
    return len(columns)-1, cells


def normalize_header(text):
    text = text.rstrip()
    if text.endswith(")"):
        text = text.partition("(")[0]
    elif text.endswith("20"):
        prefix, slash, denominator = text.rpartition("/")
        if slash and denominator.strip() == "20":
            text = prefix
    return " ".join(text.casefold().strip(" :").split())


def parse_mark(raw):
    raw = raw.strip().replace(",", ".").replace("٫", ".")
    value = "".join(str(unicodedata.decimal(ch)) if ch.isdecimal() else ch for ch in raw)
    if not re.fullmatch(r"[0-9]{1,2}(?:\.[0-9]{1,2})?", value):
        return None
    number = float(value)
    return number if 0 <= number <= 20 else None


def read_rows(cells, width):
    headers = [normalize_header(cell["text"]) for cell in cells[:width]]
    name_cols = [index for index, value in enumerate(headers) if value in NAME_HEADERS]
    mark_cols = [index for index, value in enumerate(headers) if value in MARK_HEADERS]
    id_cols = [index for index, value in enumerate(headers) if value in ID_HEADERS]
    if len(id_cols) > 1:
        raise ValueError("Multiple student ID columns require manual selection.")
    if len(name_cols) != 1 or len(mark_cols) != 1:
        raise ValueError("Expected exactly one name column and one mark column. Check the headings.")
    results = []
    for offset in range(width, len(cells), width):
        name, mark = (cells[offset + col] for col in (name_cols[0], mark_cols[0]))
        if name["confidence"] is None and mark["confidence"] is None:
            continue
        issues = []
        number = parse_mark(mark["text"])
        if not name["text"] or name["confidence"] < REVIEW_THRESHOLD:
            issues.append("Check name")
        if number is None:
            issues.append("Check mark" if mark["confidence"] is not None else "Blank mark")
        elif mark["confidence"] < REVIEW_THRESHOLD:
            issues.append("Low-confidence mark")
            number = None
        results.append({
            "source_row": offset // width + 1, "name": name["text"], "mark": number,
            "raw_mark": mark["text"], "issues": issues,
            "name_confidence": name["confidence"], "mark_confidence": mark["confidence"],
        })
        if id_cols:
            identity = cells[offset + id_cols[0]]
            if identity["confidence"] is not None and identity["confidence"] >= REVIEW_THRESHOLD:
                results[-1]["student_id"] = identity["text"].strip()
            else:
                results[-1]["issues"].append("Check student ID")
    if not results:
        raise ValueError("No student rows were recognized.")
    return results


def write_workbook(path, rows):
    book = Workbook()
    sheet = book.active
    sheet.title = "Marks"
    sheet.append(["Student name", "Mark /20", "Review", "Read from image", "Source row"])
    for item in rows:
        sheet.append([item["name"] or None, item["mark"], ", ".join(item["issues"]),
                      item["raw_mark"], item["source_row"]])
        for column in (1, 3, 4):
            cell = sheet.cell(sheet.max_row, column)
            if cell.value is not None:
                cell.data_type = "s"
        sheet.cell(sheet.max_row, 2).number_format = "0.00"
    for cell in sheet[1]:
        cell.fill = PatternFill("solid", fgColor="F5E7DC")
        cell.font = Font(bold=True, color="2B211B")
    for column, width in zip("ABCDE", (36, 14, 28, 21, 14)):
        sheet.column_dimensions[column].width = width
    sheet.freeze_panes = "B2"
    sheet.auto_filter.ref = sheet.dimensions
    buffer = BytesIO()
    book.save(buffer)
    with path.open("xb") as output:
        output.write(buffer.getbuffer())


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("image", type=Path)
    parser.add_argument("output", type=Path, help="A new .xlsx file")
    parser.add_argument("--language", choices=("eng", "fra", "ara"), default="fra")
    parser.add_argument("--roster", type=Path, help="JSON roster containing string id and name fields")
    parser.add_argument("--assessment", default="", help="Required with --roster")
    args = parser.parse_args()
    if args.output.suffix.lower() != ".xlsx" or args.output.exists():
        parser.error("Choose a new .xlsx output path.")
    if args.roster and (not args.assessment.strip() or args.output.with_suffix(".review.json").exists()):
        parser.error("Supply an assessment and a new review output path with --roster.")
    started = perf_counter()
    try:
        width, images = cell_images(straighten(read_image(args.image)))
        processed = perf_counter()
        ocr = subprocess.run(
            ["node", str(Path(__file__).with_name("recognize.mjs"))],
            input=json.dumps({"language": args.language, "cells": images}),
            encoding="utf-8", capture_output=True, check=True, timeout=120,
        )
        rows = read_rows(json.loads(ocr.stdout), width)
        if args.roster:
            roster = json.loads(args.roster.read_text(encoding="utf-8"))
            report = reconcile(roster, rows, args.assessment)
            # Keep the original OCR export as evidence. The reconciled report owns assignments.
            report_path = args.output.with_suffix(".review.json")
            with report_path.open("x", encoding="utf-8") as output:
                json.dump(report, output, ensure_ascii=False, indent=2)
        write_workbook(args.output, rows)
    except subprocess.CalledProcessError as error:
        parser.exit(1, f"OCR failed: {error.stderr.strip()}\n")
    except (OSError, ValueError, subprocess.TimeoutExpired, Image.DecompressionBombError) as error:
        parser.exit(1, f"{error}\n")
    print(json.dumps({
        "rows": len(rows), "flagged_rows": sum(bool(row["issues"]) for row in rows),
        "preprocessing_seconds": round(processed-started, 3),
        "total_seconds": round(perf_counter()-started, 3),
    }))


if __name__ == "__main__":
    main()
