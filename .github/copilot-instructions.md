# AI Agent Rules

You are operating within the AppSimple Hub-and-Spoke Enterprise Architecture.

## MANDATORY INITIALIZATION STEP
Before writing any code, planning a task, or answering architectural questions, you MUST:
1. Read `docs/STATE.md` to understand the current project state, active focus, and recently completed work.
2. Read `ARCHITECTURE.md` to understand the technical boundaries, port mappings, and constraints.
3. Check `docs/REQUIREMENTS.md` to ensure your proposed solution aligns with the accepted scope.

## ARCHITECTURAL CONSTRAINTS
- **Zero-Trust Frontends**: Spoke apps (e.g., `apps/simple-app`) NEVER touch the database directly. They must use the API Gateway.
- **Proxy Routing**: All frontends use relative `/api/...` routes which are proxy-forwarded by Vite to `localhost:11400`.
- **Single DB Owner**: Only the API Gateway (`services/api-gateway`) connects to PostgreSQL via Prisma.

## FILE OPERATIONS
- Treat `docs/` as the immutable source of truth for strategy and intent.
- Do not read from `docs/proposals/` unless explicitly asked to review historical proposals.
- Update `docs/STATE.md` when you complete significant milestones.
