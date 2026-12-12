"""Prepare a bounded RGB image for table recognition."""
import cv2
import numpy as np
from PIL import Image


class PhotoQualityError(ValueError):
    pass


def document_corners(gray):
    scale = min(1, 720 / max(gray.shape))
    small = cv2.resize(gray, None, fx=scale, fy=scale, interpolation=cv2.INTER_AREA)
    smooth = cv2.GaussianBlur(small, (5, 5), 0)
    _, mask = cv2.threshold(smooth, 0, 255, cv2.THRESH_BINARY + cv2.THRESH_OTSU)
    contours, _ = cv2.findContours(mask, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    h, w = small.shape
    for contour in sorted(contours, key=cv2.contourArea, reverse=True)[:4]:
        quad = cv2.approxPolyDP(contour, .025 * cv2.arcLength(contour, True), True)
        if len(quad) != 4 or not cv2.isContourConvex(quad):
            continue
        area = cv2.contourArea(quad)
        if not .22 * w * h < area < .94 * w * h or cv2.contourArea(contour) < .94 * area:
            continue
        pts = quad.reshape(4, 2).astype('float32')
        if np.any(pts < 2) or np.any(pts[:, 0] > w - 3) or np.any(pts[:, 1] > h - 3):
            continue
        # A dark table rule can enclose a rectangle on white paper. Require
        # a sustained brightness change across each of the four page edges.
        center = pts.mean(axis=0)
        for a, b in zip(pts, np.roll(pts, -1, axis=0)):
            edge = a + np.linspace(.15, .85, 15)[:, None] * (b - a)
            offset = (center - edge) * .055
            def sample(points):
                x, y = points.round().astype(int).T
                return small[y.clip(0, h-1), x.clip(0, w-1)].astype(float)
            if np.median(sample(edge + offset) - sample(edge - offset)) < 22:
                break
        else:
            # OpenCV may start the contour at any vertex and in either direction.
            ordered = cv2.convexHull(pts, clockwise=False).reshape(4, 2)
            return np.roll(ordered, -ordered.sum(axis=1).argmin(), axis=0) / scale
    return None


def prepare(image):
    rgb = np.asarray(image)
    gray = cv2.cvtColor(rgb, cv2.COLOR_RGB2GRAY)
    corners = document_corners(gray)
    if corners is not None:
        tl, tr, br, bl = corners
        width = round(max(np.linalg.norm(tr-tl), np.linalg.norm(br-bl)))
        height = round(max(np.linalg.norm(bl-tl), np.linalg.norm(br-tr)))
        target = np.float32([[0, 0], [width-1, 0], [width-1, height-1], [0, height-1]])
        rgb = cv2.warpPerspective(rgb, cv2.getPerspectiveTransform(corners, target), (width, height))
        gray = cv2.cvtColor(rgb, cv2.COLOR_RGB2GRAY)
    # Gate only strong signals. Shadows and uncertain boundaries alone are common on usable sheets.
    if min(gray.shape) < 90:
        raise PhotoQualityError('photo_small')
    if gray.max() < 45 or gray.min() > 246 or np.std(gray) < 2:
        raise PhotoQualityError('photo_contrast')
    if cv2.Laplacian(gray, cv2.CV_32F).var() < 2.0:
        raise PhotoQualityError('photo_blur')
    return Image.fromarray(rgb), corners is not None
