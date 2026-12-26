# PaddleOCR-VL 1.8 attendance diagnostic

## 2026-12-26 scoring maintenance

Weights and inference settings are unchanged. The diagnostic now reuses the preview's OTSL decoder before checking title spans. The separate OpenCV comparison accepts both line array shapes and groups edges within a minimum of four pixels. A synthetic 540 × 360 grid with three rows and three columns now preserves the blank bottom-right cell on OpenCV 5.1.0. Reproduce from services/api with `python -m unittest test_scan_pipeline test_attendance_scoring`. The historical one-sheet scores below have not been rerun.

## Multilingual preview check, 2026-12-24

Same pinned weights and CUDA runtime below. The service now bounds a single decoded photo before EXIF normalization. The VL parser accepts bounded horizontal HTML spans, multiline labels and external direction controls. It preserves physical column order. Run `smoke_backend.py` against a running server on the RTX 3050 Laptop GPU. The three fixtures are defined in that script. Each contains one header and three fictional records including a leading-zero ID, decimal, zero and blank. The Arabic fixture places IDs on the right.

| Language | Exact cells | Local HTTP seconds |
| --- | ---: | ---: |
| English | 12/12 | 1.85 |
| French | 12/12 | 0.94 |
| Arabic | 12/12 | 1.01 |

One request per synthetic printed sheet, excluding model load. No phone network or field accuracy estimate. On two separate composed MNIST-digit probes from `language_fixtures.py`, Latin labels gave 3/3 exact grade strings (0.85 s) and Arabic labels gave 2/3 (1.38 s). The Arabic-label decimal read `1 4.5` instead of `14.5`. The mobile app highlights this pattern for review without changing the value. These are Western digit crops, not naturally handwritten Arabic. Peak memory and repeated latency percentiles were not measured.

## Local preview integration

On 2026-12-11 the persistent VL engine was wired to POST /extract for phone testing. Full 19/19 CUDA offload was confirmed again and a real HTTP request preserved all 37 absence-to-ID/date associations. Output includes the spanning title and unchanged empty cells. Input is capped to 1000 pixels in the VL worker and generation to 2500 tokens. Names can be corrected in the mobile preview before sharing.

An isolated zoomed ID/name-column pass was also tested. All 26 IDs were retained, but name spellings changed in both directions, including newly incorrect names. Automatic replacement was withheld. This experiment does not improve the published absence score or establish name accuracy. Next name work requires full-resolution originals and/or ID-linked roster evidence.

On 2026-12-11 Codex compared official VL 1.8 GGUF against PP-OCRv5 server detection/recognition with OpenCV line geometry on the user's attendance screenshot crop. This is one source image with manually transcribed labels, not a held-out field evaluation.

| Metric | Full-page OCR + grid | VL 1.8 |
| --- | ---: | ---: |
| Expected absences | 37 | 37 |
| Correct absence cell positions | 18 | 37 |
| Correct absence plus exact student ID and date | 0 | 37 |
| Missed absences | 19 | 0 |
| Extra A marks | 0 | 0 |

The screenshot crop is 285 by 380 pixels, resized to 750 by 1000 for both runners. Original phone image unavailable. Reference labels were transcribed before inference. All 26 IDs and five date headers match in VL output, while names contain spelling errors. The first VL row is a horizontally spanning title and is separated from the header during scoring. OCR grid detection uses a 1600-pixel working canvas and token-center assignment. VL runner recompresses JPEG at quality 93. Baseline text detector maximum side is 960, recognition batch size 1. These processing differences are recorded rather than treated as identical model inputs.

VL request latency was 6.397 seconds excluding server loading, with 19/19 layers offloaded to CUDA on RTX 3050 Laptop 4 GB. Baseline latency and continuous peak-memory measurements are unavailable. Both runs completed within resource limits.

Official weights: https://huggingface.co/PaddlePaddle/PaddleOCR-VL-1.8-GGUF

Pinned revision: `160d75aebaf1c56c6bd3b8b195e14d2a2b9b52a2`. Model card lists Apache 2.0. Runtime is the existing pinned CUDA llama.cpp b13146, MIT licensed. Model checksum `01583c92c074f87c87b6b79f40097848fdc79c752eb312dd77dfed4af61414ac`. Vision-projector checksum `7562bdda11508e21e988791409a01b2e65a7e7dd97d8ecd5baec475ec76ab567`.

Input SHA256: `b85f8a039ef9daea7ada215052966f439707115e185732b084591cff5d77f7bd`.

Run from services/api with the original diagnostic artifacts present:

```powershell
.\.venv-gpu\Scripts\python.exe run_bounded.py --seconds 120 attendance_ocr_probe.py
.\.venv-paddle\Scripts\python.exe score_attendance.py artifacts/geometry-raw/sheet_res.json --grid-image artifacts/attendance-input/sheet.jpg
.\.venv-gpu\Scripts\python.exe run_bounded.py --seconds 180 gguf_probe.py artifacts/attendance-input artifacts/new-vl18-output --models models/vl-1.8-gguf --max-tokens 2500
.\.venv-paddle\Scripts\python.exe score_attendance.py artifacts/new-vl18-output/sheet_res.json
```

Raw outputs, source and per-student report remain in ignored artifacts. VL 1.8 is the provisional winner for this image. Neither candidate was integrated into the app. Test original photos, additional layouts, Arabic and handwritten grades before selecting a release engine.

Input preprocessing revision (2026-12-12): a conservative four-edge page detector and perspective transform now precede VL resizing. Synthetic skew, fallback and quality checks passed. Field sensitivity to shadows, blur and page-like backgrounds is unmeasured. Weights are unchanged.

## iOS candidate runtime

The native-only test uses llama.rn 0.13.0 with the same two pinned GGUF files and prompt. It requests Metal acceleration, a 4096-token context, a 2500-token output cap and greedy decoding. It uses the full frame and accepts complete rectangular OTSL output. The mobile component README includes installation and reproduction steps. Device compatibility, elapsed time, peak memory and attendance accuracy on an iPhone remain unmeasured.

## Android family test candidate

Uses llama.rn 0.13.0 with the original model and projector, two CPU threads, a 4096-token context and a 2500-token output cap. The phone resizes the full photo to 1000 pixels on the longest side. The APK omits internet permission in the offline build. Device speed, memory and accuracy remain unmeasured. See the [mobile README](../../../apps/mobile/README.md#offline-android-family-test).
