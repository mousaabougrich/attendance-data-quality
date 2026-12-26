import os
import unittest
from unittest.mock import patch
from fastapi.testclient import TestClient
import server
from PIL import UnidentifiedImageError
from PIL import Image
from pathlib import Path
from tempfile import TemporaryDirectory


class EndpointTests(unittest.TestCase):
    def test_health_does_not_load_a_second_model(self):
        with patch.dict(os.environ, {"MOUSAAID_LOCAL_PREVIEW": "1"}), patch.object(server, "pipeline", None):
            with TestClient(server.app) as client:
                self.assertEqual(client.get("/health").status_code, 503)
                with patch.object(server, "pipeline") as worker:
                    worker.process.poll.return_value = None
                    self.assertEqual(client.get("/health").json()["busy"], False)
                    worker.process.poll.return_value = 1
                    self.assertEqual(client.get("/health").status_code, 503)

    def test_format_limit_and_orientation_before_inference(self):
        with TemporaryDirectory() as directory, patch.object(server, "extract_normalized") as model:
            path = Path(directory) / "upload"
            image = Image.new("RGB", (800, 400), "white")
            image.save(path, "GIF")
            with self.assertRaises(ValueError):
                server.extract(path)
            model.assert_not_called()
            exif = Image.Exif()
            exif[274] = 6
            image.save(path, "JPEG", exif=exif)
            with patch.object(server, "prepare", side_effect=lambda im: (im, False)) as prepare:
                model.return_value = {"table": []}
                server.extract(path, "ar")
                self.assertEqual(prepare.call_args.args[0].size, (400, 800))
                self.assertEqual(model.call_args.args[1], "ar")

    def test_large_photo_is_bounded_before_inference(self):
        with TemporaryDirectory() as directory:
            source = Path(directory) / 'phone.jpg'
            sheet = Image.new('RGB', (2250, 3000), 'white')
            from PIL import ImageDraw
            draw = ImageDraw.Draw(sheet)
            for y in range(100, 2900, 80):
                draw.line((100, y, 2100, y), fill='black', width=4)
            sheet.save(source)
            def inspect(normalized, language):
                self.assertNotEqual(normalized, source)
                with Image.open(normalized) as image:
                    self.assertEqual(image.size, (1200, 1600))
                    self.assertEqual(image.mode, 'RGB')
                return {'rows': []}
            with patch.object(server, 'extract_normalized', side_effect=inspect):
                server.extract(source)

    def test_local_preview_and_real_adapter_entry_point(self):
        with patch.dict(os.environ, {"MOUSAAID_LOCAL_PREVIEW": "1"}):
            with TestClient(server.app) as client:
                headers = {}
                self.assertEqual(client.post("/extract", headers=headers, content=b"").status_code, 400)
                with patch.object(server, "extract", return_value={"rows": [{"name": "Lina", "mark": 14.5}], "requires_review": True}):
                    response = client.post("/extract", headers=headers, content=b"fixture")
                    self.assertEqual(response.status_code, 200)
                    self.assertTrue(response.json()["requires_review"])
                    self.assertEqual(client.post("/extract", headers={**headers, "X-OCR-Language": "de"}, content=b"x").status_code, 422)
                with patch.object(server, "extract", side_effect=ValueError("Retake photo")):
                    self.assertEqual(client.post("/extract", headers=headers, content=b"x").status_code, 422)
                with patch.object(server, "extract", side_effect=UnidentifiedImageError()):
                    response = client.post("/extract", content=b"unsupported phone image")
                    self.assertEqual(response.status_code, 422)
                    self.assertIn("JPEG conversion", response.json()["detail"])
                with patch.object(server, 'extract', side_effect=MemoryError()):
                    response = client.post('/extract', content=b'fixture')
                    self.assertEqual(response.status_code, 503)
                    self.assertIn('memory', response.json()['detail'])
