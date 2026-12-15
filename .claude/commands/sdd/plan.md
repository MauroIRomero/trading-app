---
description: "SDD phase 2: technical plan from an approved spec (delegates to sdd-architect)"
argument-hint: "<NNN-slug> [extra guidance]"
---

Feature and guidance: $ARGUMENTS

1. Resolve the feature folder under `specs/` (by number or slug; if none was
   given, use the most recent folder whose `spec.md` is approved and has no
   `plan.md`). If `spec.md` is not `Status: approved`, tell me and stop.
2. Use the **sdd-architect** subagent to write `plan.md`, passing the folder
   path and any extra guidance.
3. When it returns, show me the approach summary and the files to be touched.
   Ask me about any `[NEEDS CLARIFICATION]` items and apply the answers to
   `plan.md` yourself.
4. Ask whether the plan is approved. If I approve, set `Status: approved`.
   Do not start the tasks phase.
