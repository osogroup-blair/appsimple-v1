---
document_type: requirements
status: active
last_updated: 2026-03-17
loaded_dynamically: true
tags:
  - requirements
  - api-gateway
  - pre-built-admin
dependencies:
  - docs/PROJECT.md
---

# API Gateway REQUIREMENTS.md

This file defines the backend capabilities that MUST be pre-built into the template before any custom app logic is added.

## REQ-API-001 — Core Authentication
- **Status:** implemented
- **Priority:** P1
- **Theme:** Security
- **Persona:** Customer & Admin

### User Story
As a frontend application, I want to authenticate users and receive a secure token, so I can prove their identity and role for subsequent requests.

### Acceptance Criteria
1. **Given** valid credentials, **when** `POST /auth/login` is called, **then** a JWT containing the user's ID, Role, and permissions is returned.
2. **Given** a new user's email and password, **when** `POST /auth/signup` is called, **then** the user is created with the `Customer` role and a JWT is returned.
3. **Given** a valid JWT, **when** `GET /auth/me` is called, **then** the current user's profile (including firstName, lastName, bio) is returned.
4. **Given** a valid JWT and profile data, **when** `PATCH /auth/me` is called, **then** the user's firstName, lastName, and bio are updated.
5. **Given** an email address, **when** `POST /auth/forgot-password` is called, **then** a success response is returned (mock — real email integration pending).

## REQ-API-002 — Admin User Management
- **Status:** implemented
- **Priority:** P1
- **Theme:** Internal Tooling
- **Persona:** System Administrator

### User Story
As an Admin, I want to query and mutate the User table via the API, so I can manage access across the suite.

### Acceptance Criteria
1. **Given** an `ADMIN` token, **when** `GET /admin/users` is called, **then** a list of all users with their roles is returned.
2. **Given** an `ADMIN` token, **when** `PATCH /admin/users/:id/role` is called, **then** the user's role is updated and a `USER_UPDATED` WebSocket event is emitted.

## REQ-API-003 — Dynamic Data Explorer (Headless CMS)
- **Status:** implemented
- **Priority:** P2
- **Theme:** Internal Tooling
- **Persona:** System Administrator

### User Story
As an Admin, I want the Gateway to expose dynamic CRUD routes for every Prisma model, so I can read and write raw data without needing custom endpoints for every new feature.

### Acceptance Criteria
1. **Given** an `ADMIN` token, **when** `GET /admin/data/models` is called, **then** the Gateway returns a list of all current Prisma tables.
2. **Given** an `ADMIN` token, **when** `GET /admin/data/:modelName` is called, **then** it returns the raw rows for that specific table.

## REQ-API-004 — Centralized System Logging
- **Status:** implemented
- **Priority:** P2
- **Theme:** Observability
- **Persona:** System Administrator

### User Story
As an Admin, I want the Gateway to ingest and store logs from both itself and the frontend apps, so I can query them in one place.

### Acceptance Criteria
1. **Given** a frontend error, **when** the client calls `POST /telemetry/log`, **then** the Gateway writes the error JSON to the `SystemLog` database table and emits a `LOG_CREATED` WebSocket event.
2. **Given** an `ADMIN` token, **when** `GET /telemetry` is called, **then** it returns searchable, filterable log entries.

## REQ-API-005 — Hybrid Real-Time Communication
- **Status:** implemented
- **Priority:** P1
- **Theme:** Real-Time UX
- **Persona:** All Frontend Apps

### User Story
As a frontend application, I want to receive real-time event notifications from the Gateway when data changes, so I can instantly refresh my UI without polling.

### Acceptance Criteria
1. **Given** a frontend app connects via Socket.io with a valid JWT, **when** the WebSocket handshake occurs, **then** the client is placed in the appropriate rooms (`broadcast`, `admin`, `user:{id}`).
2. **Given** a data mutation occurs (signup, role change, log ingestion), **when** the database write completes, **then** the corresponding event (`USER_CREATED`, `USER_UPDATED`, `LOG_CREATED`) is emitted to connected clients in the relevant room.
