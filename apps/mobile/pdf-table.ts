import { findIdColumn, findNameHeader } from './table-review';
import type { Language } from './localization';

function literal(text: string) {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

// Repeat IDs and names on every band, even when identifiers are on the right.
export function pdfTableHtml(table: string[][], language: Language) {
  const name = findNameHeader(table);
  const header = name?.row ?? 0;
  const idColumn = findIdColumn(table[header]);
  const pinned = [idColumn < 0 ? 0 : idColumn];
  if (name && !pinned.includes(name.column)) pinned.push(name.column);
  const rest = table[0].map((_, index) => index).filter(index => !pinned.includes(index));
  const capacity = 8 - pinned.length;
  const bands: string[] = [];
  for (let start = 0; start < Math.max(1, rest.length); start += capacity) {
    const indices = [...pinned, ...rest.slice(start, start + capacity)].sort((a, b) => a - b);
    const cols = indices.map(c => c === name?.column && indices.length > 4 ? '<col style="width:24%">' : '<col>');
    const row = (cells: string[], heading: boolean) => {
      const tag = heading ? 'th' : 'td';
      return '<tr>' + indices.map(c =>
        '<' + tag + ' dir="auto">' + literal(cells[c]) + '</' + tag + '>'
      ).join('') + '</tr>';
    };
    bands.push('<section><table dir="ltr"><colgroup>' + cols.join('') + '</colgroup><thead>' +
      table.slice(0, header + 1).map(r => row(r, true)).join('') +
      '</thead><tbody>' + table.slice(header + 1).map(r => row(r, false)).join('') + '</tbody></table></section>');
  }
  return `<!doctype html><html lang="${language}"><head><meta charset="utf-8"><style>
    @page{size:A4 landscape;margin:12mm}body{font:12px Arial,sans-serif;color:#241b17;margin:0}
    section+section{break-before:page}table{width:100%;border-collapse:collapse;table-layout:fixed}
    th,td{border:1px solid #aaa;padding:5px;text-align:start;unicode-bidi:isolate;white-space:pre-wrap;overflow-wrap:anywhere}
    th{background:#fff0e4}thead{display:table-header-group}tr{break-inside:avoid}
    </style></head><body>${bands.join('')}</body></html>`;
}
