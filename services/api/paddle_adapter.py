"""Translate table HTML into review observations without inventing confidence."""
from html.parser import HTMLParser
from html import escape
import re
from scan_marks import NAME_HEADERS, MARK_HEADERS, normalize_header, parse_mark


class TableParser(HTMLParser):
    def __init__(self, *, expand_columns=False):
        super().__init__()
        self.expand_columns = expand_columns
        self.colspan = 1
        self.rows = []
        self.row = None
        self.cell = None
        self.spanned = False

    def handle_starttag(self, tag, attrs):
        if tag == "tr":
            if self.row is not None:
                raise ValueError("Incomplete table row.")
            self.row = []
        elif tag in {"td", "th"}:
            if self.row is None or self.cell is not None:
                raise ValueError("Incomplete table cell.")
            self.colspan = 1
            for key, value in attrs:
                if key == "colspan" and self.expand_columns:
                    if not re.fullmatch(r"[1-9][0-9]?", value or ""):
                        raise ValueError("Invalid column span.")
                    self.colspan = int(value)
                elif key in {"rowspan", "colspan"} and value != "1":
                    self.spanned = True
            if self.expand_columns and len(self.row) + self.colspan > 60:
                raise ValueError("Table exceeds the preview column limit.")
            self.cell = []
        elif tag == "br" and self.cell is not None:
            self.cell.append(" ")

    def handle_data(self, value):
        if self.cell is not None:
            self.cell.append(value)

    def handle_endtag(self, tag):
        if tag in {"td", "th"}:
            if self.cell is None:
                raise ValueError("Incomplete table cell.")
            self.row.append(" ".join("".join(self.cell).split()))
            self.row.extend([""] * (self.colspan - 1))
            self.cell = None
        elif tag == "tr":
            if not self.row or self.cell is not None:
                raise ValueError("Incomplete table row.")
            self.rows.append(self.row)
            self.row = None
        elif tag == "table" and self.row is not None:
            raise ValueError("Incomplete table row.")


def _predicted_tables(value):
    if isinstance(value, dict):
        for key, item in value.items():
            if key == "pred_html":
                yield item
            else:
                yield from _predicted_tables(item)
    elif isinstance(value, list):
        for item in value:
            yield from _predicted_tables(item)


def _vl_tables(value):
    if isinstance(value, dict):
        content = value.get("block_content", "")
        if value.get("block_label") == "table" and isinstance(content, str) and "<table" in content.lower():
            yield content
        elif value.get("block_label") == "table" and isinstance(content, str) and content.startswith(("<fcel>", "<ecel>")):
            yield otsl_to_html(content)
        for item in value.values():
            yield from _vl_tables(item)
    elif isinstance(value, list):
        for item in value:
            yield from _vl_tables(item)


def otsl_to_html(content):
    if any(token in content for token in ("<lcel>", "<ucel>", "<xcel>")):
        raise ValueError("Merged cells require manual review.")
    if not content.rstrip().endswith("<nl>"):
        raise ValueError("Incomplete OTSL table.")
    rows, row, cell = [], [], None
    for part in re.split(r"(<(?:fcel|ecel|nl)>)", content):
        if part in {"<fcel>", "<ecel>"}:
            if cell is not None:
                row.append("".join(cell))
            cell = []
        elif part == "<nl>":
            if cell is not None:
                row.append("".join(cell))
            if not row:
                raise ValueError("Empty OTSL row.")
            rows.append(row)
            row, cell = [], None
        elif cell is not None:
            cell.append(part)
        elif part.strip():
            raise ValueError("Unexpected OTSL content.")
    html_rows = []
    for row in rows:
        cells = ["<td>" + escape(value.strip()) + "</td>" for value in row]
        html_rows.append("<tr>" + "".join(cells) + "</tr>")
    return "<table>" + "".join(html_rows) + "</table>"


def table_html(value):
    primary = list(_predicted_tables(value))
    yield from primary if primary else _vl_tables(value)


def cells_from_result(result):
    """Keep arbitrary table text, including IDs, attendance codes and blanks."""
    tables = list(table_html(result))
    if len(tables) != 1:
        raise ValueError("Expected one table. Crop the photo to a single table.")
    if "</table>" not in tables[0].lower():
        raise ValueError("The model returned an incomplete table. Retake the sheet.")
    parser = TableParser()
    parser.feed(tables[0])
    if parser.spanned:
        raise ValueError("Merged cells require manual review.")
    if not 2 <= len(parser.rows) <= 601:
        raise ValueError("No complete table found in the photo.")
    width = max(map(len, parser.rows))
    if not 1 <= width <= 60 or any(len(row) != width for row in parser.rows):
        raise ValueError("Inconsistent table columns require review.")
    return parser.rows


def observations_from_result(result):
    tables = list(table_html(result))
    if len(tables) != 1:
        raise ValueError("Select one table for review.")
    if "</table>" not in tables[0].lower():
        raise ValueError("The model returned an incomplete table. Review or retake the sheet.")
    parser = TableParser()
    parser.feed(tables[0])
    if parser.spanned or not 2 <= len(parser.rows) <= 601:
        raise ValueError("Merged cells or empty tables require manual review.")
    headers = [normalize_header(value) for value in parser.rows[0]]
    names = [i for i, value in enumerate(headers) if value in NAME_HEADERS]
    marks = [i for i, value in enumerate(headers) if value in MARK_HEADERS]
    if len(names) != 1 or len(marks) != 1:
        raise ValueError("Select the name and assessment columns.")
    results = []
    for number, row in enumerate(parser.rows[1:], start=2):
        if len(row) != len(headers):
            raise ValueError("Inconsistent table columns require review.")
        name, raw = row[names[0]], row[marks[0]]
        results.append({
            "name": name, "raw_mark": raw, "mark": parse_mark(raw), "source_row": number,
            "issues": ["Confirm image and student match"] + (["Blank or unreadable mark"] if not raw else []),
            "name_confidence": None, "mark_confidence": None,
        })
    return results
