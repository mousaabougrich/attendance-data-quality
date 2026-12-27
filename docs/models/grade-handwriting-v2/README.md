# Grade handwriting v2

Builds without HOGDescriptor use a NumPy histogram with OpenCV Sobel gradients and require a fresh fit. In a separate replay under OpenCV 4.10 with the native descriptor disabled, the fallback gave 698/712 correct, introducing one error. The numbers below use the native descriptor.

2026-12-27. Experimental review suggestions only. No phone integration. The [grid v1 configuration](../grade-grid-v1/README.md) and [base model, checksums and licenses](../paddle-vl18/README.md) are unchanged. No LoRA in this reader. The local second stage uses [OpenCV 4.10](https://github.com/opencv/opencv/tree/4.10.0) ([license](https://github.com/opencv/opencv/blob/4.10.0/LICENSE)), NumPy and original code. There are no additional downloaded or serialized weights.

Run the synthetic tests in the service README. On the original Windows profile only, from the repository root use the GPU environment to run `python -B "$HOME/AppData/Local/Mousaaid/Models/v4/benchmark/grid_v2_gpu.py"` then the adjacent score_handwriting_v2.py. The GPU script reuses existing encrypted page results if present. Original benchmark batch 01, review 01. No private files in Git.

PaddleOCR-VL on RTX 3050 Laptop CUDA produced identical baseline grades on rerun, 7.77, 7.53 and 6.59 seconds. CPU second stage rectifies cells, trims edges, normalizes ink and centers foreground on 48 × 32. Use normalized gradient histograms (8 × 8 cells, 16 × 16 blocks, nine bins), kernel ridge with exp(3 × (cosine − 1)) and regularization 0.2. A class score advantage of at least 0.5 suggests a replacement. Absent classes have score zero. This can disadvantage legitimate unfamiliar values. The margin is uncalibrated. Disagreement always requires review. Missing readings stay empty.

Photos 1 and 2 appear to repeat the same sheet. Grouped five-fold development predictions hold out the same flattened cell index modulo five in both photos. Settings selected on these folds. The third photo used only training labels from the first two, with settings fixed before applying the classifier. It has been benchmarked previously. Timings are single observations. Second-stage scoring of the third photo including grid detection took about 0.34 seconds excluding fitting. Peak memory and phone timing unknown.

| Photo | Baseline correct | Suggested correct | Reviewed numeric |
|---|---:|---:|---:|
| 1 | 263 | 272 | 276 |
| 2 | 264 | 270 | 274 |
| 3 | 155 | 157 | 162 |

Nine wrong positions recurred across the two development photos. Contrast, zoom and fine-tuning did not reliably fix them. The second reading corrected 17 without new observed errors, giving 699/712 exact (98.17%). Twelve wrong numbers remain, eight flagged among 108 disagreements, and one missing reading. All 208 confirmed blanks remained empty. Excluded 55 unclear positions, 52 of which received numeric predictions. No teacher verification or student matching. Require independent, teacher-confirmed examples with unfamiliar values before relying on this method.
