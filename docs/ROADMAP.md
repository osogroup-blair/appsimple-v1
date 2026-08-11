---
document_type: roadmap
status: active
last_updated: 2026-03-26
tags:
  - roadmap
  - milestones
dependencies:
  - docs/PROJECT.md
  - docs/REQUIREMENTS.md
---

# Global ROADMAP.md

This file defines the **When** for the entire Monorepo Ecosystem.
The rollout of specific features inside the Customer App or Admin App belongs in their local `ROADMAP.md` files. This document dictates the sequencing of the infrastructure.

## Phase Structure

### Phase 0 — Environment Orchestration ✅
**Goal:** Initialize the Hub-and-Spoke Turborepo structure so agents and developers understand the rules of engagement.

**Deliverables:** Global `docs/`, sub-app `docs/`, NPM workspaces (`packages/shared-types`, `packages/ui`), monorepo tech stack confirmed.

### Phase 1 — The Gateway Foundation ✅
**Goal:** Build a secure API Gateway that connects to Postgres and provides pre-built Auth, CMS, and Logging orchestrations.

**Deliverables:** `POST /auth/login`, `POST /auth/signup`, `GET/PATCH /auth/me`, `POST /auth/forgot-password`, `GET /admin/users`, `PATCH /admin/users/:id/role`, `GET /admin/data/*`, `POST /telemetry/log`, `GET /telemetry`, JWT middleware, Prisma ORM, bcrypt password hashing.

### Phase 2 — Spoke Initialization (Customer App) ✅
**Goal:** Prove the Monorepo works by connecting the first frontend application to the Gateway.

**Deliverables:** Customer App with Login, Signup, Forgot Password, Profile Settings, Auth Context, Vite proxy to Gateway.

### Phase 3 — Administrative Layer (Admin App) ✅
**Goal:** Expand the suite by adding the internal tooling dashboard.

**Deliverables:** Admin App with User Management, Dynamic Data Explorer, System Logs Dashboard, Component Sandbox Explorer (30+ components), Public Landing Page.

### Phase 4 — Hybrid Real-Time Architecture ✅
**Goal:** Upgrade from pure HTTP/REST to a Hybrid WebSocket + HTTP architecture for instant data propagation.

**Deliverables:**
- All API calls standardized behind Vite proxy (`/api/...` relative paths)
- Socket.io integrated into API Gateway on shared HTTP server (port 11400)
- Real-time events emitted from controllers: `USER_CREATED`, `USER_UPDATED`, `LOG_CREATED`
- `useRealtime()` React hook with JWT auth, auto-reconnect, and TanStack Query cache invalidation
- Admin Users table and Logs Dashboard are now live-updating views
- Vite WebSocket proxy passthrough (`/socket.io`) configured for both apps

### Phase 5 — Expansion & Polish (Upcoming)
**Goal:** Build vertical features on top of the established infrastructure.

**Planned:**
- Connection status indicator (connected/disconnected/reconnecting) in the UI
- Real-time notifications and toast alerts on WebSocket events
- Expanded Customer App dashboard features
- CRUD operations for new business domain models
- Production deployment configuration
### Phase 6 — API Studio Sandbox (Design & Mocking)
**Goal:** Transition the ecosystem from a reactive client into a proactive design and simulation platform (DX Layer) bridging frontend and backend parallel development.

**Deliverables:**
- Native OpenAPI/Swagger specification editors.
- Mock Servers delivering static/dynamic simulated responses and HTTP failure states.
- Auto-generated DX (cURL, fetch snippets) and interactive documentation.
- Sync-driven Workspace & Collaboration management.

### Phase 26-30 — Zero-Trust Architectures & Telemetry Matrices ✅
**Goal:** Mathematically lock down all Monorepo micro-frontends mapping strictly authenticated Telemetry vectors blocking spoofing natively.

**Deliverables:** Database `domainWhitelist` arrays, `x-app-source` cryptographic verification, strict `ALLOWED_ORIGINS` caching bypassing legacy 4500 ports migrating dynamically to Vite 11400+.

### Phase 31 — Technical Documentation Alignment ✅
**Goal:** Eradicate legacy baseline instructions scaling the formal Architectural records dynamically aligning them natively.
### Phase 8 — API Studio: Application Mapping & Governance (The Solution Layer) ✅
**Goal:** Elevate the platform from testing suites into a holistic solution map enforcing pristine Data Contract governance natively.
**Deliverables:** Application Domains, React Flow Governance Graphs, Visual Drag-and-Drop Drag Contractors.

### Phase 9 — AI Orchestration & Autonomous Agents (The Intelligence Layer) ✅
**Goal:** Transition the platform from a passive management tool into an active AI orchestration engine directly mapping external LLMs onto internal API routing graphs securely.
**Timeline:** *Complete*
- **Sprint 1 (Prisma LLM Memory):** ✅ `AiAgent` persona matrices, `AiSkill`, `AiTool`, `AiWorkflow`, and `KnowledgeBase` models in `schema.prisma`.
- **Sprint 2 (Tool Segregation):** ✅ `Chatbot Studio`, `AI Workflows`, `AI Tools`, and `AI Skills` management UIs in Admin Dashboard Intelligence section.
- **Sprint 3 (The Deterministic Node Router):** ✅ `ai-orchestrator.engine.ts`, `workflow-orchestrator.service.ts`, `chatbot.service.ts` with multi-provider LLM support, 12 built-in AI tools, streaming, and tool-calling.

### Phase 10 — Enterprise No-Code Page Builder (The Visual CMS Layer)
**Goal:** Transform the internal CRM Page Builder into an Enterprise-SaaS grade web content management system matching strict security, governance, and visual drag-and-drop metrics.
**Timeline:** *Current Focus*
- **Phase 10.1 (Marketer Control):** Responsive Canvas viewports, custom SEO/Analytics config panels, and developer HTML escape hatches.
- **Phase 10.2 (Enterprise Governance):** Establish `PageRevision` version history models, explicit `PageStatus` state machines (Draft -> Review -> Live), and granular component RBAC.
- **Phase 10.3 (Optimization Engine):** Implement A/B testing edge middleware natively splitting AST content, alongside automated WebP asset proxying.

## Current Phase
- **Active Phase:** Phase 10 — Enterprise No-Code Page Builder
- **Reason:** Project approved tracking a gap analysis shift prioritizing autonomous visual content delivery matching secure IT bounds.
