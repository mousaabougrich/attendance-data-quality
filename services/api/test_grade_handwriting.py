import unittest

import cv2
import numpy as np

from grade_handwriting import HandwritingCheck, Reading, review_page


def sample(text):
    cell = np.full((34, 108), 245, np.uint8)
    cv2.putText(cell, text, (38, 26), cv2.FONT_HERSHEY_SIMPLEX, .85, 12, 2)
    return cell


class HandwritingTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        labels = ["2", "8"] * 3
        cls.check = HandwritingCheck([sample(s) for s in labels], labels)

    def test_original_is_preserved_on_disagreement(self):
        readings = self.check.compare([sample("2"), sample("8")], ["8", "8"])
        self.assertEqual(readings, [Reading("8", "2", True), Reading("8", "8", False)])

    def test_missing_result_stays_missing(self):
        self.assertEqual(self.check.compare([sample("2")], [None]), [Reading(None, None, False)])

    def test_small_margin_only_flags(self):
        self.assertEqual(self.check._check("8", np.array([.55, .45])), Reading("8", "8", True))

    def test_rejects_bad_labels_and_missing_cells(self):
        with self.assertRaises(ValueError):
            HandwritingCheck([sample("2")] * 2, ["2", "?"])
        with self.assertRaises(ValueError):
            self.check.compare([], ["2"])
        with self.assertRaises(ValueError):
            review_page(sample("2"), [["2"]], self.check)
