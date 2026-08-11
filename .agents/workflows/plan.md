# /plan

**Description:** Convert an approved brainstorm into an atomic XML execution plan.

## Steps
1. Read:
   - `docs/REQUIREMENTS.md`
   - `docs/ROADMAP.md`
   - `docs/STATE.md`
   - the approved brainstorm notes
2. Select one requirement or one tightly bounded requirement slice.
3. Create or refresh `docs/PLAN.md` using XML.
4. Ensure the plan:
   - names all touched files
   - includes verification steps
   - includes documentation updates
   - fits into one focused execution session
5. If the requirement is too large, split it and stop.
6. Update `docs/STATE.md` to `PLAN_READY`.
7. Append a plan summary to `docs/SUMMARY.md`.

## Exit Criteria
- `docs/PLAN.md` contains a valid, atomic XML plan
- Scope is narrow enough for safe execution
