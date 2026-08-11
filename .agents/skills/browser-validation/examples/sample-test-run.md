# Example: Browser Validation Test Run

This example shows a complete passing test run for the Data Modeler feature.

## Input: Test Cases from `VALIDATION_PLAN.md`

| Test ID | Feature / Component | Description | Steps to Reproduce | Expected Result | Status |
|---|---|---|---|---|---|
| DM-001 | Schema Ingestion | Verify backend schema loading | 1. Log in as admin<br>2. Navigate to /dashboard/data-modeler | Page loads and correctly lists existing Prisma Models (e.g. `User`, `Role`) | Pending |
| DM-002 | Modeler Interface | Verify creation of drafted objects | 1. Go to Data Modeler<br>2. Draft a new model called `TestProduct`<br>3. Add a field `name` of type `String` | Draft state visibly updates in UI to show `TestProduct` | Pending |
| DM-003 | Prompt Generator | Verify markdown compilation | 1. Draft `TestProduct` in Modeler<br>2. Check the generated Markdown | The markdown panel explicitly states the new object `TestProduct` | Pending |

## Subagent Task Prompt

```
Execute the following test cases:

**DM-001:** Navigate to http://localhost:3500/dashboard/data-modeler.
Log in with admin@company.com / password123 if prompted.
Verify the "Current Backend Schema" section shows models like User, Role, SystemLog.

**DM-002:** Click "Add Model". Rename the model to TestProduct.
Rename the default field to "name" with type String.

**DM-003:** Check the Prompt Compiler panel. Verify it references TestProduct and shows "name: String".
```

## Result: After Subagent Execution

| Test ID | Status | Notes |
|---|---|---|
| DM-001 | **Pass** | All 5 Prisma models visible in sidebar |
| DM-002 | **Pass** | Model renamed and field updated successfully |
| DM-003 | **Pass** | Prompt compiler output includes `TestProduct` and `name: String` |

## Updated `VALIDATION_PLAN.md`

All statuses changed from `Pending` → `Pass`. Feature is verified.
