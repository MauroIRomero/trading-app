---
description: "SDD phase 1: write or revise a feature spec (delegates to sdd-spec-writer)"
argument-hint: "<feature description | NNN-slug + changes>"
---

Use the **sdd-spec-writer** subagent to write the spec for this request:

$ARGUMENTS

Pass it the request verbatim, plus the feature folder if the request names an
existing one.

When it returns:
1. Show me the feature folder and the summary.
2. If there are `[NEEDS CLARIFICATION]` items, ask me about them (use
   AskUserQuestion when available, one question per item, with the stated
   default as the first option). Then apply my answers to `spec.md` yourself
   and remove the resolved markers.
3. Ask whether the spec is approved. If I approve, set `Status: approved` in
   `spec.md`. Do not start the plan phase.
