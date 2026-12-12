"""Score raw names and marks on the same ground-truth fixtures for each engine."""
import argparse
import json
from pathlib import Path
from paddle_adapter import TableParser, table_html
from scan_marks import parse_mark

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("predictions", type=Path)
parser.add_argument("--manifest", type=Path)
args = parser.parse_args()
cases = json.loads(args.manifest.read_text(encoding="utf-8")) if args.manifest else [
    {"image": name+".jpg", "names": ["Lina Amrani", "Samir Bennis", "Nora Idrissi"], "marks": [14.5, 0, None]}
    for name in ("clean", "blur", "low_resolution", "pen_scratch", "broken_row_rule", "obscured_grade", "cropped_edge")
]
scores = []
for case in cases:
    stem = Path(case["image"]).stem
    paths = [args.predictions / (stem+suffix) for suffix in ("_res.json", ".json")]
    file = next((path for path in paths if path.exists()), None)
    rows = []
    error = None
    if file:
        result = json.loads(file.read_text(encoding="utf-8"))
        if "rows" in result:
            rows = [(row["name"].strip(), row["raw_mark"].strip()) for row in result["rows"]]
        else:
            tables = list(table_html(result))
            if len(tables) == 1:
                table = TableParser()
                table.feed(tables[0])
                if not table.spanned:
                    rows = [(row[0].strip(), row[1].strip()) for row in table.rows[1:] if len(row) == 2]
            error = result.get("error")
    names = marks = pairs = 0
    for index, (name, value) in enumerate(zip(case["names"], case["marks"])):
        if index >= len(rows):
            continue
        actual_name, raw = rows[index]
        name_ok = actual_name == name
        mark_ok = raw == "" if value is None else parse_mark(raw) == value
        names += name_ok
        marks += mark_ok
        pairs += name_ok and mark_ok
    scores.append({"image": case["image"], "expected_rows": len(case["names"]), "observed_rows": len(rows),
                   "exact_names": names, "exact_marks": marks, "exact_pairs": pairs,
                   "missing_prediction": file is None, "error": error})
print(json.dumps({"cases": scores, "totals": {
    field: sum(case[field] for case in scores) for field in
    ("expected_rows", "observed_rows", "exact_names", "exact_marks", "exact_pairs")
}}, ensure_ascii=True, indent=2))
