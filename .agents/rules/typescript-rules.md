# TypeScript Rules

**Scope:** Recommended for `**/*.ts`, `**/*.tsx`

## Directives
1. Use strict typing.
2. Do not use `any` unless the exception is explicitly justified in code comments.
3. Prefer small pure functions where practical.
4. Co-locate types with the domain they describe or use shared domain modules when reuse is real.
5. Write tests for non-trivial logic.
6. Use descriptive names over abbreviations.
7. Avoid silent fallthrough behavior.

## Validation
- Typecheck must pass
- Lint must pass
- Tests must map to requirement acceptance criteria where applicable
