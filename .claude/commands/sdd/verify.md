---
description: "SDD phase 5: verify a feature against its spec; loop fixes up to twice"
argument-hint: "<NNN-slug>"
---

Feature: $ARGUMENTS

1. Resolve the feature folder.
2. Use the **sdd-verifier** subagent to verify it and write `verification.md`.
3. If the result is **FAIL** with blocker/major findings:
   - Append the findings to `tasks.md` as new tasks (`T-FIX-1`, …) in a
     `Group — Verification fixes`, each referencing the finding.
   - Use **sdd-implementer** to fix them, then run **sdd-verifier** again.
   - Do this at most **2 times**. If it still fails, stop and show me the
     remaining findings.
4. On **PASS**, set `Status: done` on spec.md, plan.md and tasks.md and show me
   the verification summary. Don't commit; suggest a commit message instead.
