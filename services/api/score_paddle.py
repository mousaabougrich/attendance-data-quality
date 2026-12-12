"""Score the clean fictional fixture in a PP-StructureV3 JSON result."""
import argparse
import json
from html.parser import HTMLParser
from pathlib import Path

from benchmark_marks import SAMPLES
from scan_marks import parse_mark


class TableParser(HTMLParser):
    def __init__(self):
        super().__init__()
        self.rows = []
        self.row = []
        self.cell = None

    def handle_starttag(self, tag, attrs):
        if tag == "tr":
            self.row = []
        elif tag in {"td", "th"}:
            self.cell = []

    def handle_data(self, data):
        if self.cell is not None:
            self.cell.append(data)

    def handle_endtag(self, tag):
        if tag in {"td", "th"} and self.cell is not None:
            self.row.append(" ".join("".join(self.cell).split()))
            self.cell = None
        elif tag == "tr" and self.row:
            self.rows.append(self.row)


def html_tables(value):
    if isinstance(value, dict):
        for key, item in value.items():
            if key == "pred_html":
                yield item
            else:
                yield from html_tables(item)
    elif isinstance(value, list):
        for item in value:
            yield from html_tables(item)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("result", type=Path)
    args = parser.parse_args()
    tables = list(html_tables(json.loads(args.result.read_text(encoding="utf-8"))))
    if len(tables) != 1:
        raise ValueError(f"Expected one table, found {len(tables)}")
    table = TableParser()
    table.feed(tables[0])
    expected = SAMPLES[0][3]
    rows = table.rows[1:]
    names = marks = 0
    for observed, (name, mark) in zip(rows, expected):
        names += bool(observed and observed[0] == name)
        if len(observed) >= 2:
            marks += (parse_mark(observed[1]) == float(mark)) if mark else (observed[1].strip() == "")
    print(json.dumps({"expected_rows": 3, "observed_rows": len(rows),
                      "exact_names": names, "exact_marks": marks, "observed": rows}, ensure_ascii=False))


if __name__ == "__main__":
    main()
