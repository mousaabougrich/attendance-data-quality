"""Save raw OCR evidence for the existing local screenshot diagnostic only."""
import json
import os
from pathlib import Path

root=Path(__file__).parent.resolve()
os.environ['PADDLE_PDX_CACHE_HOME']=str(root/'models/paddlex')
os.environ['PADDLE_PDX_DISABLE_MODEL_SOURCE_CHECK']='True'
from runtime_policy import require_gpu
from paddleocr import PaddleOCR
model=PaddleOCR(device=require_gpu(),enable_mkldnn=False,cpu_threads=2,
    text_det_limit_side_len=960,text_det_limit_type='max',text_recognition_batch_size=1,
    text_detection_model_name='PP-OCRv5_server_det',text_recognition_model_name='PP-OCRv5_server_rec',
    use_doc_orientation_classify=False,use_doc_unwarping=False,
    use_textline_orientation=False)
directory=root/'artifacts/geometry-raw'
directory.mkdir(exist_ok=True)
for result in model.predict(input=str(root/'artifacts/attendance-input/sheet.jpg')):
    result.save_to_json(save_path=str(directory))
print('Raw geometric OCR diagnostic saved.',flush=True)

