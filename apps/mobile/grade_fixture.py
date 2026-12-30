"""Generate fictional phone test input and score a returned grade-only workbook."""
import argparse
from pathlib import Path
import random


def expected():
    rng = random.Random(20261230)
    rows = [[rng.randrange(8,41)/2 for _ in range(13)] for _ in range(25)]
    rows[0][:2] = [12.5, None]
    rows[7][4], rows[24][12] = 0, 16.5
    for r,c in ((5,10),(11,7),(18,4),(23,8)):
        rows[r][c] = None
    return rows


def render(path):
    from PIL import Image, ImageDraw, ImageFont
    image = Image.new('L',(1600,1100),255)
    draw = ImageDraw.Draw(image)
    font = ImageFont.load_default(size=21)
    draw.text((100,28),'Mousaaid   /   Fictional grades   /   25 x 13',font=font,fill=0)
    for i in range(27):
        draw.line((100,80+i*36,1500,80+i*36),fill=0,width=2)
    for j in range(15):
        draw.line((100+j*100,80,100+j*100,1016),fill=0,width=2)
    rows = expected()
    for i in range(26):
        for j in range(14):
            if j == 13:
                label = 'Row' if i == 0 else str(i)
            elif i == 0:
                label = chr(65+j)
            else:
                value = rows[i-1][j]
                label = '' if value is None else f'{value:g}'
            draw.text((150+j*100,98+i*36),label,anchor='mm',fill=0,font=font)
    with path.open('xb') as stream:
        image.save(stream,format='PNG')


def score(sheet):
    if (sheet.max_row,sheet.max_column)!=(25,13):
        raise ValueError('Expected only A1:M25')
    mismatches = []
    for r,row in enumerate(expected(),1):
        for c,value in enumerate(row,1):
            cell = sheet.cell(r,c)
            if cell.value != value or (value is not None and cell.data_type != 'n'):
                mismatches.append(cell.coordinate)
    return mismatches


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    mode = parser.add_mutually_exclusive_group(required=True)
    mode.add_argument('--render',type=Path)
    mode.add_argument('--check',type=Path)
    args = parser.parse_args()
    if args.render:
        render(args.render)
    else:
        from openpyxl import load_workbook
        errors = score(load_workbook(args.check).active)
        print(f'{325-len(errors)}/325 matches',*errors)
        raise SystemExit(int(bool(errors)))
