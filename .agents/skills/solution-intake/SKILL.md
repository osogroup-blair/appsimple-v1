---
name: solution-intake
description: Convert a high-level solution brief into structured strategy documents including PROJECT.md, REQUIREMENTS.md, ROADMAP.md, and STATE.md. Use when asked to seed or refresh a project from a high-level description.
---

# Solution Intake Skill

## Workflow Position
**Upstream:** None — this skill is the **entry point** of the entire development lifecycle. It transforms a problem description into a structured strategy layer.
**Downstream:** `requirements-author` — uses the `PROJECT.md` and `REQUIREMENTS.md` seeded here to decompose scope into atomic, testable requirements.

Use this skill when the project starts from a high-level problem or solution description rather than a mature specification.

## Objective
Transform `docs/SOLUTION_BRIEF.md` into a complete first-pass strategy layer.

## Required Inputs
- `docs/SOLUTION_BRIEF.md`
- `docs/HIGH_LEVEL_SOLUTION_PLAYBOOK.md`

## Outputs
- `docs/PROJECT.md`
- `docs/REQUIREMENTS.md`
- `docs/ROADMAP.md`
- `docs/STATE.md`

## Method
1. Read the brief fully.
2. Normalize the brief into:
   - personas
   - outcomes
   - capabilities
   - workflows
   - business objects
   - constraints
   - open questions
3. Write PROJECT.md with clear Who / Why.
4. Decompose the brief into atomic requirements.
5. Sequence requirements into roadmap phases.
6. Initialize state with current blockers and the recommended next command.

## Rules
- Prefer explicit statements over inference.
- When inferring, label the inference.
- Separate confirmed facts from assumptions.
- Requirements must be atomic and testable.
- Any missing information that affects architecture must appear in `docs/STATE.md`.

## Anti-Patterns
- Do not copy the brief into every file.
- Do not create vague requirements.
- Do not treat aspirational ideas as MVP without justification.
- Do not hide uncertainty in prose.

## Completion Checklist
- PROJECT has real personas and constraints.
- REQUIREMENTS has REQ IDs and Gherkin criteria.
- ROADMAP distinguishes MVP from later phases.
- STATE lists blockers and next action.
