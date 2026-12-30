# Mousaaid mobile

### Teacher’s Desk

Use Take a photo or Choose from photos to read any table. Grade grid on offline Android offers both sources and prioritizes the original 25 × 13 scan. Excel template guides you to scan the roster first, then highlights the workbook picker in the result. Open the profile button to practice or sign out. On the desktop-connected preview use fictional data only.

In Review grades the upper four rows show individual photo crops and the lower four show the values to export. The orange outlines point to the same position. Select any position, edit or confirm, or go to the next pending cell. Rows and columns stay in visual order for all languages. View full sheet opens the overview and its flagged filter. The gallery icon shows the original. Row numbers are positions, not student identities. Verify them against the source.

### Device protection

Build the Android APK with GitHub Actions only. On a protected device, tap Unlock Mousaaid. Android 11+ accepts Class 3 fingerprint or face authentication and the device PIN, pattern or password. Older Android versions offer a separate system credential button. Native iOS uses Face ID, Touch ID or passcode. Expo Go stays a demo for fictional records. Android system prompts and iOS LocalAuthentication keep biometric templates and passcodes outside the app. Anyone enrolled on the device or who knows its screen lock can unlock this workspace. It does not identify individual teachers.

After two minutes in the background the workspace closes and unsaved work is discarded. Save before switching apps. Android blocks screenshots where supported, disables backup and device transfer, and restricts permissions to camera, system authentication and vibration. Scan workbooks use private cache. Camera and picker copies and temporary workbooks are cleaned up on normal disposal. A crash may leave cached copies. Files explicitly saved or shared and old versions' files remain outside this cleanup. The app does not provide separate file encryption.

On a physical phone, test cancellation, failed unlock, no screen lock, biometric and credential success, logout, return after 120 seconds, screenshot and recents, camera, system gallery and offline export. Check exported files remain readable after logout. Use synthetic data. A new disposable signing key can require a fresh install. Save any required files before uninstalling.

### Android grade review pilot

For a repeatable offline check, run `python grade_fixture.py --render grade-check.png` with Pillow 11+ in a temporary output location. Open the fictional image from the phone gallery in airplane mode. Confirm that A1 is 12.5, B1 is blank, E8 is zero and M25 is 16.5. Test a correction, restore the expected value, then save Excel. Run `python grade_fixture.py --check /path/to/export.xlsx` with openpyxl. Expect 325/325 numeric or blank matches. Record manual edits separately because corrected workbooks measure the review workflow, not raw recognition.

Use **Grade grid** then **Read grades · 25 × 13** on the original, complete landscape sheet with its heading at the top. Portrait captures are rotated counterclockwise. This option expects one header and 25 student rows, with 13 grades followed by a separate field. For other layouts use the standard scanner. The pilot exports grades only in visual order, without names, IDs or header rows. Check the first and last rows against the original before exporting.

Tap a crop to correct or confirm a grade. Empty and invalid readings and handwriting disagreements are flagged. After eight numeric confirmations spanning multiple grades, OpenCV compares handwriting using only current-session confirmations. Suggestions never replace a value. A disagreement involving an unfamiliar grade or a missing handwriting sample requires visual review without a numeric suggestion. Saving waits for the current comparison and opens pending disagreements before export. Inspect unflagged cells too. Excel accepts blanks or grades from zero to twenty. No grade workbook is written until you choose a destination. Confirmations are discarded on leaving the review screen.

Rebuild Android with the local Expo module under modules/mousaaid-grid. Verify autolinking, the bundled OpenCV library and both GGUF assets. Test in airplane mode with a fictional sheet. Measure accuracy and memory on-device before relying on these suggestions. Desktop results cannot establish phone accuracy.

The PC preview uses the development bundle's protocol and private IPv4 address on port 8082. It rejects public hosts, redirects and release builds. Ordinary LAN sessions still use unencrypted HTTP for fictional data only. Use the offline APK for on-device scans. File saves and model moves finish before the app confirms success. Run `node --test *.test.mjs` to exercise the preview restrictions and interrupted setup as well as the interface and table tests.

Read the [engineering standards](../../README.md#engineering-standards) before changing this app.

From this directory run `npm ci` then `npm start -- --go --lan`. For an iPhone preview, install Expo Go for SDK 58, connect the phone to the same Wi-Fi as the PC, and sign in to the same account in Expo Go and with `npx expo login` on the PC. Scan the terminal QR code with the iPhone camera. Run `npm run check` to check TypeScript.

Mousaaid starts in the phone's language when it supports English, Français or العربية. The top menu changes it immediately and saves the selection locally. Arabic controls read right to left. Each cell follows its own text direction and the columns stay in the order of the photo. Add interface copy to all three languages in `localization.ts`. Structured marks accept decimal points, French decimal commas and Arabic digits and decimal marks.

Only in the development preview, use `admin` in both demo fields to enter the workspace. This is a local simulation with no account, stored credentials or server authorization. Sign out from the workspace to reset the demo. The system appearance selects the light or dark palette. Camera capture always uses a dark viewfinder for contrast.

Drag horizontally across the scanner or camera to rotate its 3D mesh. Expo GL renders on first display and on drag. A bundled render covers startup and unavailable graphics contexts. The gallery and sample shortcuts use static renders of the corresponding meshes in `scanner-model.ts`. Run `node --test design.test.mjs table-review.test.mjs` to check geometry, credentials, language coverage and review behavior.

The offline build extracts native libraries at installation. Android release builds must keep the Expo GL view constructor and native flush callback in `mousaaid-rules.pro`. Regenerate the Android project after changes to app.config.js. Verify the login screen on initial launch and after a force-stop before testing scans.

Choose the camera, gallery or sample class directly in the workspace. Frame all four corners in the camera guide, confirm the photo and press **Read sheet**.

Start the local GPU service from services/api with `.\.venv-paddle\Scripts\python.exe start_backend.py --lan`. Keep Expo and the GPU service on the same LAN as the phone. Expo supplies the host automatically. The development endpoint uses no token. All three languages use PaddleOCR-VL 1.8. The app sends the selected image as a normalized JPEG and creates the workbook locally.

Scroll the extracted table vertically and horizontally to compare names, dates and marks. View photo opens the original image. Tap any cell, including a blank, to correct it. Split digits such as `1 4.5` receive a review label. The app never joins them automatically. Review student names is available when a name header is recognized. Check IDs even when they appear to the right of names. Save writes the correction to Excel and the PDF preview data. Cancel discards the draft. Share or save Excel opens the system share sheet for Files or another installed app. The workbook preserves source column order, literal OCR text IDs and blank cells. Massar template export awaits a representative workbook.

For device acceptance, use a fictional attendance sheet. Check English, French and Arabic layouts, large text, keyboard access and the camera guide. Cancel one name edit, save another, share to Files and reopen the workbook. Compare all cells with the extraction. Disconnect the preview service once and verify Retry retains the selected photo. Record device and actual outcomes in the changelog.

The preview reports elapsed time and detected crops and gives specific retake advice for very small, low-contrast or blurry images. After saving corrections, share the reviewed table as Excel or as a landscape PDF. The native print engine creates the PDF on the phone in its temporary cache. Wide tables repeat the recognized ID column (otherwise the first column) and the recognized name on every page band.

Run `node --test table-review.test.mjs` with Node 24 and `python test_exports.py -v` with openpyxl after installing mobile dependencies. The latter reopens synthetic XLSX files and checks the HTML sent to native printing. Device printing and sharing still require a phone. Use Expo Go for this LAN preview on either platform. An existing offline APK cannot connect to the PC.

## Scan, check and fill a roster

Install the locked dependencies and rebuild native apps for the added WebView. A local canvas processes a bounded JPEG before recognition. It looks for four contrasting page edges, corrects perspective and reduces uneven lighting. Compare the adjusted preview with the original before reading. If the boundary is unclear the full frame is kept. Use the original if a crop clips a margin or loses pale handwriting. The preview falls back to the original on timeout or processing failure.

Tap **Review** with the count to inspect the first flagged cell alongside the original photo. Correct and save, then repeat. Flags are rules for questionable names, missing or duplicate IDs, marks outside 0–20, split digits, unreadable text and unexpected symbols under recognized attendance headers. They are not calibrated probabilities. Saving a non-ID cell can acknowledge a warning. Fix duplicate IDs in the table. Always check student and date alignment yourself. Marks retain the teacher’s notation.

Choose **Use Excel template** after scanning a sheet with an ID header. Select a simple .xlsx file, the worksheet and a pair of labelled columns. Choose **Map another column** for additional pairs, up to 12. Review the student IDs, names, target addresses and values, then **Export a copy**. The template stays local. Blank source values skip writes. Exact trimmed IDs must match, including leading zeros. Use text IDs and plain text headers. Grade columns accept decimal commas and Arabic digits. Other values are written as literal text.

Limits include 2 MB compressed, 6 MB expanded, 650 rows, 60 columns and 12,000 populated or styled cells on a simple unprotected worksheet without merges. Duplicate or unmatched IDs, uncertain question marks and occupied destination cells block the mapping. This fills an existing roster and does not append new students. Official Massar compatibility and physical device performance remain unverified. Test with fictional data first.

## Offline iPhone experiment

The signed native iOS app adds **Read on this iPhone (test)** below the normal scan action. Expo Go supports the PC path only. The test uses llama.rn 0.13.0 and the same official VL 1.8 model and vision projector as the PC. Photos remain on the device throughout this path. The phone bounds the JPEG to 1000 pixels and runs one scan at a time. It reads the selected preview. Additional PC quality checks are separate. Use a well-framed photo. A failed offline scan never triggers a network retry.

On a Mac with Xcode, run `npm ci` in this directory, then `npx expo prebuild --platform ios`. Open the generated workspace, select the connected iPhone and your signing team. Use a unique bundle identifier if required. Set the Run configuration to Release to embed the JS bundle for the airplane-mode test. Build and run from Xcode. The test bundle identifier defaults to `app.mousaaid.preview`. The runtime includes its iOS framework via its native artifact installer. If dependency lifecycle scripts were blocked and the framework is missing, run `node node_modules/llama.rn/install/download-native-artifacts.js` before installing Pods.

After installation, use Apple's file sharing over USB or the Files app to copy the two existing GGUFs from `services/api/models/vl-1.8-gguf` to the root of Mousaaid's Documents folder on the iPhone. Keep their original filenames. The app checks their sizes and loads them locally. Use the pinned hashes in the model card to verify the source files. No weights are committed or included in the JS bundle.

Disconnect from the PC and enable airplane mode. Open the installed app, select the attendance photo, tap the iPhone test, review the table, and save both formats to Files. Repeat three times. Record the iPhone model, iOS version, seconds shown (includes model loading), peak memory from Xcode Instruments if available, any memory termination and exact absence-to-ID/date counts. Target the same 37 associations on the diagnostic. No physical device result has been recorded yet.

## Offline Android family test

The **Code quality** workflow runs the synthetic Python suite and a temporary SonarQube Community Build server on the hosted runner. Run it manually to inspect findings without compiling the APK. Download **quality-report** within seven days for Python coverage and SonarQube issues. Each scan starts with an empty history, so a passing new-code gate alone cannot establish overall quality. An empty scan, a failed gate or any open blocker also stops packaging. Pull requests check newly introduced high and critical dependency risks. The APK job runs alongside analysis and packaging waits for both to pass.

Open [Android offline](https://github.com/mousaabougrich/attendance-data-quality/actions/workflows/android.yml) and choose **Run workflow** on main. Mobile pushes to main run the same pipeline. Pull requests run checks only. After both jobs pass, download **Mousaaid.apk** from the run summary within three days. The intermediate runtime is only for the packaging job.

Each cloud run generates a fresh test key. Use a clean test device or profile. Android cannot update a differently signed installation in place. Export any work before uninstalling a previous build. The family signing key stays local. The pipeline verifies the package and requires an airplane-mode phone test to confirm recognition.

The ARM64 family build embeds the JavaScript bundle, disables updates and removes Android's internet permission. Recognition runs on the phone using the same two pinned PaddleOCR-VL 1.8 files. It currently uses two CPU threads and processes the selected preview. A close, clear photo helps. The first test should use a fictional sheet.

The workflow supplies the offline configuration for native generation and compilation. Use only the final signed artifact.

The packager checks the offline config, embedded loader, native reader, APK signature, alignment, manifest permissions and model SHA-256 values before publishing the output. Run `node --test android-models.test.mjs` for simulated interruption, reuse and low-space cases. Keep the installer under 2 GB and test the actual signed file on ARM64 hardware.

Send only the final **Mousaaid.apk**. Allow roughly 6 GB free before downloading for the installer, installed package and private model copies. Install, turn on airplane mode, unlock with the device prompt, choose a photo and tap **Read sheet**. Keep the app open while the first scan streams 1.82 GB from the APK into private storage. No PC, downloads, or model selection are needed. Later scans reuse the files. After an interrupted setup, retry to resume from the last complete file. Tap **Save Excel** or **Save PDF** and choose a folder. Delete the downloaded APK after installation to reclaim space. Earlier builds that imported files manually may still store their own copies.

Record the phone model, Android version, scan time shown on screen, any memory failure, and whether the exported student/date cells match the original. Test several consecutive scans and open both exported formats before relying on the package with real data.
