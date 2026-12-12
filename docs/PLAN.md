# Mousaaid execution plan

PaddleOCR-VL 1.8 is integrated in the local GPU preview. On one attendance screenshot it verified all 37 absence-to-ID/date associations. OCR plus grid placed 18 marks correctly and verified zero complete associations. The [model card](models/paddle-vl18/README.md) records the comparison.

First open acceptance check: on an iPhone, capture an anonymized sheet, inspect the extracted table, cancel a name edit, save a second edit, share and reopen the workbook. Confirm every other cell against the extraction. Then score original held-out phone photos including Arabic and handwriting. Massar mapping awaits the destination workbook.

The [OpenCV and Tesseract baseline](models/opencv-tesseract/README.md) now runs locally against two synthetic grade sheets. Use its score as the first comparator for the PP-StructureV3 milestone.

Roster regression results and the damaged-line improvement are recorded in [roster review](models/roster-review.md). Follow the [data collection protocol](models/data-collection.md) to prepare a real-photo comparison.

| Order | Deliverable | Acceptance check |
| --- | --- | --- |
| 1. Run one model locally | In services/api, build a small CLI for PP-StructureV3 taking an image path and output directory. Check supported Python and Windows CPU wheels, create an isolated environment, pin working dependencies and capture exact setup and run commands in the service README. Start with a synthetic printed grid containing a blank cell and a leading-zero ID. | From a fresh process, extract the fixture on this machine and save raw output, canonical JSON and timings. Validate the schema, check the ID and blank cell by position, and record any mismatch. A second run must work with cached weights. |
| 2. Compare candidates | Use the same CLI and fixtures for the candidates in the model register. Record failures alongside successes. | Produce a comparable scorecard and a decision record naming a provisional winner or a concrete improvement to retest. |
| 3. Prove the Excel workflow | Take a reviewed table and a user-supplied simple .xlsx list. Select the destination sheet, match source headers to destination columns, confirm ambiguous mappings and append rows to a copy. Allow a fresh workbook when there is no template. | Reopen the copy and verify column order, row count, IDs, blanks, existing rows and literal formula-like text against expected values. Confirm the original workbook is unchanged. |
| 4. Build the single-host service | Wrap the selected extractor in one warm worker. Use FastAPI for submit, status, correction and export. Persist job state in SQLite. | A retried submission produces one job. A worker restart recovers interrupted jobs. Two users can only fetch their own artifacts. |
| 5. Integrate the mobile client | Connect React Native photo capture to the local model. Map reviewed marks by student ID into the designated cells of a template copy on the phone. | Verify a representative anonymized Massar template and complete photo-to-workbook on both platforms. |
| 6. Prepare for sale | Expand the test set, verify pinned weight licenses, measure hosting cost per successful page, test retention and load, and record release criteria. | Approve launch using measured quality, latency, cost and device results. |

## How to compare recognition models

Begin with 10–20 representative consented photos plus synthetic fixtures with known answers. Include straight and skewed shots, shadows, empty cells, reordered headers, merged cells and the scripts customers actually use. Label each expected cell with row, column, span and literal text. Split by source sheet so different photos of one sheet stay in the same split. Tune on development examples and keep a held-out subset untouched until comparison. Expand the sample before making a release claim.

Freeze the image manifest, preprocessing settings and hardware for each comparison. Record model initialization separately from warm extraction, run each image three times warm, and report median and p95 latency, peak memory and failure count. Score exact cell text at the expected location, row/column dimensions, spans and exact IDs. Count missing predictions as misses and report extra cells. Show results by layout and language alongside aggregate counts. Inspect errors that could silently put a value in the wrong column.

Before inspecting held-out results, agree on acceptable correction effort and latency using the target workflow. Among candidates meeting those limits, prefer the lowest measured cost per accepted page. If none qualifies, record the dominant error and test one targeted change. A small pilot selects the next experiment.

## SQLite and scaling

Start with one SQLite file on local disk outside OneDrive and one inference worker. Track schema changes with numbered migrations. Store jobs, attempts, result revisions and artifact paths in SQLite. Keep images, weights and workbooks in separate files. Use short transactions, foreign keys and a unique submission key per user. Claim jobs transactionally, release the transaction before inference, and use expiring leases to recover interrupted work.

Measure queue delay, inference time and database write contention separately. Add worker capacity when inference dominates. Move metadata to a shared server database before distributing workers across hosts, or when sustained write contention exceeds the service target. Keep the mobile contract stable across that migration.
