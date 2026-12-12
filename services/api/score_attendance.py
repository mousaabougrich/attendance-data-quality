"""Score the screenshot diagnostic using visually transcribed row/date labels."""
import argparse
import json
import re
from collections import defaultdict
from pathlib import Path

REFERENCE = Path(__file__).parent / 'artifacts' / 'attendance-input' / 'truth.json'


def vl_attendance_table(raw):
    """Expand horizontal title spans for scoring, preserving all data cells."""
    if raw.get('finish_reason') != 'stop':
        raise ValueError('VL generation is incomplete.')
    content = raw['parsing_res_list'][0]['block_content']
    if any(token in content for token in ('<ucel>', '<xcel>')):
        raise ValueError('Vertical spans require separate review.')
    rows, row, current = [], [], None
    for token in re.split(r'(<(?:fcel|ecel|lcel|nl)>)', content):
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
            raise ValueError('Unexpected OTSL content.')
    if row or current is not None:
        raise ValueError('Unterminated OTSL row.')
    if len(rows) == 28 and re.sub(r'[^a-z]', '', rows[1][0].lower()) == 'slno':
        if any(rows[0][1:]):
            raise ValueError('Expected a spanning title above the header.')
        rows = rows[1:]
    return rows


def assign_by_grid(raw, image):
    import cv2
    import numpy as np
    from ruled_table import _rules
    gray = cv2.imread(str(image), cv2.IMREAD_GRAYSCALE)
    scale = 1600 / max(gray.shape)
    gray = cv2.resize(gray, None, fx=scale, fy=scale, interpolation=cv2.INTER_CUBIC)
    horizontal, vertical = _rules(gray, True), _rules(gray, False)
    cells = defaultdict(list)
    for polygon, text in zip(raw['rec_polys'], raw['rec_texts'], strict=True):
        x, y = np.mean(polygon, axis=0) * scale
        r = sum(y >= a*x+b for a,b in horizontal) - 1
        c = sum(x >= a*y+b for a,b in vertical) - 1
        cells[r,c].append((y,x,text))
    return [[' '.join(t for _,_,t in sorted(cells[r,c])) for c in range(len(vertical)-1)]
            for r in range(len(horizontal)-1)]


def score(table):
    if len(table) != 27 or any(len(row) != 8 for row in table):
        return {'status':'unaligned table', 'rows':len(table)}
    reference = json.loads(REFERENCE.read_text(encoding='utf-8-sig'))
    truth = {(int(r), c) for r, cols in reference['absences'].items() for c in cols}
    pred = {(r,c) for r in range(1,27) for c in range(1,6)
            if table[r][2+c].strip().upper() == 'A'}
    normalize = lambda text: re.sub(r'[^a-z0-9]', '', text.lower())
    verified = {(r,c) for r,c in pred & truth
                if normalize(table[r][1]) == normalize(reference['student_ids'][r-1])
                and reference['dates'][c-1] in normalize(table[0][2+c])}
    return {'expected':len(truth),'correct_positions':len(pred & truth),
            'correct_with_id_and_date':len(verified),'missed':sorted(truth-pred),
            'unexpected':sorted(pred-truth), 'unverified_labels':sorted((pred&truth)-verified),
            'other_nonblank':[(r,c) for r in range(1,27) for c in range(1,6)
                              if table[r][2+c].strip().upper() not in ('','A')]}


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('result', type=Path)
    parser.add_argument('--grid-image', type=Path)
    args = parser.parse_args()
    raw = json.loads(args.result.read_text(encoding='utf-8-sig'))
    if args.grid_image:
        table = assign_by_grid(raw, args.grid_image)
    elif 'table' in raw:
        table = raw['table']
    elif raw.get('finish_reason'):
        table = vl_attendance_table(raw)
    else:
        from paddle_adapter import cells_from_result
        table = cells_from_result(raw)
    print(json.dumps(score(table),indent=2))
