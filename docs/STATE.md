---
document_type: state
status: active
last_updated: 2026-03-26
tags:
  - state
  - monorepo-map
  - active-memory
dependencies:
  - docs/PROJECT.md
  - docs/REQUIREMENTS.md
  - docs/ROADMAP.md
---

# Global STATE.md

This file is the global memory for the Monorepo.
Every new agent session should read this file first to understand the workspace topology.

## Current State
- **FSM State:** ARCHITECTURAL_SECURITY_HARDENED
- **Active Phase:** Phase 10 — Enterprise No-Code Page Builder
- **Current Objective:** Empower marketing and content teams natively by evolving the visual AST page builder into an Enterprise grade system complete with revisions, A/B testing, and analytic injections.
- **Current Owner:** Agent

## Monorepo Topology (Active Apps)
The following applications, services, and packages exist within this repository:

### Services
1. `services/api-gateway` (Port 11400) — Status: Active — The Hub. REST + WebSocket (Socket.io) server. Handles auth, RBAC, AI orchestration, CMS engine, API studio, telemetry, background processing, and all database access via Prisma.
2. `services/bff-service` — Status: Active — Backend-for-Frontend layer providing DTO transformation, AI-proof sanitization, and JSON Schema Draft-07 introspection for Spoke dynamic data objects.

### Frontend Applications (Spokes)
3. `platform/admin-app` (Port 11401) — Status: Active — Enterprise admin dashboard with 19 feature domains: user management, RBAC, AI intelligence studio, API studio, data modeler, knowledge wiki, system logs, notifications, support, tenants, and component sandbox.
4. `apps/spoke-template` — Status: Active — Customer-facing portal with 9 feature domains: dashboards, AI chat, no-code page builder (Advanced Page Builder IDE), data hub, messaging, theming, and AI workflow orchestration.

### Shared Packages
6. `packages/shared-types` — Status: Initialized — Cross-package TypeScript type definitions.
7. `packages/ui` — Status: Active — Comprehensive Shadcn component library (30+ primitives).

## Communication Architecture
- **HTTP (CRUD):** All frontend apps use relative `/api/...` URLs routed through the Vite dev-server proxy to the `11400` dynamic proxy target. No app hardcodes the Gateway URL.
- **WebSocket (Events):** The Gateway runs Socket.io securely checking authorization. Frontend apps connect via the `/socket.io` Vite proxy gracefully rejecting null loop caching explicitly to `11400`.
- **Real-Time Events:** `USER_CREATED`, `USER_UPDATED`, `LOG_CREATED`, `DATA_CHANGED` — emitted by Gateway controllers after mutations.
- **AI Streaming:** Chatbot and workflow responses are streamed via WebSocket to connected clients in real-time.

*Agent Instruction:*
- When asked to build a feature, check the local `docs/` folder of the specific app listed above before writing any code.
- When asked to build React UI components or layouts, ALWAYS reference `platform/admin-app/src/features/sandbox` to understand how `packages/ui` primitives are composed into Feature Layouts, Forms, and State Wizards. Do NOT invent new UI patterns if a sandbox example already exists.
- When adding API calls, ALWAYS use relative `/api/...` proxy URLs mapping exclusively to the `11400` pipeline. NEVER hardcode absolute domains natively traversing physical routing topologies.
- When adding mutations that change data, emit the appropriate `WS_EVENTS` constant from `src/ws/index.ts` after the database write.
- When displaying data that may change in real time, wire up the `useRealtime` hook to invalidate the relevant TanStack Query key.
- **SANDBOX RULE**: All diagnostic, test, logging, or verification scripts MUST be created in the `.scratch/` directory. NEVER place temporary files (like `test-*.ts` or `check-*.js`) in module directories like `services/api-gateway`.

## Recent Decisions
- Purged legacy testing frameworks (Vitest/Playwright) and historical database migrations to streamline the repository structure, relying now on `browser_subagent` and `npx prisma db push`.
- Adopted a Hub-and-Spoke Monorepo architecture.
- API Gateway is Node/Express + Prisma + Socket.io.
- Spoke Apps are Vite + React, connected via Vite proxy.
- Implemented multi-provider AI orchestration engine with tool calling, skills, and agent personas.
- Built deterministic workflow orchestrator supporting step chaining, conditionals, and LLM evaluations.
- Introduced BFF service for Spoke DTO sanitization and JSON Schema introspection.
- Advanced Page Builder IDE with code editor, styles tab, data payloads, and AI assistant.
- Implemented knowledge base service with RAG-style retrieval for AI agents.
- Added background worker service and cron daemon for async task processing.
- Completed Spoke Object validations and resolved UI/Backend bugs (BUG-003, BUG-004, BUG-005) stabilizing data object rendering.
## Current Phase & Objectives
- **Active Phase:** Phase 10 — Enterprise No-Code Page Builder
- **Current Objective:** Bridge the gap between marketing agility and enterprise IT security by injecting governance and dynamic optimization constraints natively into the CRM.
- **Next Recommended Actions:** 
  1. **Canvas Viewports:** Refactor the `LivePageRenderer` preview zone in the CRM Builder to explicitly support Desktop/Tablet/Mobile breakpoint scaling natively.
  2. **Page Versions (DB Layer):** Expand Prisma mapping establishing `PageRevision` logging structures protecting root AST payloads natively.
  3. **Analytics Integration:** Construct a global `IntegrationsConfig` schema feeding native `react-helmet-async` header injections dynamically.

## Update Rules
- When a new application is added to the `/apps` folder, it MUST be registered in the "Monorepo Topology" list above.
- When a global phase is completed in `ROADMAP.md`, update the "Current State" section here.
- When a new real-time event is added, update the "Communication Architecture" section.
