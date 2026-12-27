import unittest

import cv2
import numpy as np

from grade_grid import Layout, detect, grade, scan_context, scan_vl


def sheet():
    gray = np.full((900, 1600), 255, np.uint8)
    for row in range(27):
        y = 110 + row * 25
        cv2.line(gray, (200, y), (1390, y), 0, 2)
    for col in range(15):
        x = 200 + col * 70
        cv2.line(gray, (x, 110), (x, 760), 0, 2)
    return gray


class GridTests(unittest.TestCase):
    def test_positions(self):
        gray = sheet()
        matrix = cv2.getPerspectiveTransform(
            np.float32([[0, 0], [1599, 0], [1599, 899], [0, 899]]),
            np.float32([[30, 0], [1560, 20], [1599, 899], [0, 870]]))
        warped = cv2.warpPerspective(gray, matrix, (1600, 900), borderValue=255)
        corners = detect(warped)
        self.assertEqual(corners.shape, (26, 14, 2))
        expected = cv2.perspectiveTransform(np.float32([[[200, 135], [1110, 760]]]), matrix)
        np.testing.assert_allclose(corners[[0, -1], [0, -1]], expected[0], atol=3)

    def test_unreadable_does_not_shift_following_values(self):
        replies = iter([("15", "stop"), ("12", "length"), ("", "stop"),
                        ("?", "stop"), ("١٢,٥", "stop")] + [("", "stop")] * 320)

        def infer(image, limit, prompt):
            self.assertEqual((image.mode, limit, prompt), ("RGB", 12, "OCR:"))
            text, reason = next(replies)
            return {"text": text, "stop": reason}

        result = scan_vl(sheet(), infer)
        self.assertEqual(result[0][:5], ["15", None, None, None, "12.5"])
        self.assertEqual(len(result), 25)
        self.assertEqual(list(replies), [])

    def test_reject_missing_and_ambiguous(self):
        with self.assertRaises(ValueError):
            detect(sheet(), Layout(columns=12))
        broken = sheet()
        broken[:, 545:555] = 255
        with self.assertRaises(ValueError):
            detect(broken)
        with self.assertRaises(ValueError):
            detect(np.full_like(broken, 255))

    def test_grade_validation(self):
        for raw in ("=1+2", "-1", "20.01", "10/20", "15 12", ""):
            self.assertIsNone(grade(raw))
        self.assertEqual(grade("٠٫٥"), "0.5")
        self.assertEqual(grade("20"), "20")

    def test_context_requires_ordered_labels(self):
        rows = [["ID"] + [f"C{i}" for i in range(1, 14)]]
        rows.extend([[f"R{i}"] + [""] * 12 + [str(i)] for i in range(1, 6)])

        def infer(image, limit, prompt):
            self.assertEqual((limit, prompt), (460, "Table Recognition:"))
            return {"rows": rows, "stop": "stop"}

        table = scan_context(sheet(), infer)
        self.assertEqual(len(table), 25)
        self.assertEqual(table[-1], [None] * 12 + ["5"])
        rows[1], rows[2] = rows[2], rows[1]
        with self.assertRaises(ValueError):
            scan_context(sheet(), infer)
        rows[1], rows[2] = rows[2], rows[1]
        rows[0][4] = "C5"
        with self.assertRaises(ValueError):
            scan_context(sheet(), infer)
