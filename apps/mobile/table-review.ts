// Normalize only for comparison. The photographed labels stay unchanged in the file.
function headerKey(value: string) {
  return value.normalize('NFKD').toLowerCase()
    .replaceAll('\u0640', '')
    .replace(/[\u0300-\u036f\u064b-\u065f\u0670]/g, '')
    .replace(/[\s.,:،'’&()/\\_\-\u200c-\u200f\u202a-\u202e\u2066-\u2069]+/g, '');
}

const nameHeaders = new Set([
  'student', 'student name', 'student’s name', 'student full name', 'full name', 'name', 'pupil name',
  'élève', 'nom', 'nom complet', 'nom et prénom', 'nom et prénoms', 'nom prénom',
  'prénom et nom', 'nom de l’élève', 'nom complet de l’élève', 'noms et prénoms',
  'التلميذ', 'اسم التلميذ', 'اسم التلميذة', 'الاسم', 'الاسم الكامل', 'الاسم والنسب',
  'النسب والاسم', 'الاسم واللقب', 'الاسم العائلي والشخصي', 'الاسم الشخصي والعائلي',
  'اسم المتعلم', 'اسم الطالب', 'الاسم الكامل للتلميذ',
].map(headerKey));

export function directionOf(value: string, fallback: 'rtl' | 'ltr' = 'ltr') {
  const first = value.match(/[A-Za-zÀ-ÖØ-öø-ÿŒœ\u0621-\u063a\u0641-\u064a\u0671-\u06d3\ufb50-\ufdff\ufe70-\ufefc]/)?.[0];
  if (first) return first.charCodeAt(0) >= 0x621 ? 'rtl' : 'ltr';
  return /[0-9٠-٩۰-۹]/.test(value) ? 'ltr' : fallback;
}

export function findNameHeader(table: string[][]) {
  for (const [row, cells] of table.entries()) {
    const column = cells.findIndex(cell => nameHeaders.has(headerKey(cell)));
    if (column >= 0) return {row, column};
  }
  return null;
}

const idHeaders = new Set([
  'id', 'student id', 'roll no', 'roll number', 'massar id', 'code', 'code massar',
  'matricule', 'رمز مسار', 'رقم مسار', 'رقم التلميذ', 'الرقم الوطني',
].map(headerKey));

export function findIdColumn(headers: string[]) {
  return headers.findIndex(value => idHeaders.has(headerKey(value)));
}

export type CellEdit = {row: number; column: number; value: string};

// OCR can split a handwritten grade such as 14.5 into "1 4.5".
// Preserve the original value: only the teacher can confirm the intended digits.
export function hasSplitDigits(value: string) {
  return /^[0-9٠-٩۰-۹.,٫\s]+$/.test(value) &&
    /[0-9٠-٩۰-۹]\s+[0-9٠-٩۰-۹]/.test(value);
}

export function applyCellEdit(table: string[][], {row, column, value}: CellEdit) {
  if (typeof table[row]?.[column] !== 'string') throw Error('Invalid cell');
  const updated = table.slice();
  updated[row] = table[row].slice();
  updated[row][column] = value;
  return updated;
}

export function applyNameEdits(table: string[][], edits: Record<number, string>) {
  const header = findNameHeader(table);
  if (!header) return table;
  return table.map((row, index) => {
    if (index <= header.row || !Object.hasOwn(edits, index)) return row;
    const copy = row.slice();
    copy[header.column] = edits[index];
    return copy;
  });
}
