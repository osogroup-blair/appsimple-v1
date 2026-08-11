# /sync

**Description:** Run a post-validation knowledge synchronization audit.

## Skills Used
- `knowledge-synchronizer`

## Steps
1. Confirm that verification has passed (all `VALIDATION_PLAN.md` entries for the current feature have status `Pass`).
2. Load the `knowledge-synchronizer` skill.
3. Feed it:
   - Summary of the recent feature changes.
   - All `docs/*.md` documentation files.
   - All `.agents/skills/**/*.md` skill files.
   - Results from `docs/VALIDATION_PLAN.md`.
4. Generate `docs/KNOWLEDGE_SYNC_PROPOSAL.md`.
5. Present the proposal for review. Do NOT auto-apply any changes.

## Exit Criteria
- `docs/KNOWLEDGE_SYNC_PROPOSAL.md` exists and is populated
- The proposal has been surfaced for human or architect review
