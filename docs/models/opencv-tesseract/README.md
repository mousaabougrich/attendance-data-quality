# OpenCV and Tesseract baseline

## Configuration

Windows CPU, Python 3.14 and Node.js 24. The Python requirements and npm lockfile pin the runtime. OpenCV 5.1.0 handles grid rectification and segmentation. Tesseract.js 6.0.1 uses the packaged LSTM-only language weights, single-line OCR, and one worker per document. Review begins below a text confidence of 75. This threshold is provisional. The CLI does not train or fine-tune weights.

- [OpenCV license](https://opencv.org/license/)
- [Tesseract.js license](https://github.com/naptha/tesseract.js/blob/master/LICENSE.md)
- [Packaged language weights](https://github.com/naptha/tessdata) and [upstream weights and license](https://github.com/tesseract-ocr/tessdata_best)

| Language weight | SHA-256 of packaged 4.0.0_best_int gzip |
| --- | --- |
| eng | `45b4cb346724ac1774f1c36f42f182b887bcdb28ebe63e6fff90ac41f3fcff91` |
| fra | `d611139672b3752c7097e671e4a1d9209dfd37f2aeb081ef6487fba3351e9255` |
| ara | `f4746c44b02342dd5b3d4f0198000f47d7c49f1a229e63e0f436c0592dcd9639` |

## First results

The [benchmark script](../../../services/api/benchmark_marks.py) generates two fictional tables and opens the resulting Excel workbooks to compare values and row positions. Reproduce from the [service README](../../../services/api/README.md).

| Case | Exact name cells | Exact mark cells, including blanks | Observed total CPU time |
| --- | ---: | ---: | ---: |
| Straight English grid | 2/3 | 3/3 | 0.697 s |
| Skewed French grid with shadow and reversed columns | 3/3 | 3/3 | 0.630 s |

The English OCR read “Idrissi” as “ldrissi” and flagged the name for review. A blank input image produced no workbook. The small, synthetic sample is a smoke test. Latency percentiles, Arabic OCR, handwriting, mixed script names and accuracy on phone photos are still unmeasured. The baseline produces a review workbook and does not modify a Massar template or connect to the mobile app.

## Public data candidates

### Robustness review

Run `.\.venv\Scripts\python.exe stress_marks.py` from services/api on Windows. This diagnostic compares source-row name and mark pairs after reopening each workbook. Across seven variations of one three-row English sheet, exact pairs were clean 2/3, blur 3/3, reduced resolution 1/3, pen scratch rejected, interrupted row rule 0/3 (only two rows exported), simulated glare covering a grade 1/3, cropped edge rejected. No emitted wrong pair lacked a review flag, but the missing row had no record to flag. These correlated synthetic cases diagnose faults and cannot estimate real-world accuracy.

Use a roster-aware holdout to select the replacement. Compare full pipelines on identical original photos. Group splits by writer, source sheet and template family, keeping all photos and augmentations of one sheet together. Evaluate exact student-ID–assessment–mark triples, missing/extra students, unflagged wrong triples, review and retake rates, timing, and teacher correction time. Report clean and damaged sheets, languages, handwriting, and unreadable cells separately.

- [Microsoft PubTables-1M](https://huggingface.co/datasets/bsmock/pubtables-1m) lists CDLA-Permissive-2.0. It has table and cell structure labels from scientific articles. Use it for table layout experiments after checking the terms for the selected subset.
- [Humans in the Loop Arabic Documents OCR](https://humansintheloop.org/resources/datasets/arabic-documents-ocr-dataset/) is published under CC0 1.0. It is a candidate for Arabic text recognition evaluation.

Neither source has been used in training or in the reported score. For the next comparison, hold out anonymized phone photos of the actual grade-sheet layout and compare the baseline with PP-StructureV3 before deciding whether fine-tuning is useful.
