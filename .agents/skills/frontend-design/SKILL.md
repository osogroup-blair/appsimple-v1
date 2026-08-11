---
name: frontend-design
description: Implement accessible frontend experiences aligned to PROJECT personas, requirement acceptance criteria, and UI accessibility rules. Use for screens, flows, forms, states, and component composition.
---

# Frontend Design Skill

## Workflow Position
**Upstream:** Invoked by `execution-planner` when the active plan includes user-facing screen, form, or flow work.
**Downstream:** Must be followed by `browser-validation` — all frontend implementation must be validated in a live browser before the plan phase is considered complete.

Use this skill for user-facing implementation work.

## Objective
Create frontend behavior that is accessible, scoped, and aligned to personas.

## Inputs
- `docs/PROJECT.md`
- `docs/REQUIREMENTS.md`
- relevant UI rules
- active plan

## Method
1. Identify the persona and workflow being served.
2. Identify the minimum UI states required:
   - loading
   - empty
   - success
   - error
3. Prefer clear information hierarchy.
4. Build only the states needed for the active requirement.
5. Ensure validation and error handling are understandable.

## Rules
- Align interactions to persona needs.
- Prefer semantic structure.
- Make required actions obvious.
- Avoid speculative UI complexity.

## Anti-Patterns
- flashy interactions with no user value
- dense forms without grouping
- inaccessible status communication
- building future states before current states are verified
