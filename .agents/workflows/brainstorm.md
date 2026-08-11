# /brainstorm

**Description:** Produce an implementation approach for a specific requirement or requirement slice.

## Inputs
- Requirement ID or explicit scope
- `docs/PROJECT.md`
- `docs/REQUIREMENTS.md`
- `docs/ROADMAP.md`
- `docs/STATE.md`

## Steps
1. Read the requested requirement and confirm it is in scope for the active phase.
2. Summarize the requirement in implementation-neutral language.
3. Identify:
   - affected workflows
   - affected business objects
   - likely files and modules
   - risks and assumptions
   - test implications
4. Propose the smallest architecture that satisfies the requirement.
5. Note any dependencies or prerequisite requirements.
6. Do **not** write production code in this workflow.
7. Append design notes to `docs/SUMMARY.md`.
8. Update `docs/STATE.md` with `ARCHITECT_REVIEW_PENDING`.

## Exit Criteria
- A clear implementation approach exists
- Risks and assumptions are visible
- The human architect can approve or refine the plan
