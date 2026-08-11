# Global Standards

**Scope:** Always on

## Directives
1. Treat `docs/PROJECT.md`, `docs/REQUIREMENTS.md`, and `docs/ROADMAP.md` as the authoritative strategy layer.
2. Do not invent scope that is not supported by the strategy docs.
3. Prefer the smallest coherent implementation that satisfies the active requirement.
4. Never hardcode secrets, credentials, or environment-specific values.
5. Preserve traceability by referencing requirement IDs in commits, comments, plans, tests, and summary updates.
6. If ambiguity changes architecture or scope, stop and request architect review.
7. Favor clarity, small diffs, and explicit verification over cleverness.
8. **CRITICAL UI RULE**: When building frontend components, pages, or layouts, ALWAYS reference the interactive Component Sandbox (`platform/admin-app/src/features/sandbox`) first. Do not hallucinate or invent new UI structures if an existing Primitive, Featured Layout, or Data View demonstrates the pattern.
9. **CRITICAL API RULE**: All frontend API calls MUST use relative `/api/...` proxy URLs. NEVER hardcode `http://localhost:4500` or any absolute Gateway URL. The Vite dev-server proxy handles routing.
10. **CRITICAL WS RULE**: When adding mutations to Gateway controllers, emit the appropriate `WS_EVENTS` constant (from `apps/api-gateway/src/ws/index.ts`) after the database write. When displaying data that may change in real time, use the `useRealtime()` hook (from `src/hooks/use-realtime.ts`) to subscribe to events and invalidate TanStack Query caches.
11. **CRITICAL BLUEPRINT RULE**: Blueprints are strictly for Spoke Apps. The Admin Hub (admin-app) is a separate control plane and will entirely bypass blueprint filtering logic, continuing to show native raw models just as it does today. Do NOT apply blueprint filtering to the Hub.

## Required Behaviors
- Read `docs/STATE.md` at the start of every new task.
- Update `docs/STATE.md` and `docs/SUMMARY.md` after meaningful changes.
- Keep code, tests, and docs aligned.
