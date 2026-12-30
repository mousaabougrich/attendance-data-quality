# Working on Mousaaid

Read README.md, docs/PLAN.md, the newest entry in CHANGELOG.md and the affected component README before editing. For recognition work also read docs/models/README.md and the extraction schema. These instructions apply to human contributors and coding assistants. When using a chat without repository access, supply those files and bring its proposed changes back for verification.

Apply the Engineering standards in README.md before choosing an implementation. In review, trace affected imports with aliases and re-exports resolved, verify the relevant workflow, and report checks that could not be run. Use synthetic or anonymized fixtures for verification.

Astra coordinates the current milestone. Select the first unfinished task in the plan, identify its inputs and acceptance check, and give each active contributor a distinct deliverable. Keep one owner per file during concurrent work. The coordinator integrates changes and runs the acceptance check before advancing the milestone.

For each coherent change, update the affected component README when its usage changes and prepend a dated entry to CHANGELOG.md. Record the contributor, files or behavior changed, verification actually performed, outstanding issues and next action. Update the plan status when a milestone passes. For each new recognition model or revision, add a model card following the register instructions and link the evidence. Label estimates and untested paths. Keep customer photos, workbook contents, secrets, downloaded weights and local databases outside version control.

Build mobile binaries exclusively through GitHub Actions. Do not run Android or iOS builds on the user’s PC. Use test branches for previews and keep signing material out of Git.
