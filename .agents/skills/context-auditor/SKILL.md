---
name: context-auditor
description: Audit the current repository against PROJECT.md, REQUIREMENTS.md, ROADMAP.md, and STATE.md to detect drift, stale assumptions, missing traceability, or outdated project memory.
---

# Context Auditor Skill

## Workflow Position
**Invocation Pattern:** On-demand. Run this skill periodically or when the strategy layer is suspected to be stale — not tied to a specific feature cycle.

**Boundary with `knowledge-synchronizer`:**
- `context-auditor` targets the **strategy layer**: `PROJECT.md`, `REQUIREMENTS.md`, `ROADMAP.md`, `STATE.md`. It asks "does the code match the plan?"
- `knowledge-synchronizer` targets **agent skills and feature docs** immediately after a validated feature is shipped. It asks "does the knowledge system reflect the new reality?"
- They are complementary and non-overlapping. Both may flag the same file for different reasons.

**Output destination:** `docs/STATE.md` (live drift state) and `docs/SUMMARY.md` (audit log).

Use this skill to keep the strategy layer fresh as code evolves.

## Objective
Detect and surface drift between docs and implementation.

## Inputs
- live codebase
- `docs/PROJECT.md`
- `docs/REQUIREMENTS.md`
- `docs/ROADMAP.md`
- `docs/STATE.md`
- `docs/KNOWLEDGE_SYNC_PROPOSAL.md` (if it exists — avoid re-flagging issues already captured in a pending sync proposal)

## Outputs
- updated `docs/STATE.md`
- appended drift log in `docs/SUMMARY.md`

## Method
1. Identify implemented areas of the codebase.
2. Compare them with documented requirements and roadmap phases.
3. Flag:
   - undocumented implemented behavior
   - documented but missing behavior
   - stale roadmap assumptions
   - missing traceability
4. Recommend doc changes before making them automatically unless the change is mechanical and obvious.

## Rules
- Prefer explicit drift notes over silent edits.
- Distinguish confirmed drift from suspected drift.
- Keep the audit focused and evidence-based.

## Anti-Patterns
- rewriting the strategy layer without evidence
- interpreting temporary experiments as approved scope
- deleting historical context from SUMMARY.md
