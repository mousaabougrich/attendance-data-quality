import unittest
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from document_photo import prepare, PhotoQualityError


class DocumentPhotos(unittest.TestCase):
    def test_perspective_and_original(self):
        photo = Image.new('RGB', (600, 600), '#333333')
        draw = ImageDraw.Draw(photo)
        draw.polygon([(110, 90), (460, 60), (500, 500), (80, 540)], fill='white')
        draw.rectangle((160, 150, 190, 180), fill='red')
        draw.rectangle((365, 390, 390, 415), fill='blue')
        page, cropped = prepare(photo)
        self.assertTrue(cropped)
        self.assertLess(page.width, photo.width)
        self.assertGreater(page.height, page.width)
        pixels = np.asarray(page)
        self.assertGreater((pixels[:220, :210, 0] > pixels[:220, :210, 2]).sum(), 100)
        self.assertGreater((pixels[220:, 210:, 2] > pixels[220:, 210:, 0]).sum(), 100)
        self.assertFalse(prepare(page)[1])

    def test_quality_and_uncertain_boundary(self):
        sheet = Image.new('RGB', (800, 800), 'white')
        draw = ImageDraw.Draw(sheet)
        for y in range(70, 730, 30):
            draw.line((70, y, 720, y), fill='black', width=3)
        self.assertFalse(prepare(sheet)[1])
        for image, code in [(sheet.filter(ImageFilter.GaussianBlur(7)), 'photo_blur'),
                            (Image.new('RGB', (600, 600), '#eeeeee'), 'photo_contrast'),
                            (sheet.resize((75, 75)), 'photo_small')]:
            with self.assertRaisesRegex(PhotoQualityError, code):
                prepare(image)
