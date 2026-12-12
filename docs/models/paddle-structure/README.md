# PP-StructureV3 CPU comparison

Python 3.12.16, PaddlePaddle 3.3.1 and PaddleOCR 3.8.0 were installed locally. Top-level requirements are in services/api/requirements-paddle.txt. The lockfile records the tested dependency set. Model files are cached outside version control under services/api/models.

The initial run failed in oneDNN with an unsupported PIR attribute. The retry disabled MKL-DNN and completed. It loaded the pipeline in 8.66 seconds and processed eight images in 318.84 seconds on CPU. The original image is a duplicate control, so the score below excludes it. Per-image timings, repeated-run percentiles and GPU costs were not measured.

| Condition | OpenCV/Tesseract exact name-mark pairs | PP-StructureV3 exact name-mark pairs |
| --- | --- | --- |
| Clean | 2/3 | 3/3 |
| Blur | 3/3 | 3/3 |
| Low resolution | 1/3 | 3/3 |
| Pen scratch | 0/3 | 3/3 |
| Broken row rule | 2/3 | 3/3 |
| Hidden grade | 1/3 | 2/3 |
| Cropped left edge | Rejected, 0/3 | 0/3 |

The updated baseline scored 9/21 exact pairs, while PP-StructureV3 scored 17/21. There are only three students and one source sheet, so these are correlated diagnostic results. They cannot estimate real field accuracy. The hidden-grade image produced an empty cell. It must remain unresolved instead of being treated as a confirmed absence.

## Decision

Use PP-StructureV3 for an experimental, teacher-reviewed connection. Retain the baseline for comparison. Production release remains dependent on Arabic and handwriting evaluation, roster reconciliation in the mobile review flow, representative Massar template verification, and acceptable latency on deployment hardware. PaddleOCR-VL has not been evaluated and is still a possible challenger.

The adapter accepts one unmerged rectangular table. Recognized name/mark headers additionally produce grade observations; other tables export all cells as literal text without assuming an assessment column. All observations require review and no confidence values are fabricated from HTML. Cropped names and blank grades need particular attention.

On 2026-12-10, the table crop from a user-provided phone screenshot returned 27 rows and 8 columns on the GPU preview after removing the required name/mark mapping. This confirms that the attendance layout can reach Excel export; no cell-level accuracy score was computed, and the original full-resolution photo has not been reproduced. Weights and preprocessing were unchanged.

## Reproduce

### GPU preview memory correction (2026-12-10)

Phone JPEG decoding is now confirmed by the subsequent requests entering the text detector. Those requests raised `MemoryError`, with global GPU use observed at 3695/4096 MiB. The earlier small screenshot crop did not exercise phone-resolution inference. Validation's resized array was discarded and the full original file went to Paddle.

The corrected preview feeds an EXIF-corrected RGB image capped at 1600 pixels on the longest side, sets `text_det_limit_side_len=960`, `text_det_limit_type="max"`, and `text_recognition_batch_size=1`. Weights are unchanged. A 2250 by 3000 version of the screenshot table returned HTTP 200 with 27 rows and 8 columns; global GPU usage afterward was 2614/4096 MiB. This is an upscaled diagnostic, not an independent accuracy test. Tiny-text accuracy and the user's original phone image remain to be confirmed. Previous benchmark accuracy numbers describe the earlier processing configuration.

From services/api, generate shared fixtures with `.\.venv\Scripts\python.exe stress_marks.py --output artifacts/new-fixtures`. Set `PADDLE_PDX_CACHE_HOME` to the absolute models/paddlex directory, then run `.\.venv-paddle\Scripts\python.exe paddle_probe.py artifacts/new-fixtures artifacts/new-paddle-results`. Use `score_paddle.py` in the baseline environment on each saved result JSON. Review the raw table HTML alongside the image.
