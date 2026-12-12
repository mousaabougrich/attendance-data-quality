const nameHeaders = new Set([
  'student name', 'full name', 'name', 'nom', 'nom complet', 'الاسم', 'الاسم الكامل',
]);

export function findNameHeader(table: string[][]) {
  for (const [row, cells] of table.entries()) {
    const column = cells.findIndex(cell => nameHeaders.has(cell.trim().toLowerCase()));
    if (column >= 0) return {row, column};
  }
  return null;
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
