---
document_type: roadmap
status: active
last_updated: 2026-04-01
tags:
  - roadmap
  - admin-app
dependencies:
  - apps/admin-app/docs/PROJECT.md
  - apps/admin-app/docs/REQUIREMENTS.md
---

# Admin App — ROADMAP.md

## Completed Milestones

### Milestone 1 — App Infrastructure ✅
- Vite + React + TypeScript scaffolding
- AppShell layout with sidebar navigation
- AuthProvider, QueryProvider, ThemeProvider
- Protected route guards

### Milestone 2 — Core Feature Dashboards ✅
- Dashboard page with metrics and activity
- User Management with TanStack Table (search, sort, filter, pagination)
- Role mutation dialog with live Gateway integration
- Dynamic Data Explorer with model sidebar
- System Logs dashboard with severity filtering

### Milestone 3 — Component Sandbox ✅
- 30+ showcased Shadcn components
- Primitive, Form, Feedback, Data View, and State showcases
- Feature Layout examples (Login, Signup, Forgot Password, Profile Settings)
- Animation showcase with Framer Motion

### Milestone 4 — Public Landing Page ✅
- Hero section with sign-in CTA
- Feature highlights
- Auto-redirect for authenticated users

### Milestone 5 — Hybrid Real-Time ✅
- `useRealtime()` hook with JWT auth and auto-reconnect
- Users table auto-refreshes on `USER_CREATED` / `USER_UPDATED`
- Logs dashboard auto-refreshes on `LOG_CREATED`
- Vite WebSocket proxy configured

### Milestone 6 — Identity & Tenant Governance ✅
- IAM Dashboard with role & permission management
- Authentication & SSO Hub with identity provider configuration
- Multi-tenant management dashboard with isolation tiers
- Per-tenant dashboard with metrics and user list
- Support ticket management with status pipeline
- Platform Settings & Application Registry
- Notification template management with Handlebars rendering
- User Profile editing

### Milestone 7 — AI Intelligence Studio ✅
- Chatbot Studio with session viewer
- AI Agent persona configuration (model, system prompt, tools)
- Workflow list and visual DAG builder (ReactFlow)
- AI Skill bundle management and agent assignment
- Tool Registry with input schema validation
- Knowledge Studio for RAG document management
- AI Settings with multi-provider LLM configuration
- AI Execution Logs with tool call tracing
- Integrations Hub for external connectors

### Milestone 8 — Data Platform ✅
- Data Sources & external DB connections
- Spoke Object management across apps
- Data grid with inline CRUD, schema builder, metadata editor
- Sync rule management per model
- API Studio REST sandbox with collections

### Milestone 9 — Developer Experience ✅
- Developer API Documentation with interactive endpoint catalog
- API Studio with assertion engine
- Component Sandbox (8 showcases, 30+ examples)

### Milestone 10 — Design-Time Platform Governance ✅
- Blueprint Hub with phase progress dashboard
- Strategy layer visualization with capability cards
- Architecture layer with function decomposition
- Phase-scoped Solution Intent delivery dashboards
- Interactive Blueprint Explorer with collapsible tree navigation
- Visual Flow Modeler with runtime dashboard routing
- Value Stream Designer
- Business Object Studio
- Requirements Tracker
- Blueprint Import/Export

## Upcoming

### Milestone 11 — Production Hardening
- Connection status indicator (connected/disconnected/reconnecting)
- Real-time toast notifications on WebSocket events
- Inline CRUD for Data Explorer models
- User creation and deletion from admin panel

### Milestone 12 — Admin AI Assistant Overlay
- Global ChatOverlay with floating action button and side panel
- ChatContextProvider with page-aware agent resolution
- DOM Scanner for interactive element awareness
- Context Inspector tab (Route, Platform Objects, UI State, Agent info)
- DOM action execution (click, fill, select, toggle, scroll)
- Agent handoff detection on navigation
- Push-panel layout integration with AppShell
- Page-level context registration via useRegisterChatContext hook
- Blueprint CAP-035 with full acceptance criteria

