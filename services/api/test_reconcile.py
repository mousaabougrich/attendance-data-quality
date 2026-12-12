import unittest
from reconcile import reconcile
from scan_marks import parse_mark, read_rows


class ReconciliationTests(unittest.TestCase):
    roster = [{"id": "00127", "name": "Lina Amrani"}, {"id": "00128", "name": "Nora Idrissi"}]

    def observation(self, name="Lina Amrani", mark=14.5, student_id="00127", issues=None):
        return {"name": name, "mark": mark, "student_id": student_id, "issues": issues or []}

    def test_missing_student_has_explicit_record(self):
        report = reconcile(self.roster, [self.observation()], "Exam 1")
        self.assertEqual([row["state"] for row in report["students"]], ["candidate", "missing"])
        self.assertIsNone(report["students"][1]["mark"])

    def test_reordered_rows_match_ids(self):
        observations = [self.observation("Nora Idrissi", 0, "00128"), self.observation()]
        rows = reconcile(self.roster, observations, "Exam 1")["students"]
        self.assertEqual([row["mark"] for row in rows], [14.5, 0])

    def test_duplicate_observations_have_no_grade(self):
        row = reconcile(self.roster, [self.observation(), self.observation()], "Exam 1")["students"][0]
        self.assertEqual(row["state"], "duplicate")
        self.assertIsNone(row["mark"])

    def test_name_only_requires_confirmation(self):
        row = reconcile(self.roster, [self.observation(student_id=None)], "Exam 1")["students"][0]
        self.assertEqual(row["state"], "confirm_name_match")
        self.assertIsNone(row["mark"])

    def test_typo_is_only_a_suggestion(self):
        report = reconcile(self.roster, [self.observation("Lina AmraniX", student_id=None)], "Exam 1")
        self.assertEqual(report["students"][0]["state"], "missing")
        self.assertEqual(report["unmatched"][0]["suggested_ids"][0], "00127")

    def test_duplicate_names_are_ambiguous(self):
        roster = [self.roster[0], {"id": "9", "name": "Lina Amrani"}]
        report = reconcile(roster, [self.observation(student_id=None)], "Exam 1")
        self.assertTrue(all(row["mark"] is None for row in report["students"]))
        self.assertEqual(len(report["unmatched"]), 1)

    def test_conflicting_id_and_name(self):
        row = reconcile(self.roster, [self.observation("Nora Idrissi")], "Exam 1")["students"][0]
        self.assertEqual(row["state"], "identity_conflict")
        self.assertIsNone(row["mark"])

    def test_blank_and_unreadable_require_review(self):
        for issues in (["Blank mark"], ["Check mark"]):
            row = reconcile(self.roster, [self.observation(mark=None, issues=issues)], "Exam 1")["students"][0]
            self.assertEqual(row["state"], "review")

    def test_marks_parse_without_guessing(self):
        for text in ("16.5", "16,5", "١٦٫٥"):
            self.assertEqual(parse_mark(text), 16.5)
        for text in ("", "20.1", "14 crossed out", "absent"):
            self.assertIsNone(parse_mark(text))

    def test_duplicate_ids_rejected(self):
        with self.assertRaises(ValueError):
            reconcile([self.roster[0], self.roster[0]], [], "Exam 1")

    def test_invalid_numeric_candidates_rejected(self):
        for value in (True, float("nan"), float("inf"), -1, 21, "15"):
            row = reconcile(self.roster, [self.observation(mark=value)], "Exam 1")["students"][0]
            self.assertEqual(row["state"], "invalid_mark")
            self.assertIsNone(row["mark"])

    def test_cell_adapter_preserves_leading_zero_id(self):
        texts = ["Student ID", "Student name", "Mark", "00127", "Lina Amrani", "14,5"]
        cells = [{"text": value, "confidence": 95} for value in texts]
        observations = read_rows(cells, 3)
        self.assertEqual(observations[0]["student_id"], "00127")
        self.assertEqual(reconcile(self.roster, observations, "Exam")["students"][0]["mark"], 14.5)


if __name__ == "__main__":
    unittest.main()
