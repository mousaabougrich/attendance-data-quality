# Roster reconciliation experiment

The local runner accepts a JSON roster and assessment. Its review report contains every expected student ID. It retains unmatched OCR observations and keeps fuzzy name suggestions separate from grade assignment. An exact name without an observed ID requires confirmation. Duplicate observations, conflicting names and IDs, and invalid grades hold the assignment for review. Candidate grades still require teacher confirmation.

## Measured on 2026-12-09

Twelve focused reconciliation tests pass, covering missing and reordered rows, duplicate names and IDs, uncertain names, identity conflicts, zero and blank values, invalid numeric values, Arabic decimals, and leading-zero IDs.

The horizontal rule detector now accepts long surviving line segments on damaged rows. On the existing seven-condition synthetic diagnostic, the broken-separator case improved from two exported rows and 0/3 exact pairs to three exported rows, 3/3 marks and 2/3 exact name-mark pairs. A surname remains misread. The pen-scratch image now produces reviewable rows, with 0/3 exact pairs. Other diagnostic counts remain unchanged. No wrong emitted row was unflagged in this tiny diagnostic.

These checks exercise one printed English fixture. Real photos, handwritten marks, Arabic text accuracy, field correction time and Massar import are still unmeasured. The roster logic controls assignment but does not improve unreadable text.
