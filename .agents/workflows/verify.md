# /verify

**Description:** Validate that the implemented slice satisfies acceptance criteria and quality expectations, then synchronize the knowledge base.

## Skills Used
- `browser-validation` — executes UI test cases from `docs/VALIDATION_PLAN.md`
- `knowledge-synchronizer` — audits docs and skills for drift after tests pass

## Steps
1. Read the relevant requirement and acceptance criteria.
2. Run code-level verification:
   - typecheck
   - lint
   - unit tests (via `testing-framework` skill if applicable)
3. Run browser-level verification:
   - Load the `browser-validation` skill.
   - Execute every test case in `docs/VALIDATION_PLAN.md` for the current feature via a `browser_subagent`.
   - If a core test fails: debug, fix, and re-run. Do NOT proceed until core tests pass.
   - Log unrelated bugs to `docs/BUG_BACKLOG.md`.
4. Map verification evidence back to acceptance criteria.
5. If verification fails:
   - Log failure.
   - Update `docs/STATE.md`.
   - Do not claim completion.
6. If verification succeeds:
   - Mark the requirement slice complete in `docs/STATE.md`.
   - Append detailed results to `docs/SUMMARY.md`.
   - **Invoke the `knowledge-synchronizer` skill** to generate `docs/KNOWLEDGE_SYNC_PROPOSAL.md`.

## Exit Criteria
- Acceptance criteria status is explicit
- `VALIDATION_PLAN.md` test statuses are updated
- `KNOWLEDGE_SYNC_PROPOSAL.md` has been generated (if verification passed)
- Remaining issues are explicit
- The requirement is either verified or blocked
