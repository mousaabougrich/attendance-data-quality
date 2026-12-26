"""Parse complete VL tables while retaining empty cells and horizontal spans."""
import re
from paddle_adapter import TableParser


def parse_otsl(content):
    """Decode table tokens before applying the caller’s shape constraints."""
    if '<ucel>' in content or '<xcel>' in content:
        raise ValueError('Vertically merged cells need review.')
    rows, row, current = [], [], None
    for token in re.split(r'(<(?:fcel|ecel|lcel|nl)>)', content.strip()):
        if token in ('<fcel>', '<ecel>', '<lcel>'):
            if current is not None:
                row.append(current.strip())
            current = ''
        elif token == '<nl>':
            if current is not None:
                row.append(current.strip())
            rows.append(row)
            row, current = [], None
        elif current is not None:
            current += re.sub(r'<br\s*/?>', ' ', token, flags=re.IGNORECASE)
        elif re.search(r'[^\s\ufeff\u200e\u200f\u061c]', token):
            raise ValueError('Unrecognized table output.')
    if row or current is not None:
        raise ValueError('Incomplete table output. Retake the photo.')
    return rows


def parse_table(content):
    # Direction marks outside the table are formatting, never another column.
    # Preserve the original script, digit shapes and order inside every cell.
    if '<table' in content.lower():
        if content.lower().count('<table') != 1:
            raise ValueError('Photograph one table at a time.')
        if '</table>' not in content.lower():
            raise ValueError('Incomplete table. Retake the photo.')
        parser = TableParser(expand_columns=True)
        parser.feed(content)
        parser.close()
        if parser.spanned:
            raise ValueError('Merged HTML cells need review.')
        rows = parser.rows
    else:
        rows = parse_otsl(content)
    if not 2 <= len(rows) <= 601 or not 1 <= len(rows[0]) <= 60:
        raise ValueError('No complete table found within preview limits.')
    if any(len(row) != len(rows[0]) for row in rows):
        raise ValueError('Inconsistent columns need review.')
    return rows
