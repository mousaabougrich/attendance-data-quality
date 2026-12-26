"""Protect per-student and per-date checks even when class totals match."""
from copy import deepcopy
import json
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest
from unittest.mock import patch

from score_attendance import score, vl_attendance_table
from score_phone_pilot import evaluate, score_photo


def sample():
    return dict(source='synthetic', split='development', script='mixed', result='response.json',
                table=[['ID', 'Name', 'Mon', 'Tue'], ['001', 'Léa', 'A', ''], ['002', 'عمر', '', 'A']],
                header=0, id_column=0, name_column=1, date_columns=[2, 3], warm_seconds=[2, 6, 4])


class AttendanceTests(unittest.TestCase):
    def test_shifted_mark_and_changed_date(self):
        item = sample()
        actual = deepcopy(item['table'])
        actual[1][2], actual[2][2] = '', 'A'
        actual[0][3] = 'Wed'
        counts = score_photo(item, actual)
        self.assertEqual(counts['verified_absences'], 0)
        self.assertEqual(counts['missed_cells'], 1)
        self.assertEqual(counts['extra_cells'], 1)
        self.assertEqual(counts['wrong_labels'], 1)

    def test_missing_rows_and_accent_equivalence(self):
        item = sample()
        counts = score_photo(item, [item['table'][0], ['001', 'Le\u0301a', 'A']])
        self.assertEqual(counts['exact_names'], 1)
        self.assertEqual(counts['edits'], 3)
        self.assertEqual(counts['missed_cells'], 1)

    def test_pilot_timings_failures_and_split_isolation(self):
        item = sample()
        with TemporaryDirectory() as folder:
            manifest = Path(folder) / 'pilot.json'
            result = manifest.parent / item['result']
            manifest.write_text(json.dumps([item]))
            result.write_text(json.dumps({'table': item['table']}))
            report = evaluate(manifest, 'development')
            self.assertEqual(report['median_warm_seconds'], 4)
            self.assertEqual(report['p95_warm_seconds'], 6)
            self.assertEqual(report['by_script']['mixed']['verified_absences'], 2)
            result.write_text('{}')
            group = evaluate(manifest, 'development')['by_script']['mixed']
            self.assertEqual((group['failures'], group['character_error_rate']), (1, 1))
            with self.assertRaisesRegex(ValueError, 'No photos'):
                evaluate(manifest, 'validation')
            manifest.write_text(json.dumps([item, dict(item, split='validation')]))
            with self.assertRaisesRegex(ValueError, 'multiple splits'):
                evaluate(manifest, 'development')

    def test_spanning_title_and_invalid_completion(self):
        content = '<fcel>Class<lcel><nl><fcel>Sl No<fcel>Student<nl>' + '<fcel>1<ecel><nl>' * 26
        raw = dict(finish_reason='stop', parsing_res_list=[dict(block_content=content)])
        rows = vl_attendance_table(raw)
        self.assertEqual(len(rows), 27)
        self.assertEqual(rows[0], ['Sl No', 'Student'])
        self.assertEqual(rows[-1], ['1', ''])
        with self.assertRaises(ValueError):
            vl_attendance_table(dict(raw, finish_reason='length'))
        with self.assertRaises(ValueError):
            vl_attendance_table(dict(raw, parsing_res_list=[dict(block_content=content[:-4])]))

    def test_leading_zero_id_changes_verified_count(self):
        self.assertEqual(score([])['status'], 'unaligned table')
        table = [[''] * 8 for _ in range(27)]
        table[0][3], table[1][1], table[1][3] = '7 Sep', '001', 'A'
        truth = dict(absences={'1': [1]}, student_ids=['001'], dates=['7sep'])
        with patch('score_attendance.REFERENCE') as reference:
            reference.read_text.return_value = json.dumps(truth)
            self.assertEqual(score(table)['correct_with_id_and_date'], 1)
            table[1][1] = '1'
            self.assertEqual(score(table)['unverified_labels'], [(1, 1)])
