"""Parse complete VL tables while retaining empty cells and horizontal spans."""
import re
from paddle_adapter import TableParser


def parse_table(content):
    if '<table' in content.lower():
        if content.lower().count('<table') != 1:
            raise ValueError('Photograph one table at a time.')
        if '</table>' not in content.lower():
            raise ValueError('Incomplete table. Retake the photo.')
        parser = TableParser()
        parser.feed(content)
        if parser.spanned:
            raise ValueError('Merged HTML cells need review.')
        rows = parser.rows
    else:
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
                current += token
            elif token.strip():
                raise ValueError('Unrecognized table output.')
        if row or current is not None:
            raise ValueError('Incomplete table output. Retake the photo.')
    if not 2 <= len(rows) <= 601 or not 1 <= len(rows[0]) <= 60:
        raise ValueError('No complete table found within preview limits.')
    if any(len(row) != len(rows[0]) for row in rows):
        raise ValueError('Inconsistent columns need review.')
    return rows
