---
description: "SDD phase 3: break an approved plan into tasks (delegates to sdd-task-planner)"
argument-hint: "<NNN-slug>"
---

Feature: $ARGUMENTS

1. Resolve the feature folder under `specs/`. If `plan.md` is not
   `Status: approved`, tell me and stop.
2. Use the **sdd-task-planner** subagent to write `tasks.md`.
3. Show me the task list (IDs and titles by group) and any coverage gaps it
   reported. If there are gaps, have the subagent fix them before continuing.
4. Ask whether the tasks are approved. If I approve, set `Status: approved`.
