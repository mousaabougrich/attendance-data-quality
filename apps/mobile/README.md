# Mousaaid mobile

Read the [engineering standards](../../README.md#engineering-standards) before changing this app.

From this directory run `npm ci` then `npm start -- --go --lan`. For an iPhone preview, install Expo Go for SDK 58, connect the phone to the same Wi-Fi as the PC, and sign in to the same account in Expo Go and with `npx expo login` on the PC. Scan the terminal QR code with the iPhone camera. Run `npm run check` to check TypeScript.

Open the compact language menu in the top bar to choose English, Français, or العربية. The change applies immediately for the current session. Arabic uses a right-to-left layout. Add new interface copy to all three languages in `localization.ts`. Marks accept decimal points, French decimal commas, and Arabic digits and decimal marks.

From the greeting, open the workspace and take a photo or choose one from Photos. The top menu switches the interface language. More opens the sample workbook. Frame all four corners in the camera guide, confirm the photo and press Convert to Excel.

Start the local GPU service from services/api with `.\.venv-paddle\Scripts\python.exe start_backend.py --lan`. Keep Expo and the GPU service on the same LAN as the phone. Expo supplies the host automatically. The development endpoint uses no token. All three languages use PaddleOCR-VL 1.8. The app sends the selected image as a normalized JPEG and creates the workbook locally.

Scroll the extracted table vertically and horizontally to compare names, dates and marks. View photo opens the original image. Review student names is available when a name header is recognized. Save names writes the draft to the workbook. Cancel discards it. Share or save Excel opens the system share sheet for Files or another installed app. The workbook preserves source column order, text IDs and blank cells. Massar template export awaits a representative workbook.

For device acceptance, use a fictional attendance sheet. Check English, French and Arabic layouts, large text, keyboard access and the camera guide. Cancel one name edit, save another, share to Files and reopen the workbook. Compare all cells with the extraction. Disconnect the preview service once and verify Retry retains the selected photo. Record device and actual outcomes in the changelog.

Choose **Read sheet** to process a photo. The preview reports a detected crop and gives specific retake advice for very small, low-contrast or blurry images. After saving corrections, share the reviewed table as Excel or as a landscape PDF. The native print engine creates the PDF on the phone in its temporary cache. Wide tables continue on additional pages with the first column repeated.

## Offline iPhone experiment

The signed native iOS app adds **Read on this iPhone (test)** below the normal scan action. Expo Go supports the PC path only. The test uses llama.rn 0.13.0 and the same official VL 1.8 model and vision projector as the PC. Photos remain on the device throughout this path. The phone bounds the JPEG to 1000 pixels and runs one scan at a time. It reads the full frame; PC page cropping and quality checks are separate. Use a well-framed photo. A failed offline scan never triggers a network retry.

On a Mac with Xcode, run `npm ci` in this directory, then `npx expo prebuild --platform ios`. Open the generated workspace, select the connected iPhone and your signing team. Use a unique bundle identifier if required. Set the Run configuration to Release to embed the JS bundle for the airplane-mode test. Build and run from Xcode. The test bundle identifier defaults to `app.mousaaid.preview`. The runtime includes its iOS framework via its native artifact installer. If dependency lifecycle scripts were blocked and the framework is missing, run `node node_modules/llama.rn/install/download-native-artifacts.js` before installing Pods.

After installation, use Apple's file sharing over USB or the Files app to copy the two existing GGUFs from `services/api/models/vl-1.8-gguf` to the root of Mousaaid's Documents folder on the iPhone. Keep their original filenames. The app checks their sizes and loads them locally. Use the pinned hashes in the model card to verify the source files. No weights are committed or included in the JS bundle.

Disconnect from the PC and enable airplane mode. Open the installed app, select the attendance photo, tap the iPhone test, review the table, and save both formats to Files. Repeat three times. Record the iPhone model, iOS version, seconds shown (includes model loading), peak memory from Xcode Instruments if available, any memory termination and exact absence-to-ID/date counts. Target the same 37 associations on the diagnostic. No physical device result has been recorded yet.

## Offline Android family test

The ARM64 family build embeds the JavaScript bundle, disables updates and removes Android's internet permission. Recognition runs on the phone using the same two pinned PaddleOCR-VL 1.8 files. It currently uses two CPU threads and processes the full frame. A close, clear photo helps. The first test should use a fictional sheet.

Set `MOUSAAID_ANDROID_OFFLINE=1` for both Android prebuild and Gradle. From this directory run `npx expo prebuild --platform android --no-install`, then `.\android\gradlew.bat -p android :app:assembleRelease --max-workers 2 "-PreactNativeArchitectures=arm64-v8a" "-PrnllamaBuildFromSource=false" "-PrnllamaVariants=rnllama,rnllama_v8_2_dotprod,rnllama_v8_2_dotprod_i8mm"` with JDK 17 and the Android SDK installed. Use a dedicated test signing key when distributing the APK. Generated native files and signing keys stay local. On Windows, use a short Gradle cache path such as a local drive mapping to avoid Ninja filename limits. Offline prebuild shortens the CMake output paths for the app and its native libraries.

Send the signed APK and both original GGUF files together. Unpack them locally on the phone. The two model files occupy 1.82 GB and are imported into private app storage. Allow space for both the original and the imported copies during setup. Install Mousaaid Offline, select a photo and tap **Read sheet**. Follow **Import model files** to choose the model and then the projector. Tap **Read sheet** again. Both the import and recognition can run in airplane mode. Tap **Save Excel** or **Save PDF** and pick a folder on the phone.

Record the phone model, Android version, scan time shown on screen, any memory failure, and whether the exported student/date cells match the original. Test several consecutive scans and open both exported formats before relying on the package with real data.
