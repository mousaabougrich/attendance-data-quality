"""Local grade-sheet experiment. Coordinates are visual, left to right."""
from dataclasses import dataclass
import re
import unicodedata

import cv2
import numpy as np
from PIL import Image

from ruled_table import _intersection


@dataclass(frozen=True)
class Layout:
    rows: int = 25
    columns: int = 13
    header_rows: int = 1
    trailing_columns: int = 1


def _skew(gray):
    width = gray.shape[1]
    segments = cv2.HoughLinesP(cv2.Canny(gray, 60, 170), 1, np.pi / 720,
                               50, minLineLength=width // 9, maxLineGap=width // 110)
    if segments is None:
        raise ValueError("No rules")
    slopes = [(v-y) / (u-x) for x, y, u, v in segments.reshape(-1, 4)
              if abs(u-x) >= width / 9 and abs(v-y) <= .1 * abs(u-x)]
    if not slopes:
        raise ValueError("Check orientation")
    return float(np.median(slopes))


def _lines(gray, skew=0.0):
    """Fit long rules from thin, locally continuous pieces of foreground."""
    length = gray.shape[0]
    ink = cv2.adaptiveThreshold(gray, 255, cv2.ADAPTIVE_THRESH_GAUSSIAN_C,
                                cv2.THRESH_BINARY_INV, 21, 7)
    kernel = np.ones((max(5, length // 30), 1), np.uint8)
    mask = cv2.morphologyEx(ink, cv2.MORPH_OPEN, kernel)
    indices = np.flatnonzero(mask.sum(axis=0) > 255 * length * .028)
    for group in np.split(indices, np.where(np.diff(indices) > 5)[0] + 1):
        if not len(group):
            continue
        y, x = np.where(mask[:, group[0]:group[-1]+1])
        if len(np.unique(y)) < .4 * length:
            continue
        slope, offset = np.polyfit(y, x + group[0], 1)
        yield slope + skew, offset - skew * length / 2


def _band(lines, count, center):
    positions = np.array([a * center + b for a, b in lines])
    matches = []
    for start in range(len(lines) - count):
        widths = np.diff(positions[start:start+count+1])
        median = np.median(widths)
        if median >= 10 and min(widths) >= .72 * median and max(widths) <= 1.32 * median:
            matches.append(lines[start:start+count+1])
    if len(matches) != 1:
        raise ValueError("Missing or ambiguous grade band")
    return matches[0]


def detect(gray, layout=Layout()):
    """Locate a configured grade block in an upright grayscale photograph."""
    if min(layout.rows, layout.columns) < 1 or min(layout.header_rows, layout.trailing_columns) < 0:
        raise ValueError("Invalid layout")
    if layout.rows * layout.columns > 3000 or gray.ndim != 2 or gray.size > 20_000_000:
        raise ValueError("Unsupported size")
    h, w = gray.shape
    skew = _skew(gray)
    affine = np.float32([[1, 0, 0], [-skew, 1, skew*w/2]])
    flat = cv2.warpAffine(gray, affine, (w, h), borderMode=cv2.BORDER_REPLICATE)
    rows = _band(list(_lines(flat.T.copy(), skew)), layout.rows + layout.header_rows, w/2)
    cols = _band(list(_lines(gray)), layout.columns + layout.trailing_columns, h/2)
    corners = np.float32([[_intersection(y, x) for x in cols[:layout.columns+1]]
                          for y in rows[layout.header_rows:]])
    x, y = corners.transpose(2, 0, 1)
    if (x.min() < 0 or x.max() >= w or y.min() < 0 or y.max() >= h
            or np.any(np.diff(x, axis=1) < 8) or np.any(np.diff(y, axis=0) < 8)):
        raise ValueError("Unreliable intersections")
    return corners


def crops(gray, corners):
    dst = np.float32([[0, 0], [119, 0], [119, 43], [0, 43]])
    for row, (top, bottom) in enumerate(zip(corners, corners[1:])):
        for col in range(len(top)-1):
            quad = np.float32([top[col], top[col+1], bottom[col+1], bottom[col]])
            transform = cv2.getPerspectiveTransform(quad, dst)
            cell = cv2.warpPerspective(gray, transform, (120, 44))
            yield row, col, cell[5:-5, 6:-6]


def grade(text):
    value = unicodedata.normalize("NFKC", text).strip().replace(",", ".").replace("٫", ".")
    value = "".join(str(unicodedata.decimal(c)) if c.isdecimal() else c for c in value)
    if not re.fullmatch(r"[0-9]{1,2}(?:\.[0-9]{1,2})?", value) or float(value) > 20:
        return None
    return value


def scan(gray, recognize, layout=Layout()):
    corners = detect(gray, layout)
    table = [[None] * layout.columns for _ in range(layout.rows)]
    for row, col, cell in crops(gray, corners):
        table[row][col] = grade(recognize(cell))
    return table


def scan_vl(gray, infer, layout=Layout()):
    """Read one cell per OCR request. infer receives a PIL image, token cap and prompt."""
    def recognize(cell):
        padded = cv2.copyMakeBorder(cell, 6, 6, 6, 6, cv2.BORDER_REPLICATE)
        result = infer(Image.fromarray(padded).convert("RGB"), 12, "OCR:")
        return result["text"] if result["stop"] == "stop" else ""

    return scan(gray, recognize, layout)


def _context(gray, corners, first):
    """Include neighboring cells and verify generated row and column labels."""
    height, width = 28, 70
    rows, cols = 5, corners.shape[1] - 1
    page = np.full((height*(rows+1)+24, width*(cols+1)+24), 255, np.uint8)
    dst = np.float32([[0, 0], [width*cols-1, 0], [width*cols-1, height*rows-1], [0, height*rows-1]])
    src = corners[[first, first, first+rows, first+rows], [0, -1, -1, 0]]
    matrix = cv2.getPerspectiveTransform(src, dst)
    block = cv2.warpPerspective(gray, matrix, (width*cols, height*rows))
    x, y = 12+width, 12+height
    page[y:-12, x:-12] = block
    starts = cv2.perspectiveTransform(corners[first:first+1], matrix)[0, :, 0]
    for j in range(rows+1):
        top = 12 + j * height
        cv2.rectangle(page, (12, top), (x, top+height), 0)
        cv2.putText(page, f"R{j}" if j else "ID", (26, top+20), 0, .6, 0, 1, cv2.LINE_AA)
    for j, (left, right) in enumerate(zip(starts, starts[1:]), 1):
        a, b = x+round(left), x+round(right)
        cv2.rectangle(page, (a, 12), (b, y), 0)
        cv2.putText(page, f"C{j}", (a+10, 32), 0, .6, 0, 1, cv2.LINE_AA)
    cv2.rectangle(page, (x, y), (page.shape[1]-12, page.shape[0]-12), 0)
    return Image.fromarray(page).convert("RGB")


def _checked(rows, columns):
    if len(rows) != 6 or any(len(r) != columns+1 for r in rows):
        return None
    if [s.strip() for s in rows[0][1:]] != [f"C{i+1}" for i in range(columns)]:
        return None
    if [r[0].strip() for r in rows[1:]] != [f"R{i+1}" for i in range(5)]:
        return None
    return [[grade(s) for s in r[1:]] for r in rows[1:]]


def scan_context(gray, infer, layout=Layout()):
    """Require all synthetic anchors in the expected order before accepting a block."""
    if layout.rows % 5 or layout.columns > 13:
        raise ValueError("Expected five-row blocks with up to 13 columns")
    corners = detect(gray, layout)
    table = []
    for first in range(0, layout.rows, 5):
        image = _context(gray, corners, first)
        result = infer(image, 460, "Table Recognition:")
        block = _checked(result["rows"], layout.columns) if result["stop"] == "stop" else None
        if block is None:
            raise ValueError("Unverified row or column order")
        table.extend(block)
    return table
