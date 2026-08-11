# /execute

**Description:** Implement the currently approved atomic plan.

## Composable Skills
The following skills may be invoked depending on the plan scope:
- `frontend-design` — if the plan includes user-facing screens, forms, or flows
- `database-migration` — if the plan touches schema or durable data
- `testing-framework` — if the plan requires unit or integration test coverage

## Steps
1. Read:
   - `docs/PLAN.md`
   - `docs/STATE.md`
   - relevant requirement(s)
2. Identify which of the composable skills above are needed based on the plan.
3. Load only the needed skills.
4. Execute tasks in order.
5. Keep changes narrowly aligned to the active plan.
6. Generate or update tests as required by acceptance criteria (via `testing-framework`).
7. Do not silently expand scope.
8. If a blocker appears, stop and record it in `docs/STATE.md`.
9. When implementation is complete, update:
   - `docs/STATE.md`
   - `docs/SUMMARY.md`

## Exit Criteria
- Planned code changes are complete
- Tests are added where required
- State and summary are updated
- Ready for `/verify`
