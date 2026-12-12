import { strToU8, zipSync } from 'fflate';

// Preview workbook for the synthetic roster. Only validated numeric marks enter XML.
export function demoWorkbook(marks: string[]) {
  if (!marks.every(validMark)) throw Error('Enter marks between 0 and 20.');
  return marksWorkbook(marks.map((mark, i) => ({ name: sampleId(i), mark })));
}

export function marksWorkbook(records: { name: string; mark: string; issues?: string[] }[]) {
  return createWorkbook(records);
}

export function tableWorkbook(table: string[][]) {
  return createWorkbook([], table);
}

function createWorkbook(records: { name: string; mark: string; issues?: string[] }[], table?: string[][]) {
  const ns = 'http://schemas.openxmlformats.org/';
  const sheet = 'spreadsheetml/2006/main';
  const rel = ns + 'officeDocument/2006/relationships';
  const relationships = (type: string, target: string) =>
    `<Relationships xmlns="${ns}package/2006/relationships"><Relationship Id="rId1" Type="${rel}/${type}" Target="${target}"/></Relationships>`;
  const escape = (value: string) => value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const text = (ref: string, value: string) =>
    `<c r="${ref}" t="inlineStr"><is><t>${escape(value)}</t></is></c>`;
  const rows = records.map(({ name, mark, issues = [] }, i) => {
    const r = i + 2;
    const value = validMark(mark)
      ? `<c r="B${r}"><v>${Number(normalizeMark(mark))}</v></c>`
      : text('B'+r, mark);
    const review = [...issues];
    if (!validMark(mark)) review.push(mark ? 'Check value' : 'Blank or unreadable');
    return `<row r="${r}">${text('A'+r, name)}${value}${text('C'+r, review.join(', '))}</row>`;
  });
  const files = {
    '[Content_Types].xml': `<Types xmlns="${ns}package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>`,
    '_rels/.rels': relationships('officeDocument','xl/workbook.xml'),
    'xl/workbook.xml': `<workbook xmlns="${ns}${sheet}" xmlns:r="${rel}"><sheets><sheet name="Marks" sheetId="1" r:id="rId1"/></sheets></workbook>`,
    'xl/_rels/workbook.xml.rels': relationships('worksheet','worksheets/sheet1.xml'),
    'xl/worksheets/sheet1.xml': `<worksheet xmlns="${ns}${sheet}"><sheetData>${table ? table.map((row, r) =>
      `<row r="${r+1}">${row.map((value, c) => text(columnName(c)+(r+1), value)).join('')}</row>`
    ).join('') : `<row r="1">${text('A1','Student')}${text('B1','Mark')}${text('C1','Review')}</row>${rows.join('')}`}</sheetData></worksheet>`,
  };
  return zipSync(Object.fromEntries(Object.entries(files).map(([k,v]) => [k,strToU8(v)])));
}

function columnName(index: number): string {
  let result = '';
  for (let n = index + 1; n > 0; n = Math.floor((n - 1) / 26)) result = String.fromCharCode(65 + (n - 1) % 26) + result;
  return result;
}
export const sampleId = (i: number) => String(i+127).padStart(5,'0');
function normalizeMark(mark: string) {
  return mark
    .replace(/[٠-٩]/g, digit => String(digit.charCodeAt(0) - '٠'.charCodeAt(0)))
    .replace(/[۰-۹]/g, digit => String(digit.charCodeAt(0) - '۰'.charCodeAt(0)))
    .replace(/[,٫]/g, '.');
}

export function validMark(mark: string) {
  const normalized = normalizeMark(mark);
  return /^\d{1,2}(\.\d{1,2})?$/.test(normalized) && Number(normalized) <= 20;
}
