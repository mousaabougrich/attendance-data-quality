"""Exercise the unchanged CLI on deterministic variations of one fictional sheet."""
from pathlib import Path
from tempfile import TemporaryDirectory
import subprocess
import sys
import cv2
import numpy as np
from openpyxl import load_workbook
from benchmark_marks import make_image, SAMPLES
from reconcile import reconcile
import os
import argparse
from contextlib import nullcontext


def variants(gray):
    yield "clean", gray
    yield "blur", cv2.GaussianBlur(gray, (15, 15), 3)
    yield "low_resolution", cv2.resize(gray, None, fx=0.28, fy=0.28, interpolation=cv2.INTER_AREA)
    scratched = gray.copy()
    cv2.line(scratched, (590, 145), (858, 304), 40, 3)
    yield "pen_scratch", scratched
    broken = gray.copy()
    broken[252:260, 150:765] = 255
    yield "broken_row_rule", broken
    glare = gray.copy()
    glare[178:242, 695:837] = 255
    yield "obscured_grade", glare
    yield "cropped_edge", gray[:, 110:]


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", type=Path, help="Preserve fixtures and baseline workbooks in a new directory")
    args = parser.parse_args()
    if args.output:
        args.output.mkdir(parents=True, exist_ok=False)
    with (nullcontext(str(args.output)) if args.output else TemporaryDirectory()) as directory:
        root = Path(directory)
        _, lang, headers, truth = SAMPLES[0]
        original = root / "original.jpg"
        make_image(original, headers, truth, False, Path(os.environ["WINDIR"])/"Fonts"/"arial.ttf")
        for case, image in variants(cv2.imread(str(original), cv2.IMREAD_GRAYSCALE)):
            path, output = root / f"{case}.jpg", root / f"{case}.xlsx"
            assert cv2.imwrite(str(path), image)
            run = subprocess.run([sys.executable, str(Path(__file__).with_name("scan_marks.py")),
                                  str(path), str(output), "--language", lang], capture_output=True, text=True)
            if run.returncode:
                print(case, "REJECT", run.stderr.strip())
                continue
            book = load_workbook(output, read_only=True)
            rows = list(book.active.values)[1:]
            book.close()
            roster = [{"id": str(127+i).zfill(5), "name": row[0]} for i, row in enumerate(truth)]
            observations = [{"name": row[0] or "", "mark": row[1], "issues": [row[2]] if row[2] else []}
                            for row in rows]
            reconciled = reconcile(roster, observations, "Smoke test")
            assert len(reconciled["students"]) == len(roster)
            assert all(row["mark"] is None for row in reconciled["students"])
            if case == "broken_row_rule":
                assert len(rows) == len(truth), "Damaged separator dropped a student row"
                assert [row[1] for row in rows] == [14.5, 0, None], "Damaged separator shifted grades"
            exact_names = exact_marks = exact_pairs = silent_errors = 0
            for name, mark, flag, _, source in rows:
                if source not in range(2, 2+len(truth)):
                    silent_errors += int(not flag)
                    continue
                target_name, target_raw = truth[source-2]
                name_ok = name == target_name
                mark_ok = mark == (float(target_raw) if target_raw else None)
                exact_names += name_ok
                exact_marks += mark_ok
                exact_pairs += name_ok and mark_ok
                silent_errors += int(not flag and not (name_ok and mark_ok))
            print(case, f"rows={len(rows)} names={exact_names}/3 marks={exact_marks}/3",
                  f"pairs={exact_pairs}/3 unflagged_wrong_rows={silent_errors}")
            print("  Roster review accounts for all three IDs; name-only assignments require confirmation.")


if __name__ == "__main__":
    main()
