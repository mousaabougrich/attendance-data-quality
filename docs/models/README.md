# Recognition model register

| Candidate | Role | Evidence |
| --- | --- | --- |
| OpenCV grade grid v1 + VL 1.8 | Individual grades and five-row context | [Local comparison with and without v4](grade-grid-v1/README.md) |
| Grade handwriting v2 | Local second reading for reviewed grade layouts | [Grouped diagnostic](grade-handwriting-v2/README.md) |
| PP-StructureV3 | Experimental teacher-reviewed engine | [CPU comparison](paddle-structure/README.md) |
| OpenCV grid detection + Tesseract | First runnable ruled-table baseline | [Model card and local results](opencv-tesseract/README.md) |
| PaddleOCR-VL | Challenger for difficult layouts | Planned |
| PaddleOCR-VL 1.8 GGUF | Provisional attendance diagnostic winner | [One-sheet comparison](paddle-vl18/README.md) |
| Mousaaid LoRA pilot v1 | Synthetic training compatibility check | [Submitted, results pending](mousaaid-pilot/README.md) |

For each tested configuration create a directory here named for the engine and revision, with its own README. Link it from the table. Include upstream source and weight license links, exact revisions and hashes, preprocessing and adapter versions, environment, hardware, reproduction command, fixture manifest revision, metrics, failure examples and decision. Record unavailable measurements explicitly. Keep raw private fixtures and generated results outside Git. Record sanitized aggregate evidence in the card.

Coding assistants belong in the change history as contributors. The entries here identify the engines that process spreadsheet images.
