# Open-source selection

This is an engineering license inventory, not legal advice. Preserve license and copyright notices and run a dependency/license scan before each store release.

| Purpose | Choice | License | Decision |
| --- | --- | --- | --- |
| Mobile UI | React Native and Expo | MIT (core projects) | Selected |
| Image geometry | OpenCV 4.5+ | Apache-2.0 | Recommended |
| OCR + table structure | PaddleOCR / PP-StructureV3 | Apache-2.0 | Primary benchmark candidate |
| Document VLM challenger | PaddleOCR-VL | Apache-2.0 project/model cards must be pinned and verified | Benchmark only initially |
| API | FastAPI | MIT | Recommended |
| Workbook writer | openpyxl | MIT | Recommended |
| Model runtime | PaddlePaddle initially; ONNX Runtime where supported | Apache-2.0 / MIT | Benchmark both |
| Database | SQLite | Public domain (SQLite core) | Local benchmark and single-host MVP |

## Why PP-StructureV3 first

It already combines document layout and table recognition, exposes detailed coordinates, supports structured output, and belongs to an actively maintained Apache-2.0 project. That makes it a stronger default than stitching together Tesseract and hand-written grid heuristics.

## Alternatives

- **Tesseract + OpenCV:** permissive and lightweight, but Tesseract reads text rather than reconstructing table semantics. Keep only as a baseline.
- **Microsoft Table Transformer:** capable and MIT-licensed, but its upstream repository was archived in September 2026. It can be a benchmark reference, not the default foundation for a new commercial product.
- **Cloud OCR APIs:** potentially strong, but conflict with the stated open-source-first direction and add per-page cost and vendor dependence. They may be benchmarked privately as a quality ceiling.

## Release obligations

- Ship a third-party notices screen/file.
- Pin exact library and model versions plus hashes.
- Verify the license of every downloaded model weight, not only its code repository.
- Keep Apache-2.0 notices and document modifications where required.
- Run software composition analysis in CI and block unknown or incompatible licenses.
