import { test } from 'node:test';
import assert from 'node:assert/strict';
import { supportedLanguage, translations } from './localization.ts';
import { applyCellEdit, applyNameEdits, directionOf, findIdColumn, findNameHeader, hasSplitDigits } from './table-review.ts';

test('student identifiers can appear on either side of names', () => {
  assert.equal(findIdColumn(['النقطة', 'الاسم الكامل', 'رمز مسار']), 2);
  assert.equal(findIdColumn(['Code Massar', 'Nom complet', 'Note']), 0);
  assert.equal(findIdColumn(['Mark', 'Student name']), -1);
});

test('split handwriting digits invite review without changing content', () => {
  for (const value of ['1 4.5', '١ ٤٫٥', '۱ ۴,۵']) assert.equal(hasSplitDigits(value), true);
  for (const value of ['14.5', '١٤٫٥', '001', '', '12 Aug 2025']) assert.equal(hasSplitDigits(value), false);
});

test('language defaults and localized roster headers', () => {
  assert.equal(supportedLanguage('ar-MA'), 'ar');
  assert.equal(supportedLanguage('FR_ca'), 'fr');
  assert.equal(supportedLanguage('de-DE'), 'en');
  for (const messages of Object.values(translations)) {
    assert.deepEqual(findNameHeader([[messages.student, messages.exportMark]]), {row: 0, column: 0});
  }
});

test('name edits preserve original data, headers and column order across scripts', () => {
  for (const heading of ['Student’s Name', 'NOM ET PRÉNOM', 'Nom de l’élève', 'الإسم و النسب', 'الاِسْـم الكامل']) {
    const source = [['Class', '', ''], ['ID', heading, 'Note'], ['001', 'Lina', '١٢٫٥']];
    const updated = applyNameEdits(source, {0: 'x', 1: 'x', 2: 'لينا'});
    assert.equal(source[2][1], 'Lina');
    assert.deepEqual(updated, [source[0], source[1], ['001', 'لينا', '١٢٫٥']]);
  }
});

test('editing a cell works without name headers and changes only one value', () => {
  const table = [['ID', 'Mark', '14/10'], ['001', '16,5', ''], ['002', '١٤', 'غ']];
  assert.equal(findNameHeader(table), null);
  const edited = applyCellEdit(table, {row: 1, column: 2, value: 'غ'});
  assert.equal(table[1][2], '');
  assert.deepEqual(edited, [table[0], ['001', '16,5', 'غ'], table[2]]);
  assert.deepEqual(applyCellEdit(edited, {row: 1, column: 2, value: ''}), table);
  assert.throws(() => applyCellEdit(table, {row: 1, column: 3, value: 'x'}));
});

test('mixed-language content follows cell text, preserving number order', () => {
  assert.equal(directionOf('001 سارة'), 'rtl');
  assert.equal(directionOf('Élise', 'rtl'), 'ltr');
  assert.equal(directionOf('١٤٫٥', 'rtl'), 'ltr');
  assert.equal(directionOf('', 'rtl'), 'rtl');
});
