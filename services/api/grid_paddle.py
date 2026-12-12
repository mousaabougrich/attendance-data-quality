"""Use OpenCV cell geometry and Paddle's recognizer on a complete ruled table."""
import base64
import cv2
import numpy as np
from scan_marks import MARK_HEADERS, normalize_header, parse_mark, read_image, straighten, cell_images, read_rows


class GridRecognizer:
    def __init__(self, language="latin"):
        cv2.setNumThreads(2)
        from runtime_policy import require_gpu
        device = require_gpu()
        from paddleocr import TextRecognition
        names = {"latin": "PP-OCRv5_server_rec", "ar": "arabic_PP-OCRv5_mobile_rec"}
        self.model = TextRecognition(model_name=names[language], device=device,
                                     enable_mkldnn=False, cpu_threads=2)
        self.numeric_model = TextRecognition(model_name="PP-OCRv5_server_rec", device=device,
                                            enable_mkldnn=False, cpu_threads=2) if language == "ar" else None

    def extract(self, path):
        width, encoded = cell_images(straighten(read_image(path)))
        inputs = [cv2.imdecode(np.frombuffer(base64.b64decode(value), np.uint8), cv2.IMREAD_COLOR)
                  for value in encoded if value is not None]
        predictions = iter(self.model.predict(input=inputs, batch_size=8)) if inputs else iter([])
        cells = []
        for image in encoded:
            if image is None:
                cells.append({"text": "", "confidence": None})
            else:
                result = next(predictions)
                cells.append({"text": result["rec_text"].strip(), "confidence": result["rec_score"] * 100})
        disagreements = set()
        numeric_evidence = {}
        if self.numeric_model:
            columns = [i for i, cell in enumerate(cells[:width]) if normalize_header(cell["text"]) in MARK_HEADERS]
            if len(columns) == 1:
                indices = [i for i in range(width+columns[0], len(encoded), width) if encoded[i] is not None]
                crops = [cv2.imdecode(np.frombuffer(base64.b64decode(encoded[i]), np.uint8), cv2.IMREAD_COLOR) for i in indices]
                for index, result in zip(indices, self.numeric_model.predict(input=crops, batch_size=8)):
                    old = cells[index]["text"]
                    text = result["rec_text"].strip()
                    source_row = index // width + 1
                    numeric_evidence[source_row] = {"arabic_recognizer": old, "numeric_recognizer": text}
                    if parse_mark(old) is None or parse_mark(old) != parse_mark(text):
                        disagreements.add(index // width + 1)
                    cells[index] = {"text": text, "confidence": result["rec_score"] * 100}
        rows = read_rows(cells, width)
        for row in rows:
            if row["source_row"] in disagreements:
                row["issues"].append("Numeric recognizers disagree")
            if row["source_row"] in numeric_evidence:
                row["numeric_evidence"] = numeric_evidence[row["source_row"]]
        return rows
