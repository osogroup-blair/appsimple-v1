# Documentation Rules

**Scope:** Always on

## Directives
1. `docs/STATE.md` must reflect current reality, not intended future state.
2. `docs/SUMMARY.md` is append-only.
3. `docs/PLAN.md` must remain atomic and execution-focused.
4. `docs/PROJECT.md` should only change when strategy changes.
5. `docs/REQUIREMENTS.md` should only change when scope, acceptance criteria, or decomposition changes.
6. If code reveals drift in strategy docs, log it explicitly and either fix the docs or open a blocker.

## Required Cross-References
- When updating user-facing behavior, consult `@/docs/PROJECT.md`
- When implementing a feature, consult `@/docs/REQUIREMENTS.md`
- When choosing scope level, consult `@/docs/ROADMAP.md`
- When starting work, consult `@/docs/STATE.md`
