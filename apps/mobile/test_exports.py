"""Reopen synthetic exports from the same JS functions used on the phone."""
import os
from pathlib import Path
import subprocess
import tempfile
import unittest

from openpyxl import load_workbook
from grade_fixture import expected, score

APP = Path(__file__).resolve().parent
FIXTURE = """
const fs = require('node:fs');
const {tableWorkbook, marksWorkbook, demoWorkbook, marksTable, structuredMarksTableWorkbook} = require('./workbook');
const {openTemplate}=require('./template');
const assert=require('node:assert/strict');
const {gradeWorkbook}=require('./workbook');
const synthetic=JSON.parse(fs.readFileSync('grades.json','utf8'));
fs.writeFileSync('synthetic.xlsx',gradeWorkbook(synthetic.map(row=>row.map(v=>v==null?'':String(v))),'en'));
const grid=Array.from({length:25},()=>Array(13).fill(''));
grid[0][0]='١٢٫٥';
grid[24][12]='16,5';
grid[7][4]='0';
fs.writeFileSync('grid.xlsx',gradeWorkbook(grid,'ar'));
grid[7][4]='=2+2';
assert.throws(()=>gradeWorkbook(grid,'en'));
const original=fs.readFileSync('source.xlsx');
const book=openTemplate(original);
assert.deepEqual(book.sheets.map(s=>s.name),['Cover','Classe']);
const sheet=book.select(1);
const scan=[['Note','ID','14/10'],['١٢٫٥','001','=1+1'],['16,5','002','غ']];
const before=Buffer.from(original);
fs.writeFileSync('filled.xlsx',sheet.plan(scan,0,2).build());
fs.writeFileSync('literal.xlsx',sheet.plan(scan,2,3,[[0,2]]).build());
assert.throws(()=>sheet.plan(scan,2,3,[[0,3]]));
assert.deepEqual(original,before);
for(const id of ['001','1','','?'])assert.throws(()=>sheet.plan([scan[0],scan[1],['10',id,'']],0,2));
for(const to of [0,1,4,5])assert.throws(()=>sheet.plan(scan,0,to));
assert.throws(()=>sheet.plan([scan[0],['21','001','']],0,2));
assert.throws(()=>openTemplate(new Uint8Array(10)));
assert.throws(()=>openTemplate(fs.readFileSync('duplicate.xlsx')).select(1));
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
        from openpyxl import Workbook
        book = Workbook()
        book.active.title = "Cover"
        book.active["A1"] = "Original"
        ws = book.create_sheet("Classe")
        ws.append(["Code Massar", "Nom", "Note", "14/10", "Existing", "Total"])
        ws.append(["002", "Sara", None, None, 18, "=C2+1"])
        ws.append(["001", "Ali"])
        ws["C3"].number_format = "0.00"
        book.save(cls.folder / "source.xlsx")
        ws["A3"] = "002"
        book.save(cls.folder / "duplicate.xlsx")
        modules = APP / "node_modules"
        subprocess.run([
            "node", str(modules / "typescript/bin/tsc"), "--ignoreConfig",
            "--module", "node16", "--target", "es2022", "--skipLibCheck", "--strict",
            "--outDir", tmp.name, "workbook.ts", "pdf-table.ts", "template.ts",
        ], cwd=APP, check=True)
        import json
        (cls.folder / "grades.json").write_text(json.dumps(expected()),encoding="utf8")
        subprocess.run(["node", "-e", FIXTURE], cwd=tmp.name, check=True,
                       env={**os.environ, "NODE_PATH": str(modules)})

    def test_all_grade_positions(self):
        sheet = load_workbook(self.folder / "synthetic.xlsx").active
        self.assertEqual(score(sheet), [])
        sheet['B1'] = 0
        sheet['E8'] = None
        sheet['A1'] = '12.5'
        self.assertEqual(score(sheet), ['A1','B1','E8'])

    def test_grade_grid(self):
        sheet = load_workbook(self.folder / "grid.xlsx").active
        self.assertEqual((sheet.max_row, sheet.max_column), (25, 13))
        self.assertEqual(sheet["A1"].value, 12.5)
        self.assertIsNone(sheet["B1"].value)
        self.assertEqual(sheet["E8"].value, 0)
        self.assertEqual(sheet["M25"].value, 16.5)

    def test_template(self):
        original = load_workbook(self.folder / "source.xlsx")
        for filename, changes in [("filled.xlsx", {"C2": 16.5, "C3": 12.5}),
                                  ("literal.xlsx", {"C2": 16.5, "C3": 12.5, "D2": "غ", "D3": "=1+1"})]:
            copy = load_workbook(self.folder / filename)
            self.assertEqual(copy.sheetnames, original.sheetnames)
            self.assertEqual(copy["Cover"]["A1"].value, "Original")
            for row in original["Classe"]:
                for cell in row:
                    target = copy["Classe"][cell.coordinate]
                    self.assertEqual(target.value, changes.get(cell.coordinate, cell.value))
                    self.assertEqual(target.number_format, cell.number_format)
            if filename == "literal.xlsx":
                self.assertEqual(copy["Classe"]["D3"].data_type, "s")
        self.assertIsNone(original["Classe"]["C2"].value)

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
