---
document_type: requirements
status: active
last_updated: 2026-04-01
loaded_dynamically: true
tags:
  - requirements
  - admin-app
  - spoke
  - pre-built-admin
dependencies:
  - docs/PROJECT.md
  - services/api-gateway/docs/REQUIREMENTS.md
---

# Admin App REQUIREMENTS.md

This file defines the pre-built internal tooling dashboards that must exist out of the box for the Admin App (`apps/admin-app`). Each requirement maps to a Blueprint capability with phase traceability.

---

## REQ-ADMIN-001 — Secure Admin Authentication
- **Status:** implemented
- **Priority:** P1
- **Theme:** Security
- **Blueprint:** CAP-040, CAP-008
- **Phase:** PH-01

### User Story
As an Admin, I want to log in and have my session validated, so unauthorized users cannot view the dashboards.

### Acceptance Criteria
1. **Given** a user with the `CUSTOMER` role, **when** they attempt to load the Admin App, **then** they are redirected to the login page.
2. **Given** a user with the `ADMIN` role, **when** they log in successfully, **then** they are routed to the central System Dashboard.
3. **Given** an SSO provider is configured, **when** the user initiates SSO login, **then** the OAuth2 flow completes and a platform JWT is issued.

---

## REQ-ADMIN-002 — User & IAM Management
- **Status:** implemented
- **Priority:** P1
- **Theme:** Core Administration
- **Blueprint:** CAP-001 (FUNC-001, FUNC-002)
- **Phase:** PH-01

### User Story
As an Admin, I want to manage users, roles, and permissions so I can control access across the platform.

### Acceptance Criteria
1. **Given** I am on `/admin/users`, **when** the page loads, **then** a paginated data table displays users from `GET /api/admin/users`.
2. **Given** I select a user, **when** I click edit, **then** I can assign roles and permissions.
3. **Given** a new user signs up, **when** `USER_CREATED` fires, **then** the table auto-refreshes.
4. **Given** I am on `/admin/iam`, **when** the page loads, **then** the IAM dashboard displays roles and permission matrix.

---

## REQ-ADMIN-003 — Dynamic Data Explorer
- **Status:** implemented
- **Priority:** P2
- **Theme:** Data Management
- **Blueprint:** CAP-006
- **Phase:** PH-02

### User Story
As an Admin, I want a dynamic interface to view any Prisma table with schema, metadata, and sync rule management.

### Acceptance Criteria
1. **Given** I am on `/admin/data`, **when** the page loads, **then** all Prisma data models are listed.
2. **Given** I click a model, **when** the route resolves, **then** a data grid renders records with inline CRUD.
3. **Given** I open `/admin/data/:model/schema`, **when** I view the schema, **then** field definitions and relations are displayed.
4. **Given** I open `/admin/data/:model/sync`, **when** I configure sync rules, **then** rules persist correctly.

---

## REQ-ADMIN-004 — Centralized System Logs
- **Status:** implemented
- **Priority:** P2
- **Theme:** Observability
- **Blueprint:** CAP-043
- **Phase:** PH-01

### User Story
As an Admin, I want a dedicated dashboard to search system logs with filtering.

### Acceptance Criteria
1. **Given** I am on `/admin/logs`, **when** the page loads, **then** a searchable, filterable log browser is displayed.
2. **Given** `LOG_CREATED` fires, **when** auto-refresh happens, **then** new logs appear without manual reload.
3. **Given** I filter by severity, **when** results update, **then** only matching logs are shown.

---

## REQ-ADMIN-005 — Tenant Management
- **Status:** implemented
- **Priority:** P1
- **Theme:** Multi-Tenancy
- **Blueprint:** CAP-007
- **Phase:** PH-01

### User Story
As an Admin, I want to create tenants with isolation tiers and view per-tenant dashboards.

### Acceptance Criteria
1. **Given** I am on `/admin/tenants`, **when** I create a tenant, **then** the record persists with isolation tier.
2. **Given** I open `/admin/tenants/:id`, **when** the dashboard loads, **then** per-tenant metrics and user list are displayed.

---

## REQ-ADMIN-006 — Authentication & SSO Hub
- **Status:** implemented
- **Priority:** P1
- **Theme:** Security
- **Blueprint:** CAP-008
- **Phase:** PH-01

### User Story
As an Admin, I want to configure SSO identity providers and security policies.

### Acceptance Criteria
1. **Given** I am on `/admin/authentication`, **when** I configure an OIDC provider, **then** the IdentityProvider record persists.

---

## REQ-ADMIN-007 — Support Ticket Management
- **Status:** implemented
- **Priority:** P2
- **Theme:** Operations
- **Blueprint:** CAP-009
- **Phase:** PH-01

### User Story
As an Admin, I want to manage support tickets with status pipeline.

### Acceptance Criteria
1. **Given** I am on `/admin/support`, **when** I view tickets, **then** they display with status, priority, and assignee.

---

## REQ-ADMIN-008 — Platform Settings & App Registry
- **Status:** implemented
- **Priority:** P1
- **Theme:** Configuration
- **Blueprint:** CAP-012
- **Phase:** PH-01

### User Story
As an Admin, I want to manage global settings and register connected applications.

### Acceptance Criteria
1. **Given** I am on `/admin/settings`, **when** I register an app, **then** ConnectedApp record created.
2. **Given** I open `/admin/settings/applications`, **when** the page loads, **then** registered apps with domain whitelists are displayed.

---

## REQ-ADMIN-009 — Notification Management
- **Status:** implemented
- **Priority:** P2
- **Theme:** Communication
- **Blueprint:** CAP-013, CAP-044
- **Phase:** PH-01

### User Story
As an Admin, I want to create and test notification templates.

### Acceptance Criteria
1. **Given** I am on `/admin/notifications`, **when** I create a template, **then** Handlebars variables render correctly in preview.

---

## REQ-ADMIN-010 — Intelligence Studio (10 Sub-Pages)
- **Status:** implemented
- **Priority:** P1
- **Theme:** AI Platform
- **Blueprint:** CAP-002, CAP-018, CAP-019, CAP-022, CAP-023, CAP-024, CAP-025, CAP-026
- **Phase:** PH-03

### User Story
As an Admin, I want to manage the full AI orchestration layer: chatbot sessions, agents, workflows, skills, tools, knowledge bases, provider settings, execution logs, and external integrations.

### Acceptance Criteria
1. **Given** I am on `/admin/intelligence/chatbots`, **then** chatbot session management is available.
2. **Given** I am on `/admin/intelligence/agents`, **then** agent persona configuration works.
3. **Given** I am on `/admin/intelligence/workflows`, **then** workflow list and builder are accessible.
4. **Given** I am on `/admin/intelligence/skills`, **then** skill bundle CRUD and agent assignment works.
5. **Given** I am on `/admin/intelligence/tools`, **then** tool registry with schema validation is available.
6. **Given** I am on `/admin/intelligence/knowledge`, **then** RAG knowledge base management works.
7. **Given** I am on `/admin/intelligence/settings`, **then** multi-provider LLM configuration is available.
8. **Given** I am on `/admin/intelligence/logs`, **then** AI execution logs are browsable.
9. **Given** I am on `/admin/integrations`, **then** external connector management is available.

---

## REQ-ADMIN-011 — Data Sources & Spoke Objects
- **Status:** implemented
- **Priority:** P2
- **Theme:** Data Management
- **Blueprint:** CAP-015, CAP-016
- **Phase:** PH-02

### User Story
As an Admin, I want to manage external data sources and dynamic spoke objects.

### Acceptance Criteria
1. **Given** I am on `/admin/storage`, **then** data source connections can be configured.
2. **Given** I am on `/admin/data/spokes`, **then** spoke object management is available with schema editing.

---

## REQ-ADMIN-012 — API Studio
- **Status:** implemented
- **Priority:** P2
- **Theme:** Developer Experience
- **Blueprint:** CAP-004
- **Phase:** PH-05

### User Story
As a Developer, I want a REST endpoint sandbox with collection management.

### Acceptance Criteria
1. **Given** I am on `/admin/studio`, **then** the API Studio sandbox is available with request/response testing.

---

## REQ-ADMIN-013 — Developer API Documentation
- **Status:** implemented
- **Priority:** P2
- **Theme:** Developer Experience
- **Blueprint:** CAP-027
- **Phase:** PH-05

### User Story
As a Developer, I want interactive API documentation to integrate with Gateway endpoints.

### Acceptance Criteria
1. **Given** I am on `/admin/api`, **then** endpoints are listed with methods, paths, and example payloads.

---

## REQ-ADMIN-014 — Design-Time Blueprint Studio
- **Status:** implemented
- **Priority:** P1
- **Theme:** Platform Governance
- **Blueprint:** CAP-028
- **Phase:** PH-06

### User Story
As a platform architect, I want a comprehensive design-time governance platform to visualize, plan, and track the solution lifecycle.

### Acceptance Criteria
1. **Given** I open the Blueprint Hub, **then** phase progress and metrics are displayed.
2. **Given** I open Strategy view, **then** capabilities are displayed in grouped cards.
3. **Given** I open Architecture view, **then** functions are decomposed with details.
4. **Given** I open Solution Intent for a phase, **then** user stories and acceptance criteria render.
5. **Given** I open Blueprint Explorer, **then** the tree navigation expands and highlights correctly.
6. **Given** I open Flow Modeler, **then** visual flows connect to runtime dashboards.

---

## REQ-ADMIN-015 — Component Sandbox
- **Status:** implemented
- **Priority:** P3
- **Theme:** Developer Experience
- **Blueprint:** CAP-017
- **Phase:** PH-02

### User Story
As a developer, I want a reference sandbox with 30+ component showcases.

### Acceptance Criteria
1. **Given** I navigate to `/sandbox`, **then** all 8 showcase pages load with interactive examples.

---

## REQ-ADMIN-016 — User Profile
- **Status:** implemented
- **Priority:** P2
- **Theme:** Core Administration
- **Blueprint:** CAP-014
- **Phase:** PH-01

### User Story
As an authenticated user, I want to edit my profile information.

### Acceptance Criteria
1. **Given** I am on `/admin/profile`, **when** I edit and save my name, **then** the user record updates.
