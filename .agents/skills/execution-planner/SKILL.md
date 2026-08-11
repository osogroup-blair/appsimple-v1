---
name: execution-planner
description: Convert approved requirements into narrow XML execution plans that fit within a single focused agent session and include explicit verification and documentation updates.
---

# Execution Planner Skill

Use this skill when a requirement is approved and ready to become an atomic plan.

## Workflow Position
**Upstream:** `requirements-author` produces the requirement this skill consumes.
**Downstream:** Composes one or more implementation sub-skills, then mandates `browser-validation`, then mandates `knowledge-synchronizer`.

```
requirements-author
       ↓
execution-planner  ──► frontend-design      (if UI work is in scope)
                   ──► database-migration   (if schema or data changes are in scope)
                   ──► testing-framework    (if unit/integration tests are needed)
                           ↓
                   browser-validation       (always required — validates behavior in browser)
                           ↓
                   knowledge-synchronizer   (always required — runs after validation passes)
```

## Objective
Generate `docs/PLAN.md` as a small, explicit, executable plan.

## Inputs
- `docs/REQUIREMENTS.md`
- `docs/ROADMAP.md`
- `docs/STATE.md`
- approved brainstorm notes

## Output
- Updated `docs/PLAN.md`
- Updated `docs/VALIDATION_PLAN.md` (via `browser-validation` skill — generated during planning)
- Updated `docs/KNOWLEDGE_SYNC_PROPOSAL.md` (via `knowledge-synchronizer` skill — generated after validation passes)

## Method
1. Confirm the requirement is active and in scope.
2. Identify the smallest useful implementation slice.
3. Identify which sub-skills are needed for this slice: `frontend-design`, `database-migration`, `testing-framework`.
4. Define exact files to touch per sub-skill.
5. Define exact verification steps.
6. Invoke `browser-validation` to generate explicit test cases in `VALIDATION_PLAN.md` **before any code is written**.
7. Add a final mandatory step: invoke `knowledge-synchronizer` after all validation tests pass.
8. Define exact state and summary updates.
9. Stop if the plan is too large — split into phases.

## Rules
- One requirement or tightly bounded slice at a time.
- Every task must trace back to a requirement.
- Every plan must include browser verification via `browser-validation`.
- Every plan must end with a knowledge sync via `knowledge-synchronizer`.
- Every plan must include state maintenance.
- **SANDBOX RULE**: All diagnostic, test, and verification scripts MUST be planned and created in the `.scratch/` directory. Never place them in production or module directories (e.g., `services/api-gateway`).

## Anti-Patterns
- Plans that say "implement feature" without naming specific files or checks
- Plans that span multiple unrelated requirements
- Plans without validation test cases
- Plans that end at validation without invoking `knowledge-synchronizer`
