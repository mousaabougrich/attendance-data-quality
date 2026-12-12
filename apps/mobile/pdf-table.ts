import { findNameHeader } from './table-review';
import type { Language } from './localization';

function literal(text: string) {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

// Split wide sheets across pages; repeat column one so rows can be followed.
export function pdfTableHtml(table: string[][], language: Language) {
  const header = findNameHeader(table)?.row ?? 0;
  const columns = table[0].length;
  const bands: string[] = [];
  for (let start = 1; start < Math.max(columns, 2); start += 7) {
    const indices = [0];
    for (let c = start; c < Math.min(columns, start + 7); c++) indices.push(c);
    const row = (cells: string[], heading: boolean) => {
      const tag = heading ? 'th' : 'td';
      return '<tr>' + indices.map(c =>
        '<' + tag + ' dir="auto">' + literal(cells[c]) + '</' + tag + '>'
      ).join('') + '</tr>';
    };
    bands.push('<section><table><thead>' + table.slice(0, header + 1).map(r => row(r, true)).join('') +
      '</thead><tbody>' + table.slice(header + 1).map(r => row(r, false)).join('') + '</tbody></table></section>');
  }
  return `<!doctype html><html lang="${language}"><head><meta charset="utf-8"><style>
    @page{size:A4 landscape;margin:12mm}body{font:12px Arial,sans-serif;color:#241b17;margin:0}
    section+section{break-before:page}table{width:100%;border-collapse:collapse;table-layout:fixed}
    th,td{border:1px solid #aaa;padding:5px;text-align:start;white-space:pre-wrap;overflow-wrap:anywhere}
    th{background:#fff0e4}thead{display:table-header-group}tr{break-inside:avoid}
    </style></head><body>${bands.join('')}</body></html>`;
}
