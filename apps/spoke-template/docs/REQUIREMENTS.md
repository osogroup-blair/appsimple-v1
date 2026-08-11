---
document_type: requirements
status: active
last_updated: 2026-04-01
loaded_dynamically: true
tags:
  - requirements
  - spoke-template
  - spoke
  - boilerplate
  - cms
  - page-builder
dependencies:
  - docs/PROJECT.md
  - services/api-gateway/docs/REQUIREMENTS.md
---

# Spoke Template REQUIREMENTS.md

This file defines the boilerplate features that ship with the Spoke Template — the customer-facing portal and no-code builder spoke. These features serve as the reference implementation for all spoke applications and are mapped to the global Blueprint requirements.

---

## REQ-SIMPLE-001 — Secure Spoke Authentication
- **Status:** implemented
- **Priority:** P1
- **Theme:** Security
- **Blueprint:** CAP-040 (Foundation)
- **Phase:** PH-01

### User Story
As a spoke user, I want to log in via email/password or SSO callback so that only authorized users access the admin area.

### Acceptance Criteria
1. **Given** an unauthenticated user, **when** they visit `/admin/*`, **then** they are redirected to `/auth/login`.
2. **Given** valid credentials, **when** login succeeds, **then** JWT stored and user redirected to `/admin/theming`.
3. **Given** an SSO flow, **when** callback completes at `/auth/callback`, **then** JWT exchanged and session established.

---

## REQ-SIMPLE-002 — No-Code CMS Page Builder
- **Status:** implemented
- **Priority:** P1
- **Theme:** Content Management
- **Blueprint:** CAP-003
- **Phase:** PH-04

### User Story
As a marketer, I want to build pages visually with drag-and-drop and manage them through a CMS list so that I can publish content without developer help.

### Acceptance Criteria
1. **Given** I open `/admin/site-structure/pages`, **when** the page loads, **then** a CMS page list with CRUD controls is displayed.
2. **Given** I open a page in the builder (`/admin/site-structure/pages/:id`), **when** I drag blocks onto the canvas, **then** the JSON AST updates and a live preview renders.
3. **Given** I open the Advanced Builder IDE (`/admin/site-structure/pages/:id/advanced`), **when** I edit JSX in Monaco, **then** react-live preview renders the component in real-time.

---

## REQ-SIMPLE-003 — Sitemap & Navigation Builder
- **Status:** implemented
- **Priority:** P1
- **Theme:** Content Management
- **Blueprint:** CAP-003
- **Phase:** PH-04

### User Story
As a marketer, I want to manage the site navigation hierarchy so that published pages appear in the correct structure.

### Acceptance Criteria
1. **Given** I open `/admin/site-structure/navigation`, **when** the page loads, **then** a hierarchical sitemap tree is displayed.
2. **Given** I rearrange items in the sitemap, **when** I save, **then** the navigation structure persists and the portal reflects the change.

---

## REQ-SIMPLE-004 — Spoke Data Objects & Schema Studio
- **Status:** implemented
- **Priority:** P2
- **Theme:** Data Layer
- **Blueprint:** CAP-016
- **Phase:** PH-02

### User Story
As a developer, I want to manage dynamic spoke objects and define their schemas visually so that the spoke has self-service data management.

### Acceptance Criteria
1. **Given** I open `/admin/site-structure/data-objects`, **when** the page loads, **then** spoke data objects are listed with schema info.
2. **Given** I open Schema Studio, **when** I define fields visually, **then** the spoke object schema persists correctly.
3. **Given** I open a spoke object (`/:modelName`), **when** I view records, **then** a master-detail view shows object data.

---

## REQ-SIMPLE-005 — Brand & Component Theming
- **Status:** implemented
- **Priority:** P1
- **Theme:** Design System
- **Blueprint:** CAP-029
- **Phase:** PH-04

### User Story
As a designer, I want to configure brand identity and component styling so that the portal matches brand guidelines.

### Acceptance Criteria
1. **Given** I open `/admin/theming/brand`, **when** I update the primary color, **then** ThemeConfig updates and portal CSS variables reflect the change.
2. **Given** I open `/admin/theming/components`, **when** I modify component styles, **then** the design system preview updates.

---

## REQ-SIMPLE-006 — Spoke Admin Dashboards
- **Status:** implemented
- **Priority:** P2
- **Theme:** Operations
- **Blueprint:** CAP-032
- **Phase:** PH-01

### User Story
As a spoke admin, I want to monitor connection health, support tickets, system logs, and AI validation so that I can maintain spoke reliability.

### Acceptance Criteria
1. **Given** I open `/admin/dashboards/health`, **when** the page loads, **then** connection health and WebSocket status are displayed.
2. **Given** I open `/admin/dashboards/tickets`, **when** the page loads, **then** spoke-scoped support tickets are listed.
3. **Given** I open `/admin/dashboards/logs`, **when** the page loads, **then** spoke-scoped system logs are browsable.
4. **Given** I open `/admin/dashboards/ai-validation`, **when** the page loads, **then** AI response quality metrics are shown.

---

## REQ-SIMPLE-007 — Spoke Messaging & Alerts
- **Status:** implemented
- **Priority:** P2
- **Theme:** Communication
- **Blueprint:** CAP-033
- **Phase:** PH-01

### User Story
As a spoke admin, I want to manage email templates and in-app alert configurations so that automated communications work correctly.

### Acceptance Criteria
1. **Given** I open `/admin/messaging/email-templates`, **when** I create a template, **then** it is saved and available for dispatch.
2. **Given** I open `/admin/messaging/in-app-alerts`, **when** I configure alert rules, **then** rules are persisted.

---

## REQ-SIMPLE-008 — Data Bindings & Forms
- **Status:** implemented
- **Priority:** P2
- **Theme:** Data Layer
- **Blueprint:** CAP-034
- **Phase:** PH-02

### User Story
As a developer, I want to configure data bindings for spoke forms so that forms auto-generate from data models.

### Acceptance Criteria
1. **Given** I open `/admin/bindings/forms`, **when** I bind a data model, **then** JSON Schema introspection generates form fields.

---

## REQ-SIMPLE-009 — AI Page Orchestration
- **Status:** implemented
- **Priority:** P2
- **Theme:** AI Integration
- **Blueprint:** CAP-035
- **Phase:** PH-04

### User Story
As a spoke admin, I want to define AI page actions and map agents to pages so that contextual chat works on the correct pages.

### Acceptance Criteria
1. **Given** I open `/admin/ai/actions`, **when** I define page actions, **then** AI-accessible actions are stored.
2. **Given** I open `/admin/ai/pages`, **when** I map an agent to a page, **then** PageAgentRoute record is created and chat overlay uses the correct agent.

---

## REQ-SIMPLE-010 — Spoke Workflow Tester
- **Status:** implemented
- **Priority:** P3
- **Theme:** AI Integration
- **Blueprint:** CAP-036
- **Phase:** PH-03

### User Story
As a developer, I want to test workflows in a sandbox environment so that I can validate automation logic before activation.

### Acceptance Criteria
1. **Given** I open `/admin/bindings/tester`, **when** I trigger a workflow test, **then** step-by-step results are displayed.

---

## REQ-SIMPLE-011 — AI Chat Overlay
- **Status:** implemented
- **Priority:** P1
- **Theme:** AI Integration
- **Blueprint:** CAP-005
- **Phase:** PH-04

### User Story
As a customer on the portal, I want to chat with a page-aware AI assistant so that I get contextual help.

### Acceptance Criteria
1. **Given** the chat overlay is open, **when** I send a message, **then** the request routes to the page's `chatAgentId` and the response streams via WebSocket.
2. **Given** a page has a PageAgentRoute, **when** I navigate to that page, **then** the correct agent is automatically selected.

---

## REQ-SIMPLE-012 — Dynamic CMS Portal
- **Status:** implemented
- **Priority:** P1
- **Theme:** Content Delivery
- **Blueprint:** CAP-005
- **Phase:** PH-04

### User Story
As a customer, I want to view published CMS pages at their sitemap URLs so that I can access content created in the page builder.

### Acceptance Criteria
1. **Given** a page is published with status LIVE, **when** a user visits its sitemap URL, **then** the `DynamicPageViewer` renders the page content from the JSON AST.
2. **Given** a page has SEO metadata configured, **when** it renders, **then** react-helmet-async injects correct title and meta tags.
