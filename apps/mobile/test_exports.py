"""Reopen synthetic exports from the same JS functions used on the phone."""
import os
from pathlib import Path
import subprocess
import tempfile
import unittest

from openpyxl import load_workbook

APP = Path(__file__).resolve().parent
FIXTURE = """
const fs = require('node:fs');
const {tableWorkbook, marksWorkbook, demoWorkbook, marksTable, structuredMarksTableWorkbook} = require('./workbook');
const {pdfTableHtml} = require('./pdf-table');
const table = [
  ['ID', 'الاسم والنسب', 'Note', '14/10', '15/10', '16/10', '17/10', '18/10', '19/10'],
  ['00127', ' فاطمة & Zoé ', '١٢٫٥', '', 'A', '=1+1', '<script>', '0', 'غ'],
  ['00002', 'Élise', '16,50', 'A', '', '', '', '', ''],
];
for (const lang of ['ar', 'fr', 'en']) {
  fs.writeFileSync(lang+'.xlsx', tableWorkbook(table, lang));
  fs.writeFileSync(lang+'.html', pdfTableHtml(table, lang));
  fs.writeFileSync(lang+'-sample.xlsx', demoWorkbook(['١٢٫٥', '16,50', '۰', '20'], lang));
}
fs.writeFileSync('review.xlsx', marksWorkbook([
  {name: 'سارة', mark: '', issues:['Blank mark']}, {name:'Ali', mark:'=20+2'}
], 'ar'));
const corrected = marksTable([{name:'Ali',mark:'16,50'}], 'fr');
corrected[1][0] = 'Ali & Co';
fs.writeFileSync('corrected.xlsx', structuredMarksTableWorkbook(corrected, 'fr'));
fs.writeFileSync('right-id.html', pdfTableHtml([
  ['07/09','08/09','09/09','10/09','11/09','12/09','13/09','الاسم الكامل','رمز مسار'],
  ['غ','','','','','','','لينا','001'],
], 'ar'));
"""


class MobileExportTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        tmp = tempfile.TemporaryDirectory()
        cls.addClassCleanup(tmp.cleanup)
        cls.folder = Path(tmp.name)
        modules = APP / "node_modules"
        subprocess.run([
            "node", str(modules / "typescript/bin/tsc"), "--ignoreConfig",
            "--module", "node16", "--target", "es2022", "--skipLibCheck", "--strict",
            "--outDir", tmp.name, "workbook.ts", "pdf-table.ts",
        ], cwd=APP, check=True)
        subprocess.run(["node", "-e", FIXTURE], cwd=tmp.name, check=True,
                       env={**os.environ, "NODE_PATH": str(modules)})

    def test_table(self):
        for language, title in [("ar", "الجدول"), ("fr", "Tableau"), ("en", "Table")]:
            sheet = load_workbook(self.folder / f"{language}.xlsx").active
            self.assertEqual(sheet.title, title)
            self.assertEqual(sheet.freeze_panes, "A2")
            self.assertFalse(sheet.sheet_view.rightToLeft)
            self.assertEqual((sheet.max_row, sheet.max_column), (3, 9))
            self.assertEqual(tuple(sheet.values)[1], (
                "00127", " فاطمة & Zoé ", "١٢٫٥", None, "A", "=1+1", "<script>", "0", "غ"))
            self.assertEqual(sheet["F2"].data_type, "s")
            self.assertEqual(sheet["C3"].value, "16,50")

    def test_numeric_marks_and_review(self):
        for language, title in [("ar", "النقط"), ("fr", "Notes"), ("en", "Marks")]:
            sheet = load_workbook(self.folder / f"{language}-sample.xlsx").active
            self.assertEqual(sheet.title, title)
            self.assertEqual(sheet["A2"].value, "00127")
            self.assertEqual([cell.value for cell in sheet["B"][1:]], [12.5, 16.5, 0, 20])
        reviewed = load_workbook(self.folder / "review.xlsx").active
        self.assertIsNone(reviewed["B2"].value)
        self.assertNotIn("Blank", reviewed["C2"].value)
        self.assertEqual(reviewed["B3"].data_type, "s")
        self.assertTrue(reviewed["C3"].value)
        corrected = load_workbook(self.folder / "corrected.xlsx").active
        self.assertEqual(tuple(corrected.values)[1], ("Ali & Co", 16.5, None))

    def test_print_layout(self):
        arabic = (self.folder / "right-id.html").read_text(encoding="utf-8")
        self.assertEqual(arabic.count(">001<"), 2)
        self.assertEqual(arabic.count(">لينا<"), 2)
        self.assertEqual(arabic.count(">غ<"), 1)
        for language in ("ar", "fr", "en"):
            html = (self.folder / f"{language}.html").read_text(encoding="utf-8")
            self.assertIn(f'<html lang="{language}">', html)
            self.assertEqual(html.count('<table dir="ltr">'), 2)
            self.assertEqual(html.count("00127"), 2)
            self.assertEqual(html.count(" فاطمة &amp; Zoé "), 2)
            self.assertEqual(html.count("19/10"), 1)
            self.assertIn('&lt;script&gt;', html)
            self.assertNotIn('<script>', html)


if __name__ == "__main__":
    unittest.main()
