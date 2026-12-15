---
description: "Run the full SDD pipeline (spec → plan → tasks → implement → verify) with subagents"
argument-hint: "<feature description> [--auto]"
---

Feature request: $ARGUMENTS

You are the **orchestrator** of the SDD workflow described in the `sdd` skill.
You coordinate; the subagents do the work. Don't write specs, plans or code
yourself; only small edits to apply my answers or flip `Status:` lines.

Run the phases in order. Each one is the same as its single-phase command:

1. **Spec**: follow `/sdd:spec` with this request (sdd-spec-writer).
2. **Plan**: follow `/sdd:plan` (sdd-architect).
3. **Tasks**: follow `/sdd:tasks` (sdd-task-planner).
4. **Implement**: follow `/sdd:implement ... all` (sdd-implementer, group by group).
5. **Verify**: follow `/sdd:verify` (sdd-verifier, with up to 2 fix loops).

## Approval gates
- By default, **stop for my approval after Spec and after Plan** (ask open
  questions there too). Tasks, Implement and Verify then run without stopping
  unless something is blocked or fails.
- If the request contains `--auto`: don't stop at gates. Resolve open
  questions with their stated defaults, record each one under a `## Decisions
  taken automatically` section in the artifact, set statuses to `approved`
  yourself, and run straight through. Still stop on blocked tasks or a final FAIL.

## Progress
Use the task list to track the five phases. Between phases, give me one line
each: what was produced and where. At the end: the feature folder, the
verification result, files changed, and a suggested commit message.
