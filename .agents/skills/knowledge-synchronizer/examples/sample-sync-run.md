# Example: Knowledge Sync Run

This example shows a completed sync audit after the Data Modeler feature was validated.

## Context
**Feature validated:** Data Modeler Phase 1 MVP
**Changes made:**
- New API endpoint: `GET /schema` (Prisma AST parser)
- New Admin UI page: `/dashboard/data-modeler`
- New dependency: `react-markdown`
- New route registered in `platform/admin-app/src/app/router/index.tsx`

## Generated Proposal

# 🔄 Knowledge Synchronization Proposal

**Trigger:** Data Modeler Phase 1 MVP Validation Passed
**Status:** Drift Detected

### Documentation Updates Required

#### `apps/api-gateway/docs/PROJECT.md`
- **Issue:** No mention of the `/schema` endpoint.
- **Severity:** HIGH
- **Proposed Update:** Add to API section: "`GET /schema` — Returns parsed Prisma schema AST. Requires Admin Auth."

#### `platform/admin-app/docs/ROADMAP.md`
- **Issue:** Data Modeler Phase 1 still listed as "Planned".
- **Severity:** MEDIUM
- **Proposed Update:** Move to "Completed" section.

### Agent Skill Updates Required

#### `.agents/skills/execution-planner/SKILL.md`
- **Issue:** No mention of scheme design flows through the Data Modeler UI.
- **Severity:** LOW
- **Proposed Update:** Add note: "If a plan involves schema changes, recommend the user draft changes via `/dashboard/data-modeler` first."

### Summary
3 findings: 1 HIGH, 1 MEDIUM, 1 LOW.
