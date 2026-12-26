"""Synthetic photos, OCR responses and workbooks. No device, model or network required."""
import json
import unittest
from pathlib import Path
from tempfile import TemporaryDirectory
from types import SimpleNamespace
from unittest.mock import Mock, patch

import cv2
import numpy as np
from openpyxl import load_workbook
from PIL import Image

import ruled_table
import scan_marks as scan
from grid_paddle import GridRecognizer
from score_attendance import assign_by_grid


def fixture():
    image = np.full((360, 540), 255, dtype=np.uint8)
    for y in (30, 130, 230, 330):
        cv2.line(image, (30, y), (510, y), 0, 2)
    for x in (30, 190, 350, 510):
        cv2.line(image, (x, 30), (x, 330), 0, 2)
    for row, values in enumerate([['ID', 'Name', 'Mark'], ['001', 'Lina', '15'], ['002', 'Omar', '']]):
        for col, text in enumerate(values):
            cv2.putText(image, text, (52 + col*160, 90 + row*100),
                        cv2.FONT_HERSHEY_SIMPLEX, 0.75, 0, 2)
    return image


def observations(*values):
    return [dict(text=value, confidence=95 if value else None) for value in values]


class PhotoTests(unittest.TestCase):
    def setUp(self):
        folder = TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.path = Path(folder.name) / "sheet.png"
        Image.fromarray(fixture()).save(self.path)

    def test_geometry_keeps_blank_cell(self):
        gray = scan.read_image(self.path)
        width, cells = scan.cell_images(scan.straighten(gray))
        self.assertEqual((width, len(cells)), (3, 9))
        self.assertTrue(all(cells[:-1]))
        self.assertIsNone(cells[-1])

    def test_line_recognition_keeps_row_and_column_coordinates(self):
        cells = ruled_table.cell_line_images(self.path)
        self.assertEqual([len(row) for row in cells], [3, 3, 3])
        self.assertEqual(cells[2][2], [])
        engine = ruled_table.RuledTableRecognizer.__new__(ruled_table.RuledTableRecognizer)
        engine.model = Mock()
        engine.model.predict.return_value = [
            {'rec_text': text, 'rec_score': 0.4 if text == 'Lina' else 0.96}
            for text in ['ID', 'Name', 'Mark', '001', 'Lina', '15', '002', 'Omar']
        ]
        result = engine.extract(cells)
        self.assertEqual(result['table'][1:], [['001', 'Lina', '15'], ['002', 'Omar', '']])
        self.assertEqual(result['low_confidence_cells'], [[2, 2]])
        engine.model.predict.return_value = []
        with self.assertRaisesRegex(ValueError, 'No text'):
            engine.extract(cells)

    def test_blank_photo_and_invalid_formats(self):
        blank = np.full((300, 300), 255, dtype=np.uint8)
        with self.assertRaises(ValueError):
            scan.straighten(blank)
        with self.assertRaises(ValueError):
            scan.cell_images(blank)
        with self.assertRaises(ValueError):
            ruled_table._rules(blank, True)
        Image.fromarray(blank).save(self.path, format='GIF')
        with self.assertRaisesRegex(ValueError, 'JPEG or PNG'):
            scan.read_image(self.path)

    def test_arabic_disagreement_keeps_evidence_and_blank(self):
        reader = GridRecognizer.__new__(GridRecognizer)
        reader.model, reader.numeric_model = Mock(), Mock()
        reader.model.predict.return_value = [
            {'rec_text': value, 'rec_score': .98}
            for value in ['ID', 'الاسم', 'النقطة', '001', 'لينا', '١٥', '002', 'عمر']
        ]
        reader.numeric_model.predict.return_value = [{'rec_text': '16', 'rec_score': .96}]
        first, second = reader.extract(self.path)
        self.assertIn('Numeric recognizers disagree', first['issues'])
        self.assertEqual(first['numeric_evidence'], {'arabic_recognizer': '١٥', 'numeric_recognizer': '16'})
        self.assertIsNone(second['mark'])
        self.assertNotIn('numeric_evidence', second)

    def test_position_assignment_does_not_slide_a_blank(self):
        raw = {'rec_texts': ['A', 'ID', '001'],
               'rec_polys': [[[400, 180]], [[100, 80]], [[100, 180]]]}
        with patch('ruled_table._rules', side_effect=[
            [(0, y * 1600 / 540) for y in (30, 130, 230, 330)],
            [(0, x * 1600 / 540) for x in (30, 190, 350, 510)],
        ]):
            self.assertEqual(assign_by_grid(raw, self.path),
                             [['ID', '', ''], ['001', '', 'A'], ['', '', '']])

    def test_photo_to_excel_with_stubbed_ocr(self):
        output = self.path.with_suffix('.xlsx')
        values = observations('Student ID', 'Name', 'Note / 20', '001', '=1+2', '١٤٫٥', '002', 'Omar', '')
        with patch('sys.argv', ['scan', str(self.path), str(output), '--language', 'ara']), \
                patch('scan_marks.subprocess.run', return_value=SimpleNamespace(stdout=json.dumps(values))) as ocr:
            scan.main()
        payload = json.loads(ocr.call_args.kwargs['input'])
        self.assertEqual(payload['language'], 'ara')
        self.assertIsNone(payload['cells'][-1])
        book = load_workbook(output)
        self.addCleanup(book.close)
        sheet = book.active
        self.assertEqual((sheet['A2'].value, sheet['A2'].data_type), ('=1+2', 's'))
        self.assertEqual(sheet['B2'].value, 14.5)
        self.assertIsNone(sheet['B3'].value)
        self.assertEqual(sheet['C3'].value, 'Blank mark')
        self.assertEqual(sheet['E3'].value, 3)
        with self.assertRaises(FileExistsError):
            scan.write_workbook(output, [])

    def test_header_suffixes_and_unmatched_parentheses(self):
        for raw, expected in [('Note / 20 ', 'note'), ('Mark (out of 20)', 'mark'),
                              ('النقطة /20', 'النقطة'), ('ID 20', 'id 20'), ('Grade)', 'grade)')]:
            self.assertEqual(scan.normalize_header(raw), expected)
        self.assertEqual(scan.normalize_header(' ' * 100000 + 'Mark'), 'mark')

    def test_uncertain_values_are_only_for_review(self):
        values = observations('ID', 'Name', 'Mark', '001', 'Lina', '12', '002', '', '99')
        for cell in values[3:6]:
            cell['confidence'] = 60
        first, second = scan.read_rows(values, 3)
        self.assertNotIn('student_id', first)
        self.assertIsNone(first['mark'])
        self.assertEqual(first['issues'], ['Check name', 'Low-confidence mark', 'Check student ID'])
        self.assertEqual(second['issues'], ['Check name', 'Check mark'])
        self.assertEqual(second['student_id'], '002')
        for invalid in [('ID', 'ID', 'Mark'), ('Name', 'Name', 'Mark'), ('Name', 'Mark', '', '')]:
            with self.assertRaises(ValueError):
                scan.read_rows(observations(*invalid), 2 if len(invalid) == 4 else 3)
