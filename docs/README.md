---
document_type: docs-index
status: active-template
last_updated: 2026-03-15
tags:
  - strategy-layer
  - source-of-truth
  - onboarding
---

# docs/ Overview

This directory is the **Strategy Layer** of the workspace. It should answer:

- **Who** is the product for?
- **Why** does it exist?
- **What** must be built?
- **When** should different capabilities be delivered?
- **Where** is the project right now?
- **How** should the next execution step be carried out?

## File Roles

- `SOLUTION_BRIEF.md` — raw high-level solution description
- `PROJECT.md` — vision, personas, problem, goals, constraints, value, boundaries
- `REQUIREMENTS.md` — atomic user stories and acceptance criteria
- `ROADMAP.md` — phased scope and delivery sequencing
- `STATE.md` — current project memory and finite-state marker
- `PLAN.md` — current atomic execution plan in XML
- `SUMMARY.md` — append-only audit history
- `HIGH_LEVEL_SOLUTION_PLAYBOOK.md` — instructions for converting a brief into the strategy layer

## Golden Rules

1. Write for machine interpretation first, human readability second.
2. Be specific. Do not use vague language when a measurable statement is possible.
3. Keep requirements atomic and traceable.
4. Treat stale docs as a defect.
5. If code and docs diverge, update the docs or open a blocker immediately.
