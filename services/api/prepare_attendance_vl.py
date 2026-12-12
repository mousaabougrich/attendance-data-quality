"""Download and checksum the pinned official VL 1.8 GGUF weights."""
import json
from urllib.request import urlopen
from prepare_vl_gguf import ROOT, download

REPO = 'PaddlePaddle/PaddleOCR-VL-1.8-GGUF'
REVISION = '160d75aebaf1c56c6bd3b8b195e14d2a2b9b52a2'


if __name__ == '__main__':
    directory = ROOT / 'models' / 'vl-1.8-gguf'
    directory.mkdir(parents=True, exist_ok=True)
    with urlopen(f'https://huggingface.co/api/models/{REPO}/revision/{REVISION}?blobs=true', timeout=30) as response:
        metadata = json.load(response)
    files = {}
    for entry in metadata['siblings']:
        name = entry['rfilename']
        if name.endswith('.gguf'):
            checksum = entry['lfs']['sha256']
            download(f'https://huggingface.co/{REPO}/resolve/{REVISION}/{name}', directory / name, checksum)
            files[name] = checksum
    (directory / 'provenance.json').write_text(json.dumps({'repository': REPO, 'revision': REVISION, 'files': files}, indent=2))
