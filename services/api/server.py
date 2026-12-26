"""Local development OCR endpoint."""
import asyncio
import os
import traceback
from contextlib import asynccontextmanager
from pathlib import Path
from tempfile import TemporaryDirectory
from PIL import Image, ImageOps, UnidentifiedImageError

from fastapi import FastAPI, Header, HTTPException, Request
from starlette.concurrency import run_in_threadpool
from scan_marks import MAX_PIXELS
from document_photo import prepare, PhotoQualityError

@asynccontextmanager
async def lifespan(app):
    try:
        yield
    finally:
        if pipeline is not None:
            pipeline.close()


app = FastAPI(docs_url=None, redoc_url=None, openapi_url=None, lifespan=lifespan)
busy = asyncio.Lock()
pipeline = None


def extract(path, language="en"):
    if path.stat().st_size > 20_000_000:
        raise ValueError("The image exceeds the 20 MB limit.")
    with TemporaryDirectory() as directory:
        normalized = Path(directory) / "normalized.jpg"
        with Image.open(path) as source:
            if source.format not in {"JPEG", "PNG"} or source.width * source.height > MAX_PIXELS:
                raise ValueError("Use a JPEG or PNG within the 24 megapixel limit.")
            # Validate before decoding, then shrink before making RGB and EXIF copies.
            source.thumbnail((1600, 1600))
            image = ImageOps.exif_transpose(source).convert("RGB")
            image, cropped = prepare(image)
            image.save(normalized, "JPEG", quality=95)
        result = extract_normalized(normalized, language)
        return {**result, 'page_cropped': cropped}


def get_engine():
    global pipeline
    if pipeline is None:
        from vl_runtime import VLEngine
        pipeline = VLEngine()
    return pipeline


def extract_normalized(path, language):
    return get_engine().extract(path)


@app.get("/health")
async def health():
    if (os.environ.get("MOUSAAID_LOCAL_PREVIEW") != "1" or pipeline is None
            or pipeline.process.poll() is not None):
        raise HTTPException(503, "GPU worker unavailable.")
    return {"engine": "PaddleOCR-VL 1.8 CUDA", "busy": busy.locked()}


@app.post("/extract")
async def scan(request: Request, x_ocr_language: str = Header(default="en")):
    if os.environ.get("MOUSAAID_LOCAL_PREVIEW") != "1":
        raise HTTPException(503, "Start the local preview launcher.")
    if x_ocr_language not in {"en", "fr", "ar"}:
        raise HTTPException(422, "Choose en, fr or ar for document text.")
    if busy.locked():
        raise HTTPException(429, "Another scan is processing. Retry shortly.")
    async with busy:
        with TemporaryDirectory() as directory:
            image = Path(directory) / "input.jpg"
            size = 0
            with image.open("wb") as output:
                async for chunk in request.stream():
                    size += len(chunk)
                    if size > 20_000_000:
                        raise HTTPException(413, "Image exceeds 20 MB.")
                    output.write(chunk)
            if not size:
                raise HTTPException(400, "Choose a document photo.")
            try:
                result = await run_in_threadpool(extract, image, x_ocr_language)
            except UnidentifiedImageError as error:
                raise HTTPException(422,
                    "The uploaded file is not a readable JPEG or PNG. Reload the updated app, select the photo again and retry JPEG conversion.") from error
            except MemoryError as error:
                raise HTTPException(503, "The PC ran out of OCR memory. Restart the local GPU service before retrying.") from error
            except PhotoQualityError as error:
                raise HTTPException(422, detail={'code': str(error)}) from error
            except ValueError as error:
                raise HTTPException(422, str(error)) from error
            except RuntimeError as error:
                raise HTTPException(503, "GPU service unavailable. Restart the CUDA backend.") from error
            except Exception as error:
                frames = traceback.extract_tb(error.__traceback__)
                print("OCR failure: " + type(error).__name__ + " at " + " > ".join(
                    f"{Path(frame.filename).name}:{frame.lineno}:{frame.name}" for frame in frames
                ), flush=True)
                raise HTTPException(422, "Could not read this image. Retake the photo.") from error
    return result
