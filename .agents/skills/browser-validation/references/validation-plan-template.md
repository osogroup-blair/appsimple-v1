# Validation Plan Template

Use this table format for all test cases in `docs/VALIDATION_PLAN.md`.

## Table Structure

```markdown
| Test ID | Feature / Component | Description | Steps to Reproduce | Expected Result | Status |
|---|---|---|---|---|---|
| XX-001 | Feature Name | What is being verified | 1. Step one<br>2. Step two | Success condition | Pending |
```

## Field Definitions

| Field | Description |
|---|---|
| **Test ID** | Unique identifier using the pattern `{PREFIX}-{NNN}` (e.g., `DM-001`, `AUTH-003`) |
| **Feature / Component** | The feature area or UI component under test |
| **Description** | Brief statement of what the test verifies |
| **Steps to Reproduce** | Exact browser steps, separated by `<br>` for table formatting |
| **Expected Result** | Observable success condition — what should the user see? |
| **Status** | One of: `Pending`, `Pass`, `Fail`, `Blocked` |

## Status Lifecycle

```
Pending → Pass    (test executed, result matches expected)
Pending → Fail    (test executed, result does NOT match expected)
Pending → Blocked (cannot execute due to external dependency)
Fail    → Pass    (after debug and re-run)
```

## Rules
- Test IDs must be stable — never reuse a retired ID.
- Steps must be specific enough for a `browser_subagent` to execute without interpretation.
- "Expected Result" must be observable in the DOM or browser console — not internal logic.
