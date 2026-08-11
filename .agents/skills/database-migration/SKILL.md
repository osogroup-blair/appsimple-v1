---
name: database-migration
description: Plan and implement safe schema or data migrations with rollback awareness, explicit assumptions, and traceability to requirement scope. Use when work touches database structure or durable data rules.
---

# Database Migration Skill

## Workflow Position
**Upstream:** Invoked by `execution-planner` when the active plan touches database schema or durable data.
**Downstream:** Schema changes must be applied and verified before `browser-validation` or `testing-framework` runs dependent tests against the data layer.

Use this skill when a requirement changes persistence or durable data semantics.

## Objective
Create safe, reviewable, traceable database changes.

## Inputs
- active requirement
- active plan
- current schema or migration history
- relevant business object definitions

## Method
1. Identify the exact business object change.
2. Separate schema changes from data backfill changes.
3. Define forward and rollback considerations.
4. Minimize blast radius.
5. Validate affected reads/writes and tests.

## Rules
- **Migration History Purged:** The `prisma/migrations` folder has been permanently deleted. For routine development, you MUST use `npx prisma db push` to synchronize schemas. Do NOT run `migrate dev` unless a new formal migration history is specifically requested (which requires `npx prisma migrate dev --name init`).
- Do not perform destructive data actions without explicit approval.
- Name migrations clearly.
- Explain why each schema change exists.
- Keep migration logic deterministic.

## Anti-Patterns
- hidden data rewriting
- mixing unrelated schema changes
- adding columns or tables with no requirement traceability
