---
name: knowledge-synchronizer
description: Audit agent skills and project documentation against recent codebase modifications to detect drift and propose necessary knowledge base sync updates.
---

# Knowledge Synchronizer Skill

## Workflow Position
**Upstream:** Triggered by `browser-validation` — this skill runs only after all core test cases in `VALIDATION_PLAN.md` have a passing status. It is the **final mandatory step** of every execution plan.

**Downstream:** None — this skill produces the terminal artifact `docs/KNOWLEDGE_SYNC_PROPOSAL.md` for human (or orchestrating agent) review. A separate explicit approval step is required before any proposed changes are applied.

**Trigger condition:** All entries in `docs/VALIDATION_PLAN.md` for the current feature must have status `Pass` before this skill is invoked.

**Boundary with `context-auditor`:**
- `context-auditor` audits the **strategy layer** (`PROJECT.md`, `REQUIREMENTS.md`, `ROADMAP.md`, `STATE.md`) and is typically run on demand or periodically.
- `knowledge-synchronizer` audits **feature documentation and agent skill files** immediately following successful validation of a specific feature. It is scoped to the current change, not the full project.

## Objective
To ensure that all documentation (`docs/*.md`, `README.md`, `ARCHITECTURE.md`) and agent instructions (`.agents/skills/**/*.md`) remain perfectly in sync with the executed system behavior.

## Inputs
- Summary of the recent feature changes or structural diffs.
- Existing project documentation files (e.g., `docs/PROJECT.md`, `docs/ARCHITECTURE.md`, `docs/API_REFERENCE.md`).
- Existing agent skill files (`.agents/skills/*`).
- Results of the validation phase.
- `docs/STATE.md` (if it exists — avoid proposing changes that contradict known blockers or in-progress work)

## Output
- A structured proposal document: `docs/KNOWLEDGE_SYNC_PROPOSAL.md`

## Method
1. **Context Extraction:** Review the implementation details of the newly validated feature (e.g., new API endpoints, modified UI screens, new constraints).
2. **Skill Audit:** Parse the `.agents/skills/**/*.md` files to see if any workflows, examples, or requirements contradict the new system state. (e.g., if a new UI tool must be used for schema design, execution-planner needs to know).
3. **Documentation Audit:** Parse project architecture and feature documentation to identify missing descriptions, outdated instructions, or removed functionality.
4. **Drift Detection Analysis:** Use semantic analysis to find undocumented functionality or inconsistent process steps introduced by the recent changes.
5. **Proposal Generation:** Draft `docs/KNOWLEDGE_SYNC_PROPOSAL.md`. DO NOT modify the codebase or documentation files directly. The proposal must contain:
   - **Overview** of the sync run.
   - **Documentation Updates Required:** Exact files, identified issues, and proposed changes.
   - **Agent Skill Updates Required:** Exact files, identified issues, and proposed changes.

## Anti-Patterns
- Silently editing documentation files without generating a proposal for review.
- Skipping the skill audit phase.
- Re-running tests instead of analyzing the documentation diffs.
- Producing vague recommendations (e.g., "Update the docs") instead of explicit "Proposed Change" snippets.
