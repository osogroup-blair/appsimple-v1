---
document_type: roadmap
status: active
last_updated: 2026-04-01
tags:
  - roadmap
  - spoke-template
  - spoke
  - boilerplate
dependencies:
  - apps/spoke-template/docs/PROJECT.md
  - apps/spoke-template/docs/REQUIREMENTS.md
---

# Spoke Template — ROADMAP.md

## Completed Milestones

### Milestone 1 — Spoke Infrastructure ✅
- Vite + React + TypeScript scaffolding
- 4 App Shells (Admin, Auth, Portal, Frontend)
- AuthProvider, QueryProvider, ThemeProvider, RealtimeProvider
- Dual Vite proxy (`/api` + `/bff`)
- Protected route guards

### Milestone 2 — CMS Page Builder ✅
- CMS page list with CRUD controls
- Drag-and-drop visual page builder with dnd-kit
- JSON AST page structure with block registry
- Advanced Builder IDE with Monaco Editor + react-live preview
- Sitemap navigation builder
- Page preview with isolated rendering

### Milestone 3 — Brand & Theming ✅
- Brand identity configuration (colors, typography, logo)
- Component-level styling overrides
- Dynamic ThemeProvider with CSS variable injection
- Real-time portal theme application

### Milestone 4 — Spoke Data Layer ✅
- Spoke data objects management (CRUD)
- Visual Schema Studio for spoke object definitions
- Per-object master-detail view
- Per-object schema editor
- Data bindings for forms with BFF JSON Schema introspection

### Milestone 5 — Operations Dashboards ✅
- Connection Health monitoring (WebSocket status, API latency)
- Support Tickets dashboard
- Centralized Logs viewer
- AI Validation dashboard

### Milestone 6 — Messaging & Alerts ✅
- Email template management
- In-app alert notification configuration

### Milestone 7 — AI Integration ✅
- AI Chat Overlay with streaming responses and DOM scanner
- Page-aware agent routing via PageAgentRoute
- ChatContextProvider with agent resolution
- AI Page Actions configuration
- AI Page Management (agent-to-page mapping)
- Workflow execution testing sandbox

### Milestone 8 — Public CMS Portal ✅
- PortalShell with dynamic page rendering
- DynamicPageViewer with JSON AST component pipeline
- react-helmet-async SEO metadata injection
- Sitemap-driven navigation in portal
- CRM portal with dynamic pages (Deals, Activities, Contacts)

## Upcoming

### Milestone 9 — Production Hardening
- Offline-first caching for portal pages
- Image optimization and lazy loading
- Performance monitoring and Core Web Vitals
- Accessibility audit and WCAG compliance
