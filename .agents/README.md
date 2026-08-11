# .agents Overview

This directory is the **Execution Layer**.

It tells the agent how to behave.

## Structure

- `rules/` — passive constraints that should shape all relevant work
- `workflows/` — ordered multi-step procedures invoked by slash commands
- `skills/` — on-demand capabilities triggered by semantic matching

## Development Lifecycle

Every feature follows this chain. Skills in parentheses are invoked by the workflow.

```
/seed-project    → (solution-intake)
      ↓
/brainstorm      → (no skill — design exploration)
      ↓
/plan            → (execution-planner, which composes:)
      |              ├─ browser-validation  (generates test cases)
      |              └─ knowledge-synchronizer (planned as final step)
      ↓
/execute         → (frontend-design, database-migration, testing-framework)
      ↓
/verify          → (browser-validation → knowledge-synchronizer)
      ↓
/sync            → (knowledge-synchronizer — generates KNOWLEDGE_SYNC_PROPOSAL.md)
      ↓
/build-feature   → orchestrates: /brainstorm → /plan → /execute → /verify → /sync
```

**Periodic (not tied to a feature cycle):**
- `context-auditor` — audits the strategy layer (PROJECT, REQUIREMENTS, ROADMAP, STATE)

## Guidance

- Put reusable domain expertise into `skills/`
- Put non-negotiable behavior into `rules/`
- Put multi-step orchestration into `workflows/`
- Keep skills concise, opinionated, and context-dense
