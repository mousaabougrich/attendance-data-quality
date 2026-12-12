// Paddle's table-recognition prompt returns OTSL. Empty cells retain their positions.
export function parseOfflineTable(output: string): string[][] {
  const table: string[][] = [];
  let row: string[] = [];
  let cell: string | null = null;
  for (const token of output.trim().split(/(<(?:fcel|ecel|lcel|nl)>)/)) {
    if (['<fcel>', '<ecel>', '<lcel>'].includes(token)) {
      if (cell !== null) row.push(cell.trim());
      cell = '';
    } else if (token === '<nl>') {
      if (cell === null) throw Error('Incomplete row');
      row.push(cell.trim());
      if (row.length > 60 || (table.length && row.length !== table[0].length)) throw Error('Column mismatch');
      table.push(row);
      row = [];
      cell = null;
    } else if (/<(?:ucel|xcel)>/.test(token)) {
      throw Error('Unsupported vertical span');
    } else if (cell !== null) {
      cell += token;
    } else if (token.trim()) {
      throw Error('Unexpected table output');
    }
  }
  if (cell !== null || table.length < 2 || table.length > 601) throw Error('Incomplete table');
  return table;
}
