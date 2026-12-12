import unittest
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
