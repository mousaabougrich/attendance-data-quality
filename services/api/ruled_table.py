"""Recover ruled cells from their image coordinates, independently of generated HTML."""
import cv2
import numpy as np


def _rules(gray, horizontal):
    height, width = gray.shape
    segments = cv2.createLineSegmentDetector().detect(gray)[0]
    if segments is None:
        raise ValueError('No table rules found.')
    candidates = []
    # OpenCV 4 returns N×1×4 segments and OpenCV 5 returns N×4.
    for x1, y1, x2, y2 in segments.reshape(-1, 4):
        if not horizontal:
            x1, y1, x2, y2 = y1, x1, y2, x2
        dx, dy = float(x2-x1), float(y2-y1)
        if abs(dx) < (width if horizontal else height) * 0.02 or abs(dy) > abs(dx)*0.08:
            continue
        candidates.append((float((x1+x2)/2), float((y1+y2)/2), dy/dx, abs(dx), (x1,y1,x2,y2)))
    if not candidates:
        raise ValueError('No continuous table rules found.')
    slope = float(np.median([item[2] for item in candidates]))
    center = (width if horizontal else height)/2
    positioned = sorted((y-slope*(x-center), length, points) for x,y,s,length,points in candidates)
    groups = []
    # A printed rule has two detected edges even on a small crop. Keep the
    # floor below half the minimum accepted cell width (10 pixels).
    tolerance = max(4.0, min(width, height) * 0.009)
    for item in positioned:
        if not groups or item[0]-groups[-1][-1][0] > tolerance:
            groups.append([])
        groups[-1].append(item)
    rules = []
    dimension = height if horizontal else width
    for group in groups:
        if sum(item[1] for item in group) < (width if horizontal else height)*0.55:
            continue
        position = np.average([item[0] for item in group],weights=[item[1] for item in group])
        if position < dimension*0.012 or position > dimension*0.988:
            continue  # Ignore a photographed screen/page border at the image edge.
        points = np.array([[x1,y1] for _,_,(x1,y1,x2,y2) in group] +
                          [[x2,y2] for _,_,(x1,y1,x2,y2) in group],dtype=np.float32)
        vx,vy,x,y = cv2.fitLine(points,cv2.DIST_L1,0,0.01,0.01).ravel()
        a=float(vy/vx)
        rules.append((a,float(y-a*x)))
    return rules


def _intersection(horizontal, vertical):
    a,b = horizontal  # y = a*x+b
    c,d = vertical    # x = c*y+d
    x=(c*b+d)/(1-c*a)
    return x,a*x+b


def cell_line_images(path):
    cv2.setNumThreads(2)
    gray=cv2.imread(str(path),cv2.IMREAD_GRAYSCALE)
    if gray is None:
        raise ValueError('Unreadable image.')
    horizontal,vertical=_rules(gray,True),_rules(gray,False)
    if not 3 <= len(horizontal) <= 602 or not 3 <= len(vertical) <= 61:
        raise ValueError('A complete ruled table could not be located.')
    if (len(horizontal)-1)*(len(vertical)-1)>3000:
        raise ValueError('Table is too large for this local preview.')
    # Crossings and collapsed cells indicate unreliable geometry, never sort text to repair it.
    cells=[]
    for top,bottom in zip(horizontal,horizontal[1:]):
        row=[]
        for left,right in zip(vertical,vertical[1:]):
            quad=np.float32([_intersection(top,left),_intersection(top,right),
                             _intersection(bottom,right),_intersection(bottom,left)])
            w=round(min(np.linalg.norm(quad[1]-quad[0]),np.linalg.norm(quad[2]-quad[3])))
            h=round(min(np.linalg.norm(quad[3]-quad[0]),np.linalg.norm(quad[2]-quad[1])))
            if min(w,h)<10 or not cv2.isContourConvex(quad.reshape(-1,1,2)):
                raise ValueError('Table grid is ambiguous; review the photo.')
            transform=cv2.getPerspectiveTransform(quad,np.float32([[0,0],[w-1,0],[w-1,h-1],[0,h-1]]))
            cell=cv2.warpPerspective(gray,transform,(w,h),borderValue=255)
            pad=max(2,round(min(w,h)*0.10))
            cell=cell[pad:-pad,pad:-pad]
            background=cv2.GaussianBlur(cell,(0,0),max(8,cell.shape[0]*0.65))
            normalized=cv2.divide(cell,background,scale=255)
            _,ink=cv2.threshold(normalized,200,255,cv2.THRESH_BINARY_INV)
            borders=cv2.morphologyEx(ink,cv2.MORPH_OPEN,cv2.getStructuringElement(
                cv2.MORPH_RECT,(max(15,round(cell.shape[1]*0.4)),1)))
            borders|=cv2.morphologyEx(ink,cv2.MORPH_OPEN,cv2.getStructuringElement(
                cv2.MORPH_RECT,(1,max(15,round(cell.shape[0]*0.7)))))
            ink=cv2.subtract(ink,cv2.dilate(borders,np.ones((3,3),np.uint8)))
            active=np.flatnonzero(np.count_nonzero(ink,axis=1)>max(1,cell.shape[1]*0.01))
            runs = np.split(active, np.flatnonzero(np.diff(active) > 2) + 1)
            lines=[]
            for run in runs:
                if len(run)<2:
                    continue
                band=ink[run[0]:run[-1]+1]
                x,y,bw,bh=cv2.boundingRect(band)
                if bw*bh<4:
                    continue
                crop=normalized[max(0,run[0]+y-3):run[0]+y+bh+3,max(0,x-3):x+bw+3]
                crop=cv2.copyMakeBorder(crop,6,6,6,6,cv2.BORDER_CONSTANT,value=255)
                lines.append(cv2.cvtColor(crop,cv2.COLOR_GRAY2BGR))
            row.append(lines)
        cells.append(row)
    return cells


class RuledTableRecognizer:
    def __init__(self):
        from runtime_policy import require_gpu
        from paddleocr import TextRecognition
        self.model=TextRecognition(model_name='PP-OCRv5_server_rec',device=require_gpu(),
                                   enable_mkldnn=False,cpu_threads=2)

    def extract(self,cells):
        table=[['' for _ in row] for row in cells]
        refs=[(r,c,image) for r,row in enumerate(cells) for c,lines in enumerate(row) for image in lines]
        scores={}
        for (r,c,_),prediction in zip(refs,self.model.predict(input=[item[2] for item in refs],batch_size=1)):
            text=prediction['rec_text'].strip()
            table[r][c]=(' '.join([table[r][c],text])).strip()
            scores.setdefault((r,c),[]).append(float(prediction['rec_score']))
        if not any(any(row) for row in table):
            raise ValueError('No text could be read in the table cells.')
        return {'engine':'OpenCV ruled geometry + PaddleOCR GPU cell recognition',
                'requires_review':True,'rows':[],'table':table,
                'low_confidence_cells':[[r+1,c+1] for (r,c),values in scores.items() if min(values)<0.85]}
