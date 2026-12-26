import unittest
from io import BytesIO
import json
from unittest.mock import Mock, patch

from PIL import Image
from vl_runtime import VLEngine
from vl_table import parse_table


class TableTests(unittest.TestCase):
    def test_title_blanks_ids_and_absences_are_preserved(self):
        table = parse_table('<fcel>Attendance<lcel><lcel><nl>'
                            '<fcel>ID<fcel>Name<fcel>22 Aug<nl>'
                            '<fcel>00127<fcel>Lina<ecel><nl>'
                            '<fcel>00128<fcel>Nora<fcel>A<nl>')
        self.assertEqual(table[0], ['Attendance', '', ''])
        self.assertEqual(table[2], ['00127', 'Lina', ''])
        self.assertEqual(table[3], ['00128', 'Nora', 'A'])

    def test_incomplete_and_shifted_tables_are_rejected(self):
        for text in ('<fcel>ID<fcel>Name<nl><fcel>001',
                     '<fcel>ID<fcel>Name<nl><fcel>001<nl>',
                     '<fcel>ID<ucel><nl>'):
            with self.assertRaises(ValueError):
                parse_table(text)

    def test_multilingual_table_retains_row_and_column_order_in_both_formats(self):
        expected = [
            ['نقط التلاميذ', '', '', ''],
            ['Note', '07/09', 'الاسم الكامل', 'ID'],
            ['١٦٫٥', '', 'لينا بن علي', '٠٠١٧'],
            ['12,75', 'غ', 'Amélie Martin', '0018'],
            ['0', 'A', 'Noah Hill', '0019'],
        ]
        otsl = ('\ufeff\u200f<fcel>نقط التلاميذ<lcel><lcel><lcel><nl>\n'
                '\u061c<fcel>Note<fcel>07/09<fcel>الاسم الكامل<fcel>ID<nl>'
                '<fcel>١٦٫٥<ecel><fcel>لينا<br>بن علي<fcel>٠٠١٧<nl>'
                '<fcel>12,75<fcel>غ<fcel>Amélie Martin<fcel>0018<nl>'
                '<fcel>0<fcel>A<fcel>Noah Hill<fcel>0019<nl>\u200e')
        html = ('<table dir="rtl"><tr><th colspan="4">نقط التلاميذ</th></tr>'
                '<tr><th>Note</th><th>07/09</th><th>الاسم الكامل</th><th>ID</th></tr>'
                '<tr><td>١٦٫٥</td><td></td><td>لينا<br/>بن علي</td><td>٠٠١٧</td></tr>'
                '<tr><td>12,75</td><td>غ</td><td>Amélie Martin</td><td>0018</td></tr>'
                '<tr><td>0</td><td>A</td><td>Noah Hill</td><td>0019</td></tr></table>')
        for content in (otsl, html):
            with self.subTest(format=content[:8]):
                self.assertEqual(parse_table(content), expected)

    def test_unsafe_spans_and_partial_html_never_shift_or_drop_students(self):
        header = '<table><tr><th>ID</th><th>الاسم</th></tr>'
        student = '<tr><td>001</td><td>لينا</td></tr>'
        for extra in ('<tr><td colspan="0"></td></tr>', '<tr><td colspan="61"></td></tr>',
                      '<tr><td colspan="2.0"></td></tr>', '<tr><td rowspan="2"></td><td></td></tr>',
                      '<tr><td>002</td><td>نورا</td>', '<tr><td>002</td><td>نورا</tr>'):
            with self.subTest(extra=extra), self.assertRaises(ValueError):
                parse_table(header + student + extra + '</table>')

    def test_worker_response_requires_complete_generation(self):
        engine = VLEngine.__new__(VLEngine)
        engine.process = Mock()
        engine.process.poll.return_value = None
        engine.address = 'http://127.0.0.1:12345'
        image = Image.new('RGB', (64, 64), 'white')
        content = '<fcel>النقطة<fcel>الاسم<nl><fcel>١٢٫٥<fcel>نورا<nl>'
        for reason in ('stop', 'length'):
            body = {'choices': [{'finish_reason': reason, 'message': {'content': content}}]}
            with patch('vl_runtime.urlopen', return_value=BytesIO(json.dumps(body).encode())):
                if reason == 'stop':
                    self.assertEqual(engine.recognize(image), [['النقطة', 'الاسم'], ['١٢٫٥', 'نورا']])
                else:
                    with self.assertRaisesRegex(ValueError, 'output limit'):
                        engine.recognize(image)
