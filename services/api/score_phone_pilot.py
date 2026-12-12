"""Score labeled phone captures against saved /extract responses, grouped by script."""
import argparse
from collections import Counter, defaultdict
import json
from pathlib import Path
from statistics import median
from math import ceil
from unicodedata import normalize


def distance(a, b):
    previous = list(range(len(b) + 1))
    for i, first in enumerate(a, 1):
        current = [i]
        for j, second in enumerate(b, 1):
            current.append(min(current[-1] + 1, previous[j] + 1,
                               previous[j - 1] + (first != second)))
        previous = current
    return previous[-1]


def score_photo(item, actual):
    expected = item['table']
    header, id_col, name_col = (item[key] for key in ('header', 'id_column', 'name_column'))
    dates = item['date_columns']
    mark = item.get('absence', 'A')
    counts = Counter()

    def read(r, c):
        return actual[r][c] if r < len(actual) and c < len(actual[r]) else ''

    truth = {(r, c) for r in range(header + 1, len(expected))
             for c in dates if expected[r][c] == mark}
    observed = {(r, c) for r, row in enumerate(actual) if r > header
                for c, value in enumerate(row) if value == mark and c not in (id_col, name_col)}
    verified = {(r, c) for r, c in truth & observed
                if read(r, id_col) == expected[r][id_col] and read(header, c) == expected[header][c]}
    counts.update(expected_absences=len(truth), verified_absences=len(verified),
                  missed_cells=len(truth - observed), extra_cells=len(observed - truth),
                  wrong_labels=len((truth & observed) - verified))
    for r in range(header + 1, len(expected)):
        reference = normalize('NFC', expected[r][name_col])
        if not reference:
            continue
        value = normalize('NFC', read(r, name_col))
        counts.update(names=1, exact_names=int(value == reference), characters=len(reference),
                      edits=distance(reference, value))
    return counts


def evaluate(path, split):
    manifest = json.loads(path.read_text(encoding='utf-8-sig'))
    sources = {}
    groups = defaultdict(Counter)
    timings = []
    for item in manifest:
        if sources.setdefault(item['source'], item['split']) != item['split']:
            raise ValueError('A source sheet appears in multiple splits')
        if item['split'] != split:
            continue
        counts = groups[item['script']]
        counts['photos'] += 1
        response = json.loads((path.parent / item['result']).read_text(encoding='utf-8-sig'))
        table = response.get('table') or []
        counts['failures'] += int(not table)
        counts.update(score_photo(item, table))
        timings.extend(item.get('warm_seconds', []))
    if not groups:
        raise ValueError('No photos in selected split')
    for counts in groups.values():
        counts['character_error_rate'] = counts['edits'] / counts['characters'] if counts['characters'] else None
    return {'split': split, 'by_script': dict(groups), 'timed_requests': len(timings),
            'median_warm_seconds': median(timings) if timings else None,
            'p95_warm_seconds': sorted(timings)[ceil(.95 * len(timings)) - 1] if timings else None}


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('manifest', type=Path)
    parser.add_argument('--split', choices=['development', 'validation', 'held-out'], required=True)
    args = parser.parse_args()
    print(json.dumps(evaluate(args.manifest, args.split), indent=2, ensure_ascii=False))
