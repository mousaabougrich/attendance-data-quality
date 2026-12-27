# Inference API

## Local grade grid experiment

Use OpenCV 4.10 with HOGDescriptor to reproduce the primary handwriting score. Builds without it use different gradient features. Refit and validate in the same environment.

For an optional second reading, construct `grade_handwriting.HandwritingCheck(cells, labels)` from 34 × 108 grayscale crops with reviewed numeric labels, using only authorized local examples. Call `grade_handwriting.review_page(gray, table, model)` on an independent page and its scan_context table. It returns Reading objects with original, candidate and disagreement. Keep both values for teacher review. Never silently apply a suggestion. A missing value or agreement cannot establish correctness. Keep derived features private and discard the model after use. Run `python -B -m unittest test_grade_handwriting test_grade_grid test_vl_table`. See the [local evaluation](../../docs/models/grade-handwriting-v2/README.md).

For the [five-row diagnostic](../../docs/models/grade-grid-v1/README.md), use `grade_grid.scan_context(gray, infer)` with a callback returning parsed `rows` and `stop` for the table prompt. The function checks synthetic row and column labels in order and rejects unverified blocks. It supports multiples of five rows and up to 13 columns. A passing layout check cannot verify handwriting.

Run `python -B -m unittest test_grade_grid test_vl_table` here with OpenCV, NumPy and Pillow. The experimental `grade_grid.scan_vl(gray, infer)` accepts an upright, grayscale uint8 page and a local callback taking (RGB PIL image, token limit, prompt) and returning a dictionary with `text` and `stop` (finish reason). It uses the OCR prompt on one perspective-corrected cell per call. Keep the GPU worker warm and disable request logging. The existing phone endpoint is unchanged.

The default layout requires a continuous band of 26 rows including one header and 14 columns including one trailing field. The returned 25 × 13 matrix follows physical top-to-bottom, left-to-right positions. Adjust Layout only for a verified template. No automatic orientation or student identification is performed. Check the detected corners and row identity before use. A missing or ambiguous band raises ValueError. A rejected, truncated or empty answer yields None for review. Plausible numbers can still be wrong. Never treat None as zero or a confirmed blank.

Run `python -m unittest test_scan_pipeline test_attendance_scoring` here with the CPU requirements to exercise synthetic ruled grids, OCR disagreements, XLSX output and student/date scoring. These tests use simulated OCR responses. The attendance benchmark now shares its OTSL decoder with the preview.

The isolated attendance comparison is recorded in [the VL 1.8 model card](../../docs/models/paddle-vl18/README.md). `prepare_attendance_vl.py` downloads pinned, checksummed official weights. `attendance_ocr_probe.py` saves full-page OCR text and geometry. `score_attendance.py` scores the screenshot's manually labeled absences by position and by recognized ID/date. `gguf_probe.py` accepts `--models` and `--max-tokens` to compare model versions without changing the app. The local phone endpoint uses the VL candidate.

## Experimental phone connection

The default preview now uses one persistent PaddleOCR-VL 1.8 GGUF CUDA worker, for all three interface languages. Start with `.\.venv-paddle\Scripts\python.exe start_backend.py --lan`. The worker binds a private loopback port, verifies full GPU offload and retains the model between scans. The public local-development endpoint remains port 8082. The old PP-Structure/Arabic-grid engines are no longer selected by the phone endpoint. VL caps the image longest side at 1000 pixels and rejects truncated output. The API retains the complete table including horizontal title spans. Vertical spans require review. No pairing token is required.

The live endpoint retained all 37 attendance-to-ID/date associations on the screenshot diagnostic. This is one sheet. Names remain imperfect. A higher-detail ID/name crop was tested, with mixed spelling changes, so automatic name replacement was not enabled. The phone provides editable student names, saved into the workbook on confirmation or sharing. Generated data and original phone photos still need device testing.

The endpoint processes one image at a time with a warm model. It validates the image, limits uploads to 20 MB and returns 429 while another scan runs. Temporary server files are removed after the request. Local HTTP is for fictional-sheet testing. Use HTTPS before sending student data. This is an experimental synchronous service, with SQLite jobs, roster review integration and Massar template export still pending.

In the earlier PP-Structure experiment, the actual inference file is EXIF-corrected RGB JPEG with a maximum side of 1600 pixels. Text detection explicitly uses a maximum side of 960 and recognition batch size 1. Previously `read_image` resized a validation array that was discarded, while Paddle received the full phone photo. Its default minimum-side detector setting could further enlarge input. Memory exhaustion now returns a specific HTTP 503 rather than the generic retake-photo error. Smaller processing dimensions may affect tiny-text accuracy and require evaluation.

The Latin pipeline returns `table` as a rectangular string matrix for a single unmerged table (up to 601 rows and 60 columns). This supports attendance and other tables without requiring name/mark headers. Existing `rows` observations are also returned when name/mark mapping is possible. The phone prioritizes full-table export, preserving headers, cell text and empty cells. OCR content still requires manual checking. Unexpected failures log exception type and stack locations only, excluding exception messages and recognized content. An undecodable upload now has a specific JPEG preparation error; it must not be described as an OCR quality failure.

Run `.\.venv-paddle\Scripts\python.exe -m unittest test_server test_document_photo test_vl_table test_paddle_adapter test_runtime_policy test_reconcile -v` for local regressions. With the preview running, GET `/health` on port 8082 returns the engine name and busy flag or HTTP 503 if the worker is absent. Run `.\.venv-paddle\Scripts\python.exe smoke_backend.py` to send three generated English, French and Arabic JPEGs to that worker. It uses the local Windows Arial font, arabic-reshaper and python-bidi. Compare the exact cells in the ignored `artifacts/multilingual-preview` directory. A mismatch returns a nonzero exit code. Keep the preview limited to trusted Wi-Fi and fictional data.

## Run the local mark-sheet converter

For roster reconciliation, add `--roster fixtures/roster.example.json --assessment "Exam 1"` to the scan command. The adjacent `.review.json` file contains every roster ID, unresolved observations and match states. The XLSX is raw OCR evidence. Only the review report associates observations with roster IDs. Name-only matches and fuzzy suggestions require confirmation. A recognized ID plus matching name can yield a candidate grade, which still requires teacher confirmation. This report is an intermediate review format.

For the PaddleOCR experiment, use an isolated Python 3.12 environment and install `requirements-paddle.txt`. The `paddle_probe.py IMAGE NEW_OUTPUT_DIRECTORY` command saves raw PP-StructureV3 JSON and Markdown for comparison. Model weights download on first run. This experiment still needs its result adapter and common scorecard before it can replace the baseline.

Run `.\.venv\Scripts\python.exe -m unittest test_reconcile -v` for roster regressions and `.\.venv\Scripts\python.exe stress_marks.py` for damaged-image checks. The latter reproduces the dropped-row failure and checks that the reconciliation report accounts for all expected IDs.

The first baseline uses OpenCV to straighten the grid, Tesseract to read each cell and an Excel writer to create a review workbook. With Python 3.14 and Node.js installed, run these commands from this directory on Windows.

```powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
npm ci --ignore-scripts
.\.venv\Scripts\python.exe scan_marks.py .\photo.jpg .\marks.xlsx --language fra
```

Use `eng`, `fra`, or `ara` to select OCR weights. Images are processed locally after dependency installation. Input must be a JPEG or PNG of a single complete ruled table with one header row, a printed name column and one mark column out of 20. Names can be before or after marks. For example, use `Student name` and `Mark` or `Nom complet` and `Note`. Handwriting, unruled tables, mixed scripts and Massar template exports have not been validated. Apply human review before relying on any extracted mark.

The converter refuses to overwrite an existing workbook. It preserves missing grades as blank cells, writes valid recognized grades as numbers, and includes row-local review messages and raw mark text. For a fresh benchmark, run `.\.venv\Scripts\python.exe benchmark_marks.py artifacts\run-01`. A text mismatch produces a failing exit code and preserves the workbooks for inspection. See the [model card](../../docs/models/opencv-tesseract/README.md) for the first results and public dataset candidates.

Python service responsibilities:

- accept and validate images;
- create idempotent extraction jobs;
- call a table-extraction adapter;
- normalize results into the canonical contract;
- generate `.xlsx`; and
- enforce retention and authorization.

The OpenCV baseline was verified with Python 3.14. Check available PaddlePaddle wheels separately before setting up a PaddleOCR comparison.

Planned package layout:

```text
src/sheetscan_api/
  api/
  application/
  domain/
  infrastructure/
    extraction/
    persistence/
    storage/
  export/
tests/
```

The upload pipeline checks for a bright quadrilateral page on a darker surrounding surface, rectifies it when all four edges pass contrast checks, and otherwise retains the frame. Severe low detail, low contrast or insufficient resolution returns HTTP 422 with a localized client reason. Successful responses include page_cropped. Quality thresholds are provisional.
