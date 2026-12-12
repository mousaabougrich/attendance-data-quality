"""One warm, local CUDA VL worker for the development preview."""
import atexit
import base64
from io import BytesIO
import json
from pathlib import Path
import re
import socket
import subprocess
import time
from urllib.error import URLError
from urllib.request import Request, urlopen

from PIL import Image
import psutil
from runtime_policy import acquire_inference_slot
from vl_table import parse_table


class VLEngine:
    def __init__(self):
        if psutil.virtual_memory().available < 2 * 1024**3:
            raise RuntimeError('Free at least 2 GB RAM before starting VL.')
        acquire_inference_slot()
        root = Path(__file__).parent.resolve()
        models = root / 'models/vl-1.8-gguf'
        binary = root / '.tools/b13146/llama-server.exe'
        with socket.socket() as listener:
            listener.bind(('127.0.0.1', 0))
            port = listener.getsockname()[1]
        self.address = f'http://127.0.0.1:{port}'
        self.log_path = root / '.tools/vl-preview.log'
        self.log = self.log_path.open('wb')
        self.process = subprocess.Popen([
            str(binary), '-m', str(models / 'PaddleOCR-VL-1.8-GGUF.gguf'),
            '--mmproj', str(models / 'PaddleOCR-VL-1.8-GGUF-mmproj.gguf'),
            '--host', '127.0.0.1', '--port', str(port), '--n-gpu-layers', 'all',
            '--fit', 'off', '--device', 'CUDA0', '--verbosity', '4',
            '--ctx-size', '4096', '--batch-size', '256', '--ubatch-size', '128',
            '--threads', '2', '--parallel', '1', '--temp', '0', '--alias', 'paddle-vl',
        ], stdout=subprocess.DEVNULL, stderr=self.log, cwd=binary.parent,
            creationflags=getattr(subprocess, 'CREATE_NO_WINDOW', 0))
        atexit.register(self.close)
        try:
            deadline = time.monotonic() + 90
            while time.monotonic() < deadline:
                if self.process.poll() is not None:
                    raise RuntimeError('VL worker exited during startup.')
                try:
                    with urlopen(self.address + '/health', timeout=2) as response:
                        if response.status == 200:
                            break
                except (URLError, TimeoutError):
                    pass
                time.sleep(0.5)
            else:
                raise RuntimeError('VL worker startup timed out.')
            log = self.log_path.read_text(encoding='utf8', errors='replace')
            match = re.search(r'offloaded (\d+)/(\d+) layers to GPU', log)
            if not match or match[1] != match[2]:
                raise RuntimeError('Full CUDA offload was not confirmed.')
        except BaseException:
            self.close()
            raise

    def close(self):
        if self.process.poll() is None:
            self.process.terminate()
            try:
                self.process.wait(timeout=5)
            except subprocess.TimeoutExpired:
                self.process.kill()
                self.process.wait()
        self.log.close()

    def recognize(self, image):
        if self.process.poll() is not None:
            raise RuntimeError('VL worker stopped. Restart the preview.')
        image = image.copy()
        image.thumbnail((1000, 1000))
        buffer = BytesIO()
        image.save(buffer, format='JPEG', quality=93)
        payload = {'model': 'paddle-vl', 'temperature': 0, 'max_tokens': 2500,
                   'messages': [{'role': 'user', 'content': [
                       {'type': 'image_url', 'image_url': {'url': 'data:image/jpeg;base64,' +
                        base64.b64encode(buffer.getvalue()).decode('ascii')}},
                       {'type': 'text', 'text': 'Table Recognition:'}]}]}
        request = Request(self.address + '/v1/chat/completions',
                          data=json.dumps(payload).encode(), headers={'Content-Type': 'application/json'})
        with urlopen(request, timeout=90) as response:
            result = json.load(response)
        choice = result['choices'][0]
        if choice['finish_reason'] != 'stop':
            raise ValueError('The table exceeded the preview output limit. Photograph fewer rows.')
        return parse_table(choice['message']['content'])

    def extract(self, path):
        with Image.open(path) as image:
            table = self.recognize(image.convert('RGB'))
        return {'engine': 'PaddleOCR-VL 1.8 CUDA', 'requires_review': True,
                'rows': [], 'table': table}
