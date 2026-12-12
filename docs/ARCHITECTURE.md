# Architecture

## Recommendation

Use a React Native mobile app and a separately deployable local Python inference API.

```text
Camera / gallery
      |
      v
React Native capture + quality checks
      |
      | HTTPS (image + locale + request id)
      v
FastAPI job API ---> object storage (original and normalized image)
      |
      v
OpenCV preprocessing
      |
      v
Table pipeline adapter
  - primary: PP-StructureV3
  - benchmark challenger: PaddleOCR-VL
      |
      v
Canonical table JSON ---> review UI ---> XLSX exporter
      |
      v
SQLite metadata + short-lived image and result files
```

The canonical table JSON is the product boundary. OCR engines return their own shapes; an adapter converts each result into cells, row/column spans, confidence, and source coordinates. The app and exporter never depend directly on PaddleOCR classes.

## Why not run the full model in the app first?

Table extraction is more than OCR. It combines document rectification, table detection, structure recognition, and text recognition. Server-side inference gives the first version:

- consistent model behavior across phones;
- smaller app downloads and memory usage;
- faster model updates;
- centralized quality telemetry; and
- the ability to use GPU batching.

On-device capture checks should still reject blur, glare, severe perspective, and a table that is too small. A later offline mode can use a compact OCR model, but it should implement the same canonical contract.

## Components

### Mobile client

- TypeScript with React Native and Expo for Android and iOS.
- Feature-first MVVM modules: `capture`, `review`, `exports`, `history`, `settings`.
- The camera screen owns framing and quality feedback, not OCR business rules.
- Images are resized and compressed off the UI thread. Uploads are resumable and cancellable.
- The table review screen virtualizes cells and highlights only uncertain values.

### API and job orchestration

- FastAPI validates requests, authenticates users, creates idempotent jobs, and exposes progress.
- Start with an in-process worker for the benchmark. Move inference to a separate worker queue before public launch.
- A job is immutable with respect to the source image. Corrections create a new result revision.
- Return `202 Accepted` for inference jobs; polling is sufficient initially. WebSockets are unnecessary for the MVP.

### Image pipeline

1. Decode with strict pixel and file-size limits.
2. Correct orientation from EXIF.
3. Detect document/table boundary.
4. Apply perspective correction.
5. Normalize contrast and lighting conservatively.
6. Run table structure recognition and OCR.
7. Reconcile OCR boxes with table cells.
8. Apply locale-aware type suggestions without changing the raw recognized value.

OpenCV handles deterministic geometry and preprocessing. It does not replace the recognition model.

### Table model

Every extracted cell stores:

- `row`, `column`, `row_span`, and `column_span`;
- raw and normalized text;
- optional inferred value and type;
- OCR and structure confidence separately;
- bounding polygon in normalized image coordinates; and
- warnings that the review UI can explain.

Formulas should be exported as text in the first release. Guessing a formula from a photograph can silently produce a plausible but incorrect workbook.

### Excel export

Generate `.xlsx` in the Python service with `openpyxl`. Preserve merged cells, basic alignment, numeric types that pass validation, and an optional second sheet containing extraction metadata. Never execute recognized formulas or macros.

## Performance targets for the MVP

Targets must be measured on the benchmark set, not assumed:

- camera feedback: under 100 ms per sampled preview frame;
- API acknowledgement: under 300 ms excluding upload;
- p50 extraction: under 4 seconds on the selected production GPU;
- p95 extraction: under 10 seconds for one table page;
- review screen: 60 fps for a 1,000-cell table;
- crash-free mobile sessions: at least 99.5%.

## Privacy and security baseline

- TLS for all uploads and downloads.
- Signed, short-lived artifact URLs.
- Per-user authorization on every job.
- Delete source images automatically after a configurable short retention period.
- Do not use customer documents for training without explicit opt-in.
- Strip EXIF location data before persistence.
- Apply decompression-bomb, MIME, dimension, and rate limits.
- Record model version and pipeline version with every result for reproducibility.

## Scaling path

Start with one API process and one inference worker. Scale the stateless API independently from GPU workers. Batch only compatible model requests, keep models warm, and cache downloaded weights in the deployment image or attached volume. Do not introduce microservices until profiling shows an operational reason.
