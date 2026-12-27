import { strToU8, zipSync } from 'fflate';
import { translations, type Language } from './localization';
import { findNameHeader } from './table-review';

type RecordMark = { name: string; mark: string; issues?: string[] };

export function demoWorkbook(marks: string[], language: Language = 'en') {
  if (!marks.every(validMark)) throw Error(translations[language].invalidMark);
  return marksWorkbook(marks.map((mark, i) => ({ name: sampleId(i), mark })), language);
}

export function marksTable(records: RecordMark[], language: Language = 'en'): string[][] {
  const t = translations[language];
  const warnings = new Map([
    ['Check name', t.exportCheckName], ['Check student ID', t.exportCheckId],
    ['Blank mark', t.exportBlank], ['Blank or unreadable mark', t.exportBlank],
    ['Check mark', t.exportCheckMark], ['Low-confidence mark', t.exportCheckMark],
    ['Numeric recognizers disagree', t.exportCheckMark], ['Confirm image and student match', t.exportConfirm],
  ]);
  return [[t.student, t.exportMark, t.exportReview], ...records.map(({ name, mark, issues = [] }) => {
    const review = new Set(issues.map(issue => warnings.get(issue) ?? issue));
    if (!validMark(mark)) review.add(mark ? t.exportCheckMark : t.exportBlank);
    return [name, mark, [...review].join(language === 'ar' ? '، ' : ', ')];
  })];
}

export function marksWorkbook(records: RecordMark[], language: Language = 'en') {
  return structuredMarksTableWorkbook(marksTable(records, language), language);
}

export function structuredMarksTableWorkbook(table: string[][], language: Language = 'en') {
  return createWorkbook(table, translations[language].exportSheet, true);
}

export function tableWorkbook(table: string[][], language: Language = 'en') {
  return createWorkbook(table, translations[language].exportTable, false);
}

function escapeText(value: string) {
  return value.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g, '\ufffd')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\r/g, '&#13;');
}

export function gradeWorkbook(table:string[][], language:Language) {
  if(table.length!==25 || table.some(r=>r.length!==13 || r.some(v=>v!=='' && !validMark(v))))
    throw Error('Check grade sheet');
  return createWorkbook(table, translations[language].exportSheet, false, true);
}

function createWorkbook(table: string[][], title: string, structuredMarks: boolean, gradeGrid=false) {
  const ns = 'http://schemas.openxmlformats.org/';
  const sheet = 'spreadsheetml/2006/main';
  const rel = ns + 'officeDocument/2006/relationships';
  const relationships = (type: string, target: string) =>
    `<Relationships xmlns="${ns}package/2006/relationships"><Relationship Id="rId1" Type="${rel}/${type}" Target="${target}"/></Relationships>`;
  const header = findNameHeader(table);
  const widths: number[] = table[0].map((_, i) => i === header?.column ? 28 : 11);
  const rows = table.map((row, r) => {
    const cells = row.map((value, c) => {
      const ref = columnName(c) + (r+1);
      if (!value) return `<c r="${ref}"/>`;
      widths[c] = Math.max(widths[c], Math.min(52, value.length + 4));
      // Only a known mark field may become numeric. OCR tables contain text IDs, dates and raw decimal forms.
      if (gradeGrid || (structuredMarks && r > 0 && c === 1 && validMark(value))) {
        return `<c r="${ref}"><v>${Number(normalizeMark(value))}</v></c>`;
      }
      return `<c r="${ref}" t="inlineStr"><is><t xml:space="preserve">${escapeText(value)}</t></is></c>`;
    });
    return `<row r="${r+1}">${cells.join('')}</row>`;
  });
  const columns = widths.map((width, i) =>
    `<col min="${i+1}" max="${i+1}" width="${width}" customWidth="1"/>`).join('');
  const frozen = header ? `<pane ySplit="${header.row+1}" topLeftCell="A${header.row+2}" activePane="bottomLeft" state="frozen"/>` : '';
  const files = {
    '[Content_Types].xml': `<Types xmlns="${ns}package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>`,
    '_rels/.rels': relationships('officeDocument','xl/workbook.xml'),
    'xl/workbook.xml': `<workbook xmlns="${ns}${sheet}" xmlns:r="${rel}"><sheets><sheet name="${title}" sheetId="1" r:id="rId1"/></sheets></workbook>`,
    'xl/_rels/workbook.xml.rels': relationships('worksheet','worksheets/sheet1.xml'),
    'xl/worksheets/sheet1.xml': `<worksheet xmlns="${ns}${sheet}"><sheetViews><sheetView workbookViewId="0" rightToLeft="0">${frozen}</sheetView></sheetViews><cols>${columns}</cols><sheetData>${rows.join('')}</sheetData></worksheet>`,
  };
  return zipSync(Object.fromEntries(Object.entries(files).map(([k,v]) => [k,strToU8(v)])));
}

function columnName(index: number): string {
  let result = '';
  for (let n = index + 1; n > 0; n = Math.floor((n - 1) / 26)) result = String.fromCharCode(65 + (n - 1) % 26) + result;
  return result;
}
export const sampleId = (i: number) => String(i+127).padStart(5,'0');
export function normalizeMark(mark: string) {
  return mark
    .replace(/[٠-٩]/g, digit => String(digit.charCodeAt(0) - '٠'.charCodeAt(0)))
    .replace(/[۰-۹]/g, digit => String(digit.charCodeAt(0) - '۰'.charCodeAt(0)))
    .replace(/[,٫]/g, '.');
}

export function validMark(mark: string) {
  const normalized = normalizeMark(mark);
  return /^\d{1,2}(\.\d{1,2})?$/.test(normalized) && Number(normalized) <= 20;
}
