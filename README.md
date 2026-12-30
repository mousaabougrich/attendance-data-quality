# Image to Excel | Attendance data quality

Mousaaid turns a photographed attendance register into a reviewable Excel workbook. The analytical question is simple: **can a teacher trust an absence count for a particular student on a particular date?** A scan can reproduce the class total perfectly while assigning an absence to the wrong person.

## Inside Mousaaid

A teacher can photograph a paper register, check the extracted values against the handwriting, and save the result as Excel or PDF. The interface supports English, French and right-to-left Arabic, with light and dark themes that follow the phone.

| Teacher’s Desk · Light and dark | Guided review · From photo to cell |
| :---: | :---: |
| [![Home screen with camera, gallery and quick tools in both themes](docs/previews/teachers-desk.png)](docs/previews/teachers-desk.png) | [![Scan setup and grade review with the same handwritten 14 highlighted in the photo and table](docs/previews/guided-review.png)](docs/previews/guided-review.png) |

*Design mockups with fictional data. Select either image to enlarge it.*

| Tool | What the teacher can check |
| :--- | :--- |
| <img src="docs/previews/desk.png" width="72" alt="Notepad and pencil"><br>**Scan a sheet** | Take a photo or choose one from the gallery. Check names, dates and attendance marks before exporting. |
| <img src="docs/previews/grid.png" width="72" alt="Grade grid"><br>**Grade grid** | Compare a handwritten grade with the highlighted cell, then confirm or correct it. The offline Android pilot uses a 25 × 13 grid and identifies cells by position. The names and quiz labels in the mockup illustrate the intended workflow. |
| <img src="docs/previews/book.png" width="72" alt="Open workbook"><br>**Excel template** | Match students by exact ID, review the matches and fill empty cells in a copy of the teacher’s workbook. |

[Explore the mobile preview](https://github.com/mousaabougrich/attendance-data-quality/tree/f1378d01ee6581c60884983b5caa7023b6af098d/apps/mobile) · [Android builds](https://github.com/mousaabougrich/attendance-data-quality/actions/workflows/android.yml) · [Offline testing guide](apps/mobile/README.md#offline-android-family-test)

<details>
<summary>Earlier interface previews · English, العربية, Français</summary>

| English | العربية | Français |
| --- | --- | --- |
| ![Earlier English workspace](docs/previews/en.png) | ![واجهة عربية سابقة](docs/previews/ar.png) | ![Ancienne interface en français](docs/previews/fr.png) |

</details>

## A two-minute case study

The fictional example below contains three students and two school days. Each observation is one **student ID × date**. An `A` records an absence. A blank preserves what was on the sheet; interpreting it as present requires knowing the school's recording convention.

| Student ID | Name | 7 Sep | 8 Sep |
| --- | --- | --- | --- |
| 001 | Lina | A | |
| 002 | Omar | | A |
| 003 | Sara | | |

Open the [sample Excel export](examples/attendance/sample-extraction.xlsx?raw=true) from the app. In this fictional extraction, the second absence moves from Omar to Sara. An Excel count such as `=COUNTIF(C2:D4,"A")` still returns **2**. Checking each student and date against the [reference](examples/attendance/reference.json) finds **one correct association, one missing mark and one extra mark**. This is why the project evaluates individual records before aggregating them.

Run the example from the repository root with Python 3.10+ (standard library only):

```sh
python services/api/score_phone_pilot.py examples/attendance/reference.json --split development
```

## What the benchmark found

Two extraction methods were compared against a manually transcribed attendance sheet with **26 students, five date columns and 37 absences**. An absence counted as verified only when the mark occupied the correct cell and its student ID and date matched the reference.

| Metric on the reference sheet | Full-page OCR + grid | PaddleOCR-VL 1.8 |
| --- | ---: | ---: |
| Absences in the expected cell | 18 / 37 | 37 / 37 |
| Absences verified against student ID and date | 0 / 37 | 37 / 37 |
| Missing marks | 19 | 0 |
| Extra marks | 0 | 0 |

The grid method recovered 18 marks in the expected positions, but label errors prevented verification. This result guided the choice of PaddleOCR-VL for the preview. **The benchmark covers one screenshot.** Name spellings still need review, and accuracy on handwritten Arabic and additional layouts remains an open question. [Benchmark method and limitations](docs/models/paddle-vl18/README.md)

## Working with the Excel output

1. **Extract** the photographed table. Preserve row order, empty cells and identifiers such as `001` as text.
2. **Validate** student IDs and date headers against the source. Review uncertain spellings before saving corrections.
3. **Analyze** the reviewed workbook. For a multi-week report, unpivot the date columns in Excel Power Query into `Student ID`, `Date` and `Mark`. Filter to `A`, then use a PivotTable to count recorded absences by student or week. An attendance *rate* also requires a verified denominator of scheduled student-days.
4. **Share** the reviewed table as Excel or PDF. Mapping grades into an official Massar workbook remains pending receipt of a representative template.

## MLOps and model evaluation

The [Kaggle fine-tuning pilot](ml/kaggle/README.md) tests whether a small LoRA adapter can learn the table format used for attendance and grades. The [training script](ml/kaggle/train.py) generates 24 fictional sheets for training and reserves four for evaluation. The [model card](docs/models/mousaaid-pilot/README.md) records the checkpoint, settings and limits of the experiment.

The first run was submitted privately. Before changing the Android reader, compare the adapter with the original model on unseen photos. Check each absence against the student ID and date, then measure grade accuracy and phone performance.

## Explore the project

| Interest | Where to start |
| --- | --- |
| Data quality and reconciliation | [Scoring code](services/api/score_phone_pilot.py) · [Roster reconciliation](docs/models/roster-review.md) |
| Dataset design and validation splits | [Data collection protocol](docs/models/data-collection.md) |
| Capture, review and Excel export | [Mobile workflow](apps/mobile/README.md) · [Workbook writer](apps/mobile/workbook.ts) |
| Local reproduction of OCR experiments | [Service setup](services/api/README.md) · [Model register](docs/models/README.md) |

The repository includes fictional examples and aggregate results. Original photos, private reference labels and generated student workbooks stay local.

<details>
<summary>Project engineering and contributor notes</summary>

## Engineering standards

Every contributor, including AI coding assistants, must read this section, [AGENTS.md](AGENTS.md), and the affected component README before making changes.

- **Architecture and imports.** Keep dependencies acyclic. A screen can call a workflow, and the workflow can use domain rules and explicit interfaces for OCR, storage, and export. Wire concrete adapters at the application entry point. Shared code must stay independent of feature and UI modules. Prefer direct imports, and resolve paths and re-exports before checking for cycles. Any path alias must resolve consistently in TypeScript, Metro, and test tooling. Fix a cycle by correcting dependency direction or moving shared logic to its proper owner.
- **Code quality.** Reuse existing behavior and keep the implementation as small as the workflow allows. Give each module a clear responsibility. Add abstractions when they serve a concrete boundary. Handle cancellation, errors, and retries where they affect users. Verify generated code through the same entry points a teacher uses.
- **Security and privacy.** Treat student names, IDs, marks, photos, and workbooks as sensitive. Keep the workbook on the phone in the planned flow and send only the selected photo to the authorized OCR endpoint. Require authenticated, encrypted connections for deployments handling real student data. Validate file content and enforce size and processing limits. Keep secrets and student data out of logs, analytics, and Git. Set retention and clean up temporary files. Wait for explicit user action before opening the share sheet.

The user has explicitly selected a token-free local development preview. Keep connection settings out of the phone UI and discover the PC from Expo's LAN host. Production authentication and HTTPS remain a separate release task.
- **Excel correctness.** Match marks to stable student IDs and preserve leading zeros. Surface duplicate or ambiguous matches for review. Write to a copy of the template and verify that only intended mark cells changed. Store recognized formula-like strings as literal data and verify Massar compatibility using an anonymized template.
- **Performance and reliability.** Keep image processing, OCR, and large workbook operations off the UI thread. Bound image sizes and concurrent jobs, keep the OCR model warm, and virtualize long review lists. Profile affected flows in release builds on representative iPhone and Android devices. Record capture-to-review time, memory, and export time for relevant changes.
- **Design and accessibility.** Reuse visual components and make loading, errors, and recovery clear. Label controls for screen readers and check touch targets, text scaling, and contrast. Verify French decimal input and Arabic right-to-left layouts when changing marks or localization.
- **Verification and handoff.** Run the relevant checks and record results in [CHANGELOG.md](CHANGELOG.md). For import changes, inspect the dependency graph across the changed modules and their dependents, including alias resolution and re-exports. For mobile code, run the TypeScript check and verify the affected flow. Record device checks, benchmarks, and security checks that are still pending.


[Project plan](docs/PLAN.md) · [Change history](CHANGELOG.md)

</details>
