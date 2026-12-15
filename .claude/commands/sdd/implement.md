---
description: "SDD phase 4: implement tasks, one group per sdd-implementer run"
argument-hint: "<NNN-slug> [T-03 | group 2 | all]"
---

Feature and scope: $ARGUMENTS

1. Resolve the feature folder. If `tasks.md` is not `Status: approved`, tell
   me and stop.
2. Work out which tasks to run: the IDs/group I gave, or every unchecked task
   if I said "all" or gave nothing.
3. Go **group by group, in order**. For each group, start one
   **sdd-implementer** subagent with the feature folder and that group's task
   IDs. If a group has several `[P]` tasks touching disjoint files, you may run
   one implementer per `[P]` task in parallel.
4. After each group, read `tasks.md`. If any task is `[!]` blocked, stop and
   show me the blocker from `Notes`.
5. Keep your own context small: don't re-read the code the implementers wrote;
   rely on their reports and `tasks.md`.
6. When all requested tasks are `[x]`, give me a short summary and suggest
   running `/sdd:verify`.
