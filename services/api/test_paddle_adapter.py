import unittest
from paddle_adapter import observations_from_result, cells_from_result


class AdapterTests(unittest.TestCase):
    def test_attendance_table_preserves_all_columns_ids_and_blanks(self):
        html = '<table><tr><th>Roll No</th><th>Student Name</th><th>22 Aug</th><th>27 Aug</th></tr><tr><td>00127</td><td>A &amp; B</td><td>A</td><td></td></tr></table>'
        raw = {"pred_html": html}
        self.assertEqual(cells_from_result(raw), [
            ['Roll No', 'Student Name', '22 Aug', '27 Aug'], ['00127', 'A & B', 'A', '']])
        with self.assertRaises(ValueError):
            observations_from_result(raw)

    def test_general_table_rejects_inconsistent_and_multiple_tables(self):
        html = '<table><tr><td>ID</td><td>Value</td></tr><tr><td>001</td></tr></table>'
        with self.assertRaises(ValueError):
            cells_from_result({'pred_html': html})
        with self.assertRaises(ValueError):
            cells_from_result([{'pred_html': html}, {'pred_html': html}])

    def test_decimal_zero_and_unreadable(self):
        html = "<table><tr><td>Nom complet</td><td>Note</td></tr><tr><td>Lina</td><td>١٦٫٥</td></tr><tr><td>Samir</td><td>0</td></tr><tr><td>Nora</td><td></td></tr></table>"
        rows = observations_from_result({"table_res_list": [{"pred_html": html}]})
        self.assertEqual([row["mark"] for row in rows], [16.5, 0, None])
        self.assertTrue(all(row["issues"] for row in rows))

    def test_merged_or_multiple_tables_need_review(self):
        html = "<table><tr><td colspan='2'>Name</td></tr></table>"
        with self.assertRaises(ValueError):
            observations_from_result({"pred_html": html})
        with self.assertRaises(ValueError):
            observations_from_result([{"pred_html": html}, {"pred_html": html}])

    def test_vl_table_and_duplicate_structure_representation(self):
        html = "<table><tr><td>Name</td><td>Mark</td></tr><tr><td>Lina</td><td>15</td></tr></table>"
        block = {"block_label": "table", "block_content": html}
        self.assertEqual(observations_from_result({"parsing_res_list": [block]})[0]["mark"], 15)
        self.assertEqual(len(observations_from_result({"parsing_res_list": [block], "pred_html": html})), 1)

    def test_otsl_preserves_empty_cells_and_rejects_incomplete_rows(self):
        text = "<fcel>Name<fcel>Mark<nl><fcel>Lina<fcel>14.5<nl><fcel>Nora<ecel><nl>"
        block = {"block_label": "table", "block_content": text}
        rows = observations_from_result({"parsing_res_list": [block]})
        self.assertEqual([row["mark"] for row in rows], [14.5, None])
        with self.assertRaises(ValueError):
            observations_from_result({"parsing_res_list": [{**block, "block_content": text[:-4]}]})
