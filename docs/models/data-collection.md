# Recognition evaluation collection

Use fictional class lists completed by consenting writers and photographed with the target phones. Keep original images and student workbooks outside version control. Begin with a small pilot before expanding toward 100 distinct sheets and ten writers.

For each original sheet record a source-sheet ID, writer ID, template-family ID and script. For each photograph record device, image hash, capture conditions and its source-sheet ID. Label each visible student ID, name and assessment cell with its polygon, literal transcription, interpreted value and legibility. Represent blank, unreadable, crossed-out and absent separately. A hidden value in the expected workbook must not become readable ground truth for a photo that obscures it.

Assign writers and template families to development, validation and held-out test groups before generating augmented photographs. Keep every photograph and transformation of an original sheet in its assigned group. Freeze and version the manifest with model configuration and weight hashes for each comparison.

Include small decimals, zero, 20, blanks, duplicated names, reordered students, extra assessments, faint writing, broken borders, pen scratches, folds, shadows, glare and incomplete captures. Include Arabic, French and mixed-script names and the numeral forms used by the intended teachers.

Score exact student-ID–assessment–mark triples against the roster. Report unresolved, extra and missing students; wrong unflagged triples; review and retake rates; teacher correction time; and capture-to-review latency. Keep condition, language and writer-level breakdowns. An engine that rejects most images needs its rejection rate reported alongside accuracy.

Real handwriting, authentic phone noise and a representative Massar template are still required inputs. Synthetic fixtures exercise code regressions and do not establish field accuracy.

## Score a phone pilot

Collect 10–20 original consented photos of fictional sheets. Store the manifest, originals and saved HTTP responses together under ignored artifacts. Create one JSON list entry per photo. A minimal labeled entry looks like this:

```json
{"source":"fictional-01","split":"development","script":"Latin","table":[["ID","Nom","22 Aug"],["001","Sara","A"]],"header":0,"id_column":0,"name_column":1,"date_columns":[2],"absence":"A","result":"photo-01.json","warm_seconds":[2.0,2.1,2.0]}
```

Positions are zero-based in the full extracted table, including any title rows. Record a failed response as an empty table. Transcribe labels from the sheet before inspecting predictions. Use measured warm timings only. From services/api run `python score_phone_pilot.py artifacts/pilot/manifest.json --split development`, then use `--split held-out` for the frozen comparison. The scorer rejects source leakage, counts missing and extra marks, verifies student/date labels at each expected position, and reports exact names and character error rate per script. Group mixed-script pages separately. Promote a name change only if held-out spelling improves and attendance placement has no new errors.
