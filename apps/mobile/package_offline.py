"""Package an offline Expo release and pinned OCR assets into one signed APK."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import re
import shutil
import subprocess
import tempfile
from zipfile import ZipFile, ZIP_STORED

WEIGHTS = {
    'PaddleOCR-VL-1.8-GGUF.gguf': '01583c92c074f87c87b6b79f40097848fdc79c752eb312dd77dfed4af61414ac',
    'PaddleOCR-VL-1.8-GGUF-mmproj.gguf': '7562bdda11508e21e988791409a01b2e65a7e7dd97d8ecd5baec475ec76ab567',
}


def validate(apk):
    for library in ('libreactnative.so', 'librnllama.so', 'libopencv_java4.so'):
        info = apk.getinfo('lib/arm64-v8a/' + library)
        if info.compress_type == ZIP_STORED or not info.file_size:
            raise ValueError('Expected install-time native library extraction: ' + library)
    config = json.loads(apk.read('assets/app.config'))
    if (config['android']['package'] != 'app.mousaaid.offline'
            or config['extra']['androidOffline'] is not True or config['updates']['enabled']):
        raise ValueError('Expected an offline release')
    if b'asset:///ocr/' not in apk.read('assets/index.android.bundle'):
        raise ValueError('Bundle lacks the automatic model loader')
    if b'paddleocr' not in apk.read('lib/arm64-v8a/librnllama.so').lower():
        raise ValueError('Missing PaddleOCR runtime')


def package(args):
    def run(tool, *params):
        return subprocess.run([str(args.tools / tool), *map(str, params)],
                              check=True, stdout=subprocess.PIPE).stdout

    out = args.output.resolve()
    out.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(dir=out.parent) as temp:
        raw, aligned = Path(temp) / 'raw.apk', Path(temp) / 'aligned.apk'
        with ZipFile(args.base) as base, ZipFile(raw, 'w', allowZip64=False) as dest:
            validate(base)
            for item in base.infolist():
                if re.fullmatch(r'META-INF/([^/]+\.(SF|RSA|DSA|EC)|MANIFEST.MF)', item.filename, re.I):
                    continue
                with base.open(item) as src, dest.open(item, 'w') as target:
                    shutil.copyfileobj(src, target, 2**20)
            for name in WEIGHTS:
                dest.write(args.models / name, 'assets/ocr/' + name, ZIP_STORED)
            dest.write(args.license, 'assets/ocr/PaddleOCR-LICENSE.txt')
            dest.write(Path(__file__).parent / 'node_modules/llama.rn/LICENSE', 'assets/ocr/llama-rn-LICENSE.txt')
        run('zipalign', '-P', 16, 4, raw, aligned)
        raw.unlink()
        signer = args.tools / 'lib/apksigner.jar'
        def sign(*params):
            subprocess.run(['java', '-Xmx512m', '-jar', str(signer), *map(str, params)], check=True)
        sign('sign', '--ks', args.keystore, '--ks-pass', 'file:' + str(args.password_file),
             '--v4-signing-enabled', 'false', aligned)
        sign('verify', '--verbose', '--print-certs', aligned)
        run('zipalign', '-c', '-P', 16, 4, aligned)
        permissions = run('aapt2', 'dump', 'permissions', aligned)
        declared = set(re.findall(rb"uses-permission[^:]*: name='android.permission.([A-Z_]+)'", permissions))
        allowed = {b'CAMERA', b'USE_BIOMETRIC', b'USE_FINGERPRINT', b'VIBRATE'}
        if (b'package: app.mousaaid.offline' not in permissions
                or not {b'CAMERA', b'USE_BIOMETRIC'} <= declared <= allowed):
            raise ValueError(f'Unexpected permissions: {declared}')
        print(permissions.decode())
        with ZipFile(aligned) as apk:
            validate(apk)
            if len(set(apk.namelist())) != len(apk.namelist()):
                raise ValueError('Duplicate APK entries')
            for name, expected in WEIGHTS.items():
                info = apk.getinfo('assets/ocr/' + name)
                with apk.open(info) as f:
                    if info.compress_type != ZIP_STORED or hashlib.file_digest(f, 'sha256').hexdigest() != expected:
                        raise ValueError('Wrong model ' + name)
                print('Verified', name, info.file_size)
        os.replace(aligned, out)
        print(out, out.stat().st_size)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    for key in ('base', 'models', 'license', 'tools', 'keystore', 'password_file', 'output'):
        parser.add_argument('--' + key.replace('_', '-'), required=True, type=Path)
    package(parser.parse_args())
