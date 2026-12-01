---
name: bug-fix
description: Streamlines bug fixing by creating a GitHub issue first, then a feature branch for implementing and thoroughly testing the solution before merging. Use when the user asks to fix a specific bug end-to-end with an issue, branch and PR.
author: danielscholl
source: https://github.com/ccplugins/awesome-claude-code-plugins/tree/main/plugins/bug-fix
version: 1.0.0
---

Understand the bug: $ARGUMENTS

Before Starting:
- GITHUB: create an issue with a short descriptive title.
- GIT: checkout a branch and switch to it.

Fix the Bug:
- Reproduce it first (a failing test where possible — `bun test` in `apps/ws-backend`).
- Fix the root cause, then run type checks (`bun run check-types`) and tests.

On Completion:
- GIT: commit with a descriptive message.
- GIT: push the branch to the remote repository.
- GITHUB: create a PR and link the issue.
