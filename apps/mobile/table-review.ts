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

export function studentHeader(table: string[][]) {
  const row = table.findIndex(cells => findIdColumn(cells) >= 0);
  if (row < 0) throw Error('Missing ID');
  const ids = table[row].flatMap((value,index) => findIdColumn([value]) === 0 ? [index] : []);
  if (ids.length !== 1) throw Error('Ambiguous ID');
  return {row, id:ids[0], name:findNameHeader([table[row]])?.column ?? -1};
}

export function gradeHeader(value:string) {
  return /^(grade|mark|score|note|النقطة|نقطة|فرض|الفرض|devoir|controle)(\d+|sur20)?$/u.test(headerKey(value));
}

export function gradeValue(value:string) {
  const digits = value.trim().replace(/[٠-٩۰-۹]/g, d=>String(d.charCodeAt(0)%16)).replace(/[,٫]/g,'.');
  return /^\d{1,2}(\.\d{1,2})?$/.test(digits) && Number(digits)<=20 ? Number(digits) : null;
}

export function reviewCells(table:string[][], structured=false) {
  const header = findNameHeader(table);
  const start = header?.row ?? Math.max(0,table.findIndex(row=>findIdColumn(row)>=0));
  const issues = new Map<string,'checkName'|'checkId'|'checkGrade'|'checkSymbol'|'splitDigits'>();
  const labels = table[start];
  if(!labels)return issues;
  const id = findIdColumn(labels);
  const counts = new Map<string,number>();
  for(const row of table.slice(start+1)){
    const key=row[id]?.trim();
    if(key)counts.set(key,(counts.get(key)??0)+1);
  }
  const grades=labels.map(gradeHeader);
  const attendance=labels.map(v=>/^\d{1,4}[./-]\d{1,2}|absence|attendance|غياب|حضور|^\d{1,2}\s+[a-z]/i.test(v.trim()));
  table.forEach((row,r)=>{
    if(r<=start || !row.some(v=>v.trim()))return;
    row.forEach((raw,c)=>{
      const v=raw.trim(),key=r+':'+c;
      const unclear=/[?؟�]|\.{2,}/.test(v);
      if(c===id && (unclear || !v || counts.get(v)!==1 || /\s/.test(v))) issues.set(key,'checkId');
      else if(c===header?.column && (unclear || v.length<2 || /[\d٠-٩۰-۹]/.test(v))) issues.set(key,'checkName');
      else if(hasSplitDigits(v)) issues.set(key,'splitDigits');
      else if(grades[c] && (gradeValue(v)===null || (structured && row[2]))) issues.set(key,'checkGrade');
      else if(unclear || (attendance[c] && v && !/^(a|b|x|غ|abs\.?|غائب|\/|✓|\+|absent|×)$/i.test(v))) issues.set(key,'checkSymbol');
    });
  });
  return issues;
}
