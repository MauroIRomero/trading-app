---
name: sdd
description: Spec-Driven Development methodology for this repo. Defines the phases (spec → plan → tasks → implement → verify), where SDD artifacts live, their templates, and the rules each phase must follow. Use whenever working on a feature under specs/, or when running any /sdd:* command.
---

# Spec-Driven Development (SDD)

Every non-trivial feature goes through five phases. Each phase produces one
artifact in the feature folder, and each phase only reads the artifacts of the
phases before it. **The artifacts are the source of truth, not the chat.**

| Phase | Owner subagent | Reads | Writes |
|---|---|---|---|
| 1. Spec | `sdd-spec-writer` | request, codebase | `spec.md` |
| 2. Plan | `sdd-architect` | `spec.md`, codebase | `plan.md` |
| 3. Tasks | `sdd-task-planner` | `spec.md`, `plan.md` | `tasks.md` |
| 4. Implement | `sdd-implementer` | all three + code | code, tests, ticks in `tasks.md` |
| 5. Verify | `sdd-verifier` | all + diff | `verification.md` |

## Feature folder

```
specs/
  001-user-avatar-upload/
    spec.md
    plan.md
    tasks.md
    verification.md
```

- Folder name: 3-digit sequence (next free number in `specs/`) + kebab-case slug.
- Never rename a feature folder once it exists.
- If the user names an existing feature (by number or slug), work in that folder.

## Templates

Use the templates in this skill's folder; keep their headings:

- [templates/spec.md](templates/spec.md)
- [templates/plan.md](templates/plan.md)
- [templates/tasks.md](templates/tasks.md)
- [templates/verification.md](templates/verification.md)

## Rules for every phase

1. **Stay in your phase.** The spec says *what* and *why*, never *how*. The plan
   says *how*, never writes production code. Tasks never invent scope that is
   not in the spec or plan.
2. **No silent assumptions.** Subagents cannot ask the user questions. Anything
   ambiguous goes in the artifact's `Open questions` section, marked
   `[NEEDS CLARIFICATION]`, with your best default stated. The main
   conversation surfaces these to the user.
3. **Traceability.** Requirements have IDs (`FR-1`, `NFR-1`), acceptance
   criteria have IDs (`AC-1`), tasks have IDs (`T-01`) and reference the
   requirement/criteria they satisfy. The verifier checks every `AC-*`.
4. **Respect the codebase.** Before proposing anything, look at how the repo
   already does it (folder structure, state management, data fetching, styling,
   test setup) and follow those conventions. Cite the files you modelled on.
5. **Status header.** Each artifact starts with a `Status:` line
   (`draft` → `approved` → `done`). Only the user (via the main conversation)
   moves an artifact to `approved`.
6. **Small, verifiable tasks.** Each task should be completable and testable in
   one sitting, touch a small number of files, and end in a green test/lint/typecheck run.

## Definition of done (checked in phase 5)

- Every `AC-*` in the spec is demonstrably met (test, or a stated manual check).
- All tasks in `tasks.md` are `[x]`.
- Project checks pass (tests, lint, typecheck — whatever the repo has; see
  `package.json` scripts or equivalent).
- No changes outside the files the plan lists, unless justified in `tasks.md` notes.
