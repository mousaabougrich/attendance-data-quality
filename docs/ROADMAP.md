# Roadmap

Use the [execution plan](PLAN.md) for the order of work, benchmark protocol and milestone gates. The sample counts below describe the expanded benchmark after the first local run.

## Phase 0 — evidence before product code

- Collect 100–300 consented sample images that match the real market: printed sheets, screens, skew, shadows, Arabic/French/English, merged cells, empty cells, and borderless tables.
- Manually create ground-truth CSV/JSON for a representative subset.
- Build a CLI benchmark for PP-StructureV3, PaddleOCR-VL, and a simple baseline.
- Measure cell text accuracy, row/column structure accuracy, merged-cell accuracy, latency, memory, and cost per page.
- Choose the production pipeline only after reviewing the scorecard.

Exit criterion: a pinned model pipeline beats the agreed accuracy threshold on real product data.

## Phase 1 — vertical slice

- React Native camera/import screen.
- One upload endpoint and asynchronous extraction job.
- Review/correction grid.
- `.xlsx` download/share.
- Anonymous local use or simple account system, depending on the business model.

Exit criterion: a user can photograph one table, correct uncertain cells, and open a faithful workbook in Excel.

## Phase 2 — commercial hardening

- Authentication, subscriptions/credits, quotas, and abuse controls.
- Encrypted object storage and automated retention.
- Observability with redacted logs.
- Store privacy disclosures and third-party notices.
- Load, failure, accessibility, and device-matrix testing.

## Phase 3 — quality and offline options

- Active-learning review queue using only opted-in data.
- Domain-specific fine-tuning if benchmark evidence justifies it.
- Compact on-device OCR or offline mode behind the same contract.
- Multi-page workbooks and batch import.
