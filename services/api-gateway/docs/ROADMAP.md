---
document_type: roadmap
status: active
last_updated: 2026-03-17
tags:
  - roadmap
  - api-gateway
dependencies:
  - apps/api-gateway/docs/PROJECT.md
  - apps/api-gateway/docs/REQUIREMENTS.md
---

# API Gateway — ROADMAP.md

## Completed Milestones

### Milestone 1 — Core Foundation ✅
- Express 5 server with Helmet, CORS, JSON parsing
- Prisma ORM with PostgreSQL (User, Role, Permission, SystemLog models)
- JWT authentication (`POST /auth/login`, `requireAuth` middleware)
- Global error handler

### Milestone 2 — Admin Orchestration ✅
- User management: `GET /admin/users`, `PATCH /admin/users/:id/role`
- Dynamic Data Explorer: `GET /admin/data/models`, `GET /admin/data/:model`
- Telemetry ingestion: `POST /telemetry/log`, `GET /telemetry`
- RBAC middleware: `requirePermission()` + role-permission join table

### Milestone 3 — Customer Auth Flows ✅
- User signup: `POST /auth/signup` (auto-assigns Customer role, bcrypt hashing)
- Profile management: `GET /auth/me`, `PATCH /auth/me` (firstName, lastName, bio)
- Forgot password: `POST /auth/forgot-password` (mock endpoint)

### Milestone 4 — Hybrid Real-Time Architecture ✅
- Socket.io server integrated on shared HTTP server (port 4500)
- JWT-authenticated WebSocket handshake
- Room-based event routing (broadcast, admin, user:{id})
- Controllers emit events after mutations: `USER_CREATED`, `USER_UPDATED`, `LOG_CREATED`

## Upcoming

### Milestone 5 — Production Readiness
- Rate limiting middleware
- Request logging and structured log output
- Database migration strategy (Prisma Migrate)
- Health check endpoint expansion (database connectivity, WebSocket status)
- CORS origin whitelist for production domains
