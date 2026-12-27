"""Local handwriting second opinion. Never overwrite the original OCR value."""
from dataclasses import dataclass

import cv2
import numpy as np

from grade_grid import crops, detect, grade, Layout


@dataclass(frozen=True)
class Reading:
    original: str | None
    candidate: str | None
    disagreement: bool


def _glyph(cell):
    # Select foreground near the center, excluding long border fragments.
    a = cell[2:-2,7:-7].astype(np.float32)
    a = cv2.morphologyEx(a,cv2.MORPH_CLOSE,np.ones((2,2),np.uint8))
    bg = np.percentile(a, 85)
    ink = np.clip((bg-a) / max(bg-np.percentile(a, 3), 20), 0, 1)
    n, labels, stats, centroids = cv2.connectedComponentsWithStats((ink > .30).astype(np.uint8))
    mask = np.zeros_like(ink)
    for k in range(1, n):
        x,y,w,h,area = stats[k]
        if area >= 10 and w < 76 and h >= 4 and 6 < centroids[k][0] < 88:
            mask[labels == k] = 1
    pts = cv2.findNonZero(mask.astype(np.uint8))
    if pts is None:
        return np.zeros((32,48),np.float32)
    x,y,w,h = cv2.boundingRect(pts)
    scale = min(26/h,42/w)
    m = np.float32([[scale,0,24-scale*(x+w/2)],[0,scale,16-scale*(y+h/2)]])
    return cv2.warpAffine(ink*cv2.dilate(mask,np.ones((3,3),np.uint8)),m,(48,32))


def _gradient_histogram(image):
    """Unsigned gradients for OpenCV builds without HOGDescriptor. Refit locally."""
    dx = cv2.Sobel(image, cv2.CV_32F, 1, 0, ksize=1)
    dy = cv2.Sobel(image, cv2.CV_32F, 0, 1, ksize=1)
    magnitude, angle = cv2.cartToPolar(dx, dy)
    bins = (angle * (9 / np.pi)) % 9
    lower = bins.astype(np.int32)
    fraction = bins - lower
    y, x = np.indices(image.shape)
    histogram = np.zeros((4, 6, 9), dtype=np.float32)
    for index, weight in ((lower, 1 - fraction), (lower + 1, fraction)):
        np.add.at(histogram, (y // 8, x // 8, index % 9), magnitude * weight)
    blocks = np.lib.stride_tricks.sliding_window_view(histogram, (2, 2), axis=(0, 1))
    blocks = blocks.reshape(-1, 36)
    return (blocks / np.maximum(np.linalg.norm(blocks, axis=1, keepdims=True), 1e-6)).ravel()


def features(cells):
    hog = cv2.HOGDescriptor((48, 32), (16, 16), (8, 8), (8, 8), 9) if hasattr(cv2, "HOGDescriptor") else None
    compute = hog.compute if hog is not None else _gradient_histogram
    vectors = np.stack([compute(np.uint8(_glyph(c) * 255)).flatten() for c in cells])
    return vectors / np.maximum(np.linalg.norm(vectors, axis=1, keepdims=True), 1e-6)


def _kernel(a, b):
    return np.exp(3 * (a @ b.T - 1))


class HandwritingCheck:
    """Keep the reviewed features in memory only. Margins are not probabilities."""

    def __init__(self, cells, labels):
        if not 2 <= len(labels) <= 1500 or len(cells) != len(labels):
            raise ValueError("Expected 2 to 1500 labeled crops")
        if any(not isinstance(s, str) or grade(s) != s for s in labels):
            raise ValueError("Use reviewed canonical numeric labels only")
        self.classes, indices = np.unique(labels, return_inverse=True)
        if len(self.classes) < 2:
            raise ValueError("Need multiple grade classes")
        self.train = features(cells)
        system = _kernel(self.train, self.train) + .2 * np.eye(len(labels))
        ok, self.weights = cv2.solve(system, np.eye(len(self.classes))[indices],
                                     flags=cv2.DECOMP_CHOLESKY)
        if not ok:
            raise ValueError("Handwriting fit failed")

    def compare(self, cells, originals):
        if len(cells) != len(originals):
            raise ValueError("Cell count mismatch")
        vectors = features(cells)
        scores = _kernel(vectors, self.train) @ self.weights
        return [self._check(original, row) for original, row in zip(originals, scores)]

    def _check(self, original, scores):
        if original is None:
            return Reading(None, None, False)
        best = int(scores.argmax())
        alternative = str(self.classes[best])
        prior = float(scores[self.classes == original].sum())
        margin = scores[best] - prior
        different = original != alternative
        candidate = alternative if different and margin >= .5 else original
        return Reading(original, candidate, different)


def review_page(gray, table, model, layout=Layout()):
    if len(table) != layout.rows or any(len(row) != layout.columns for row in table):
        raise ValueError("Table does not match layout")
    cells = [cell for _, _, cell in crops(gray, detect(gray, layout))]
    readings = model.compare(cells, [value for row in table for value in row])
    return [readings[i:i+layout.columns] for i in range(0, len(readings), layout.columns)]
