# Change history and handoffs

## 2026-12-30 — Teacher’s Desk and guided review

- Codex updated the mobile workspace, device gate, trilingual copy, grade review and template entry. The three illustrated assets are bundled static renders. Source crops and numeric cells use one shared position window, with an overview, corrections and flagged-cell navigation. Names are not inferred in grade-only mode.
- TypeScript passed without emitting files. All 32 Node tests passed, including alignment across 325 positions. Next, check the GitHub Actions build, Arabic layout, manual corrections, dismissal and Excel export on a physical phone. No local binary build.

## 2026-12-30 — Device unlock and scan privacy

- Codex added Expo system authentication, an older Android credential fallback, Face ID permission for native iOS, two-minute background expiry, Android secure windows, backup exclusions, cache disposal and a final APK permission check. The offline Android login no longer uses the shared demo password. Added the grade review safeguards and synthetic export check to the test branch.
- Four privacy unit tests passed locally. Build only in GitHub Actions. Check the signed artifact and test fingerprint, face, system credential fallback, cancellation, timeout and camera/gallery/export on real devices. The Expo Go preview remains a demo. No separate encrypted file vault or per-teacher accounts.

## 2026-12-27 — Offline Android grade review pilot

- Codex added a local OpenCV module, five-section PaddleOCR-VL reading, session-only handwriting comparison, original cell crops and numeric Excel export. TypeScript, 25 Node tests and five export tests passed. Expo resolved the native module. No teacher data or learned private features included. Next, verify the signed test build on ARM64, including blank cells, orientation, cancellation and cold start.

## 2026-12-27 — Handwriting compatibility check

- Codex added an unsigned gradient histogram fallback in grade_handwriting.py for builds missing HOGDescriptor. OpenCV 5 passed nine grid and handwriting tests. The CPU environment lacks psutil for test_vl_table. The GPU environment passed all fourteen tests. Replaying encrypted predictions with the fallback under OpenCV 4 gave 698/712 correct with one new error. Validate separately before deployment.

## 2026-12-27 — Local handwriting review experiment

- Codex added grade_handwriting.py, synthetic tests, API usage and a model card. Fourteen handwriting, grid and table tests passed. The CUDA baseline rerun matched previous outputs. Local second readings raised exact numeric matches from 682 to 699 of 712. No app, endpoint or cloud changes.
- Four wrong numeric candidates escaped disagreement detection. Next, verify unclear grades and unfamiliar classes with teacher-confirmed data on additional sheets. The 99% goal and phone acceptance remain open.

## 2026-12-27 — Local handwritten grade comparison

- Codex added services/api/grade_grid.py, synthetic tests, service instructions and the grade-grid-v1 model card. Ten grid and parser tests passed. On three local photos, both GPU readers ran on isolated cells and five-row regions. Base with neighboring grades led at 682/712 exact numeric matches. Verified the extracted module reproduced all 15 context inputs. No app or endpoint rollout.
- Incorrect grades and predictions on ambiguous handwriting remain. Next, verify identity and uncertainty handling on new teacher-confirmed sheets. No phone or workbook acceptance test performed.

## 2026-12-26 — Mobile page correction, review and Excel roster copies

- Codex added a local page filter and original comparison, multilingual rule-based cell flags, and an on-device worksheet mapping preview with exact ID matching and blank-only writes. Updated mobile dependencies, documentation and tests. Recognition weights are unchanged.
- Verified TypeScript, 21 Node tests, four Python export tests, the Android JS bundle and the local import graph. Synthetic tests exercise perspective, shadows, ambiguity and reopening a two-column roster copy with reversed IDs, formatting, formulas and literal text.
- Next, rebuild and test on actual phones, profile memory and latency, and verify an anonymized Massar workbook. No device, release APK, append-to-list or Massar acceptance claim.

## 2026-12-26 — Private synthetic training pilot

- Codex added ml/kaggle and a model register entry. Verified the Kaggle account, quota and Python syntax. Kaggle accepted private script version 1 with a 30-minute cap.
- Training and validation results are unverified. Inspect metrics.json and the adapter output before considering any conversion. No APK or Qwen settings changed.

## 2026-12-26 — Reliable file saves and attendance checks

- Codex addressed the 12 reported findings across mobile exports, Android setup, preview routing, header normalization and OpenCV. Centralized all three translations and shared OTSL decoding with attendance scoring. The auxiliary grid comparison now handles OpenCV 5 line segments. Added per-file duplication to the hosted report.
- Locally verified translation equivalence for 126 entries per language, synthetic geometry and attendance tests, simulated asynchronous model moves, mobile review and XLSX export. Next, check the hosted metrics and exercise Expo LAN discovery and native file operations on phones.

## 2026-12-26 — Android quality checks

- Codex added a reusable Actions workflow for SonarQube Community Build, API tests, coverage and pull request dependency review. Pinned actions and scanner images, added a package size check and documented the report in apps/mobile/README.md.
- Parsed both workflow files locally. The local API run stalled. Hosted run 51949045580 passed 31 Python tests and the SonarQube gate. Added Expo dependency resolution and corrected the container coverage path following scanner warnings. Verify the refreshed report and test the signed APK on ARM64 hardware.

## 2026-12-26 — Android cloud build and app previews

- Codex added the Android Actions workflow, bundled license, multilingual README previews and mobile test instructions. Cloud builds use temporary signing keys.
- TypeScript, 15 mobile tests and three synthetic export checks passed locally. Verify the first hosted build and run a clean airplane-mode scan on ARM64 before sharing with testers.

## 2026-12-26 — Single APK checkpoint (paused by request)

- Codex changed apps/mobile Android model setup, scan, localization and README. Added package_offline.py, onedrive.gradle and android-models.test.mjs. No UI redesign. TypeScript, 17-module cycle check, 15 Node tests and 3 export tests passed. Compiled bundle contains the new loader. No phone connected.

## 2026-12-26 — 3D workspace and simulated sign-in

- Codex redesigned the mobile sign-in, workspace, camera, photo confirmation and table review. Added the local admin demo, language-specific copy, system light and dark palettes, on-demand Expo GL scanner and camera meshes, rendered fallbacks, illustrated shortcuts and vector controls. The demo provides no authentication or protection for the LAN endpoint.
- Verified TypeScript, 12 login, geometry, translation and table tests, three export tests, and an acyclic 17-module app graph. Checked English, French and Arabic web layout previews with fallback art and separately rendered the meshes using WebGL. iOS and Android Expo manifests selected automatic appearance and both JS bundles returned HTTP 200. The live GPU worker matched all 36 synthetic printed cells.
- Next, check real phone graphics, rotation by touch, keyboard and large text, camera framing, live theme changes and native export. Rebuild the separate offline package before distributing these changes.

## 2026-12-24 — Multilingual phone preview on CUDA

- Codex and the mobile, export and recognition contributors updated the mobile language preference, Arabic and mixed-direction table review, any-cell corrections, split-digit warnings, Excel/PDF identity columns and translated export labels. The API validates and resizes in one decode, handles mixed-script markup, exposes worker health and includes a multilingual HTTP probe. No weights changed.
- Verified 31 API tests, six mobile review tests, three workbook and print HTML tests, TypeScript and the mobile import graph. Expo returned iOS and Android bundles over LAN. Reopened six workbooks from live printed scans before and after synthetic edits. Every cell matched. [Probe results and handwriting limitations](docs/models/paddle-vl18/README.md).
- Next, test the iPhone and Android camera, keyboard, cancellation, persistence, native PDF output and sharing on physical phones. Score additional consented photos and obtain a representative Massar template before claiming import compatibility. The separate offline APK has not been rebuilt.

## 2026-12-12 — Offline Android family test build

- Codex added an ARM64 Android configuration for on-device PaddleOCR-VL 1.8. The app imports the same two model files from local storage, runs recognition with two CPU threads, and saves Excel and PDF through the Android folder picker. The build configuration removes internet permission, disables updates and disables backup.
- Built and signed the ARM64 release APK. Verified the signature, embedded JS and native libraries, absence of Android internet permission, both GGUF SHA-256 digests and the complete family ZIP. TypeScript passed. Physical phone performance and offline workbook export are pending.
- Next check: install the signed package on a family Android phone, import both GGUF files, and convert a fictional attendance sheet with airplane mode enabled.

## 2026-12-12 — Analytics portfolio publication

- Codex documented Excel validation and the attendance benchmark, added a reproducible fictional scoring example, and moved per-student diagnostic labels into ignored local artifacts.

## 2026-12-12 — Offline iPhone recognition test

- Codex added a native iOS action for the same PaddleOCR-VL 1.8 model and projector, local JPEG preparation, cancellation, elapsed time and the existing Excel/PDF review flow. Transfer the two PC files once using the mobile README. Expo Go retains PC recognition.
- Verified TypeScript, Expo plugin resolution, release iOS JavaScript export and cell-for-cell parser agreement on the same archived output (37 verified attendance associations). One name spelling varied between separate PC inference runs.
- No signed iOS build or device inference has been verified. Next check is airplane-mode recognition, accuracy, peak memory and elapsed time on a physical iPhone.

## 2026-12-12 — Document cropping, retake advice and PDF export

- Codex added conservative page cropping, perspective correction and pre-inference quality checks for uploaded photos. The phone explains retakes in all three languages. The reviewed table can also be shared as a paginated PDF using Expo Print.
- Verified TypeScript, the iOS bundle, 26 API and recognition checks, the live attendance diagnostic and a four-page desktop PDF render with Arabic text, Latin text and a wide table.
- Next check: save and open a reviewed PDF on the iPhone, then evaluate cropping and retake rates on original classroom photos.

## 2026-12-12 — Inspect extracted cells before sharing

- Changed (Codex): simplified workspace capture, added a scrollable full-table preview, source-photo inspection, staged name edits with Save/Cancel, and localized recovery actions. Added a private phone-pilot scorer and corrected the roadmap and mobile setup instructions.
- Verified: TypeScript, iOS Metro bundle, VL parser tests, and a live GPU POST on the known screenshot. All 37 absence/ID/date associations matched. Reopened workbook XML for the diagnostic plus Arabic/French synthetic tables and compared all cells with the original and a one-name edit. Checked scorer behavior on missing, extra and mislabeled attendance and spelling errors.
- Still unverified: physical device save/cancel/share, large text and RTL gestures, original phone photos, held-out name and handwriting accuracy.
- Next action: complete the iPhone walkthrough in apps/mobile/README.md and score 10–20 labeled original photos using docs/models/data-collection.md before changing name recognition.

## 2026-12-11 — VL 1.8 phone preview and editable names

- Codex replaced the phone endpoint's PP-Structure/Arabic-grid selection with one persistent local VL 1.8 GGUF CUDA worker. Startup verifies full GPU offload. Shutdown closes the worker. Output parsing preserves blanks and horizontal spans and rejects incomplete, inconsistent or vertically merged tables. Token-free LAN photo upload and on-phone Excel creation are retained.
- Added localized student-name review with a virtualized editable list. Saving and sharing update name cells in the Excel file. Tested a second zoomed ID/name pass: spelling changes were mixed, so it was not wired into automatic extraction.
- Validation: 24 backend/parser/runtime/reconciliation checks and TypeScript passed. The actual POST /extract returned 37/37 correctly verified ID/date absence associations on the screenshot diagnostic. Name-edit serialization preserved every other cell and escaped XML. Expo returned HTTP 200 for the updated iOS bundle. Physical iPhone interaction and fresh original photos remain unverified. No general Arabic/handwriting accuracy claim.
- The initial final-restart permission review timed out; its permitted retry succeeded. Both local services are running for the user's iPhone test. Names still need checking and the new name-review screen requires device confirmation.

## 2026-12-11 — Attendance GPU comparison completed

- Codex compared full-page PP-OCRv5 plus detected grid with official PaddleOCR-VL 1.8 GGUF on the same attendance screenshot source. Pinned and checksummed VL weights, verified 19/19 CUDA layer offload, and ran models sequentially within existing memory limits.
- OCR+grid placed 18/37 A marks correctly, missed 19, added zero and verified zero complete ID/date associations. VL placed and verified all 37, missed zero and added zero. All 26 IDs and five dates matched. VL request took 6.397 seconds, excluding startup. Names still contain errors. One screenshot is insufficient for a general accuracy claim.
- Added reproducible scoring and a comparison-only OTSL reader that separates a spanning title. Perfect-table and shifted-mark score checks passed against the actual VL result. No app integration changed. Per-student report and raw evidence are ignored artifacts. Model card records preprocessing differences, hashes and reproduction commands.

## 2026-12-11 — Accuracy investigation and interrupted comparison

- The user confirmed phone conversion succeeds, but supplied an unusable workbook from the same attendance sheet. Codex's read-only review found IDs, names and attendance entries shifted across columns. Row/column counts alone were insufficient acceptance checks.
- Added experimental `ruled_table.py` and `geometry_probe.py`; neither is integrated into the service. Geometry recovered 27 by 8 cells on the screenshot diagnostic. Cell-by-cell recognition trials produced worse text and must not be deployed. Next experiment: retain full-page OCR text and assign it by spatial coordinates to recovered grid cells, compared with PaddleOCR-VL on the same source.
- The GPU service was deliberately stopped to avoid concurrent model loads. The next GPU probe did NOT execute: automatic approval review could not complete because the account usage limit was reached. Do not bypass that check. Local service is currently stopped; restart only when execution approval is available.
- The original phone photo is not retained. The screenshot and supplied workbook allow diagnosis of misplaced cells, but full-resolution source photos and cell-level ground truth are needed for an accuracy decision. No improved extractor or release-quality result has been delivered.

## 2026-12-10 — Bound phone-resolution GPU inference

- Codex inspected the latest real phone requests: JPEG decoding now succeeds, but three requests raised `MemoryError` in Paddle's text detector. Global GPU use was 3695/4096 MiB. This is a different failure from the earlier invalid image uploads.
- Corrected a preprocessing bug: `read_image` created a resized validation array, but inference still received the original full-size file. The actual inference image is now EXIF-corrected RGB JPEG capped at 1600 pixels per side. Text detection uses a maximum side of 960 and text recognition batch size 1. Memory exhaustion returns a specific 503, not the generic 422 retake message. Restarted the local GPU service.
- All 22 lightweight regressions passed, including a 2250 by 3000 upload proving the inference file is 1200 by 1600 and a memory-error response regression. Live GPU conversion of a 2250 by 3000 screenshot-table diagnostic returned HTTP 200, 27 rows and 8 columns; afterward global GPU use was 2614/4096 MiB. This does not establish accuracy on the original photo.
- Phone retry requested. No mobile reload is required for this server change. The actual device outcome and tiny-text accuracy remain pending. Model card and plan record the corrected configuration.

## 2026-12-10 — Correct the iPhone upload boundary

- Codex inspected the real failed phone requests: all four recorded `UnidentifiedImageError` in Pillow before OCR. The earlier screenshot-crop success bypassed this path and did not establish that phone uploads worked. The exact original source encoding was not retained or determined.
- Installed SDK-compatible Expo ImageManipulator. Every photo is decoded/encoded as JPEG on the phone, bounded to 3000 pixels per side, signature/size checked and uploaded as explicit bytes. Native references and temporary JPEGs are cleaned up. Added localized photo-preparation errors and a specific server decoding error. Full-table export now takes priority, preserving the original column labels; the user's target format remains a later task.
- TypeScript and 21 endpoint/adapter/runtime/reconciliation tests passed. Mocked native-boundary verification checked JPEG settings, raw bytes, invalid signature rejection and cleanup; it does not validate the native iPhone decoder. Expo served the updated iOS bundle with the JPEG preparation code. Local GPU service restarted. Native phone photo-to-Excel verification requested from the user and still pending.

## 2026-12-10 — Full attendance-table export

- Codex reproduced the restrictive name/assessment-column adapter on the table crop from the user's screenshot. Added general rectangular-table output and phone Excel export preserving all columns, leading-zero IDs, attendance codes and blanks as literal text. Specialized two-column mark sheets retain numeric grades and review notes. No model weights changed.
- Added sanitized exception type/stack diagnostics for unexpected OCR failures; no recognized content is logged by this handler. Restarted the GPU preview with the corrected adapter and verified the updated iOS bundle is served.
- Verification: live GPU request on the screenshot crop returned HTTP 200 with 27 rows and 8 columns. All 21 lightweight regressions and TypeScript passed. Excel XML checks passed for 28 columns, leading zeros, blanks, escaping and formula-like literal text. The first Node verification harness crashed due to an undefined compilation filename; the corrected harness passed. A sandbox network stall was stopped and endpoint tests passed with local networking enabled.
- Original phone photo and cell accuracy remain unverified. Arabic general tables and merged tables remain unsupported. Next action: reload Expo Go and retry the original image, then review exported cells against it.

## 2026-12-10 — Conversion error diagnosis

- Codex replaced the misleading generic permissions message during conversion with separate localized connection, OCR, timeout, Excel-save and share errors. OCR failures now include the HTTP status and service explanation. Added the Excel UTI to iOS sharing.
- TypeScript passed; the live GPU service returned HTTP 200 and three expected rows for the fictional clean fixture. Expo served the updated iOS bundle with HTTP 200. Both LAN services are listening. Existing Python inbound firewall rules were inspected without modification.
- The user's particular photo and iPhone network access have not been reproduced. Next action: retry conversion on the phone and use the specific displayed error to identify the failing stage.

## 2026-12-10 — Direct local photo-to-Excel testing

- Removed pairing tokens and connection fields from the local preview at the user's request. Expo LAN discovery supplies the PC address automatically.
- A single Convert to Excel button now extracts the photo and creates a new workbook directly on the phone, ready to share or save. No input workbook is required. Blank cells stay blank, uncertain text is preserved, and review notes accompany the export.
- TypeScript, nineteen backend/adapter/runtime tests, real GPU HTTP extraction and Excel value/escaping checks passed. Physical iPhone interaction still requires user confirmation.

## 2026-12-10 — Resource limits after laptop instability

- Stopped the remaining PaddleOCR-VL CPU process after the user reported a PC crash. Native VL had loaded in 465 seconds but had not produced a scored result.
- Added a GPU-only preflight, one-process inference lock, two CPU helper threads, and a GPU allocator limit. The backend now fails clearly when CUDA is unavailable instead of using heavy CPU inference.
- CUDA installation and GPU model verification are in progress. Arabic and composite handwritten-digit probes are available. The initial Arabic recognizer misread a handwritten 14.5 as 14.6, so recognizer disagreement is held for review.
- CUDA kernel verification passed on the RTX 3050. GPU table extraction retained 17/21 exact pairs and ran around 0.6 seconds per warm image. Arabic plus numeric cross-check matched all 90 entries on 30 controlled composite probes. These probes do not establish accuracy on naturally handwritten teacher sheets.
- Native VL was stopped by the GPU-memory guard. The official GGUF/CUDA alternative completed the small test with full GPU offload and is under comparison. The Paddle runtime emits a compiled cuDNN 9.9/runtime 9.5 compatibility warning despite the successful FP32 tests; resolve before production release.

## 2026-12-10 — PaddleOCR comparison and experimental connection

- Scored the shared seven-condition fixture set. Updated OpenCV/Tesseract scored 9/21 exact name-mark pairs; PP-StructureV3 scored 17/21. The batch used 318.84 CPU seconds for eight images including a duplicate original control.
- Added a conservative Paddle result adapter, paired local backend and mobile extraction/review/share flow. Teacher review is required. Massar template mapping, roster integration in the phone, real handwriting evaluation and production hosting remain pending.
- TypeScript and 15 backend, adapter and roster tests passed. See the model card for the oneDNN workaround and limits of the synthetic score.
- A real synthetic photo passed through the authenticated HTTP application and produced the expected three names, decimal mark, zero and unresolved blank. Reviewed Excel encoding preserved special characters and literal formula-like names. Physical iPhone interaction still needs verification.

## 2026-12-09 — Roster reconciliation and damaged separator recovery

- Added optional roster and assessment arguments, a review report containing all expected students, ID-aware matching, and conservative handling of name-only matches, duplicates and conflicts.
- Twelve reconciliation regressions pass. Recovered the missing row and all three marks in the damaged-separator fixture. The updated seven-condition diagnostic keeps unresolved assignments visible. See docs/models/roster-review.md for measured limits.

## 2026-12-09 — OCR robustness review

- Exercised the unchanged recognizer with seven controlled image conditions. A broken row separator yielded two output rows for three students. Added the repeatable diagnostic and results to the model card. Production use awaits roster reconciliation and evaluation on real phone photos.

## 2026-12-09 — Local grade-sheet OCR baseline

- Added the offline OpenCV and Tesseract runner, Excel review export, pinned dependencies, reproducible synthetic benchmark and model card.
- Reopened and visually inspected both generated workbooks. Verified 6 of 6 mark cells and 5 of 6 name cells. The remaining character substitution was flagged for review. Blank image rejection passed. Next compare against PP-StructureV3 on anonymized phone photos and a representative Massar template.

## 2026-12-09 — Top-bar language menu and document camera

- Moved language selection into a compact top-bar menu with all three choices. Added an Expo Camera viewfinder with a shaded mask, document frame, and photo review with retake.
- TypeScript passed and the running Expo server served the updated iOS and Android bundles.
- The guide supports manual alignment. Automatic edge detection and perspective correction remain pending. Camera permission, framing, and focus need a physical device walkthrough.

## 2026-12-09 — English, French, and Arabic

- Localized the welcome screen, workspace, scan and review workflows, alerts, and accessibility labels. The language selector is available on each screen and Arabic applies right-to-left layout.
- Removed the app sign-in screen and opened the workspace directly from welcome. The app has no biometric prompt. Expo Go sign-in still applies to the development preview.
- The sample exporter accepts English and French decimal separators and Arabic numeral input while preserving student identifiers.
- TypeScript, the localized sample export, and the running iOS and Android preview bundles passed. Arabic layout still needs a physical device walkthrough.

## 2026-12-09 — Welcome and workspace redesign

- Installed Expo's native UI skill and applied its guidance on safe areas, scrolling, accessible actions, and device preview. Reworked the live app with a white-and-orange palette, greeting mark, sign-in entry, and workspace hero. The existing photo, workbook selection, and sample export flows remain accessible.
- The sign-in entry explains that teacher accounts are pending and keeps the sample workflow separate. Physical device and accessibility walkthroughs are pending.
- TypeScript passed and the running Expo server served the redesigned screen in both iOS and Android bundles. A separate clean export hit a OneDrive reparse-point error in Metro.

## 2026-12-09 — iPhone preview setup

- Updated Expo to SDK 58 and aligned the React Native and Expo package versions for App Store Expo Go. Documented LAN preview and account sign-in.
- TypeScript and the iOS JavaScript bundle passed. npm reported four moderate dependency advisories after installation. Physical iPhone testing is pending.

## 2026-12-09 — Mousaaid app name

- Updated the display name, Expo slug, npm metadata, sample export filename, and project documentation to use Mousaaid.
- Verified app and package metadata agree and the TypeScript check passes.

## 2026-12-09 — Engineering standards for contributors

- Added architecture, import-cycle, security, workbook correctness, performance, accessibility, and verification standards to the root README. Linked the standards from the contributor instructions and mobile README.
- Verified documentation links and tracked diff whitespace. The mobile prototype is the current development priority, with OCR and Massar template verification pending.

## 2026-12-09 — MOS3ED mobile front end

- Astra started the TypeScript, React Native and Expo client. Teachers can select inputs and exercise mark review, Excel saving and sharing with a synthetic class.
- Verified TypeScript compilation, Android and iOS JavaScript bundles, and the sample export's leading-zero ID and numeric decimal mark.
- Native device checks, photo inference, template mapping and Massar import verification remain open. Next integration requires an anonymized template with expected destination cells.

## 2026-12-09 — Model-first execution plan

- Contributor — Astra.
- Changed — added the execution plan, contributor instructions and model register. Selected SQLite for the single-host stage and included export into a supplied workbook.
- Verified — checked repository documentation links and database references. Model execution remains pending.
- Next — implement milestone 1 in services/api and record a real CPU run in the PP-StructureV3 card.

## 2026-12-09 — Initial project structure

- Added the mobile and API boundaries, extraction-result schema, architecture proposal and open-source inventory.
- The initial handoff reported JSON syntax validation. Recognition accuracy and performance are still unmeasured.
