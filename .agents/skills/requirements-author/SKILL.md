---
name: requirements-author
description: Turn a solution scope, project intent, or feature request into atomic requirements with REQ IDs, user stories, dependencies, and Given/When/Then acceptance criteria.
---

# Requirements Author Skill

## Workflow Position
**Upstream:** `solution-intake` — produces the `PROJECT.md`, `ROADMAP.md`, and initial `REQUIREMENTS.md` that this skill refines.
**Downstream:** `execution-planner` — consumes the atomic requirements produced by this skill to build a concrete implementation plan.

Use this skill whenever scope must be decomposed into implementation-ready requirements.

## Objective
Produce small, testable, traceable requirements.

## Inputs
- `docs/PROJECT.md`
- `docs/SOLUTION_BRIEF.md`
- feature notes or architect instructions

## Output
- Updated `docs/REQUIREMENTS.md`

## Method
1. Identify the user or operator affected.
2. Identify the precise intent.
3. Identify the specific value created.
4. Split large capabilities into atomic stories.
5. Write Gherkin acceptance criteria.
6. Add dependencies only when real.

## Rules
- One requirement should represent one coherent capability slice.
- If a story cannot be verified, it is not ready.
- If a story contains "and" multiple times, it may be too large.
- Prefer stable IDs and additive updates.

## Anti-Patterns
- Epics disguised as requirements
- Technical implementation tasks written as user value
- Acceptance criteria that describe code instead of behavior
