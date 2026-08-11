---
document_type: project-intent
status: active
last_updated: 2026-03-26
tags:
  - project
  - spoke-template
  - spoke
  - cms
  - page-builder
dependencies:
  - docs/PROJECT.md
  - services/api-gateway/docs/PROJECT.md
  - services/bff-service/docs/PROJECT.md
---

# Spoke Template — Customer Portal & No-Code Builder

The Spoke Template is both the **customer-facing Spoke** and the platform's **reference implementation** — a living showcase of every capability the App Simple ecosystem offers. It demonstrates how a Spoke application can leverage the full power of the API Gateway: no-code page building, an Advanced Builder IDE, AI-powered chat with tool calling, theming, dynamic data objects, workflow orchestration, and a public CMS portal — all wired together as a working product.

> [!TIP]
> **For Developers:** Use the Spoke Template as your "art of the possible" guide. Every pattern demonstrated here — from the drag-and-drop page builder to the AI chat overlay to the BFF-backed dynamic CRUD forms — can be replicated in any new Spoke built from the template app.

---

## 1. Application Snapshot

```mermaid
graph LR
    subgraph SIMPLE ["Spoke Template"]
        direction TB
        PORT[":11404"]
        STACK["Vite 8 · React 19 · TypeScript<br/>Tailwind v4 · Shadcn UI<br/>Monaco Editor · dnd-kit · react-live"]
        SCALE["9 Feature Domains<br/>~30 Routes<br/>4 App Shells"]
    end

    SIMPLE -- "/api/* Vite Proxy" --> GW[":11400 Gateway"]
    SIMPLE -- "/bff/* Vite Proxy" --> BFF[":11406 BFF Service"]
    SIMPLE <-- "Socket.io Events" --> GW

    style SIMPLE fill:#1a1a2e,stroke:#e94560,color:#fff
    style GW fill:#533483,stroke:#e94560,color:#fff
    style BFF fill:#0f3460,stroke:#16213e,color:#fff
```

| Property | Value |
|---|---|
| **Name** | Spoke Template (Customer Portal, No-Code Builder & Platform Reference) |
| **Port** | `11404` |
| **Entry Point** | `src/main.tsx` |
| **Runtime** | Vite 8 + React 19 (CSR) |
| **Styling** | Tailwind CSS v4 + Shadcn UI (`@appsimple/ui`) |
| **State** | TanStack Query + Zustand |
| **Dev Command** | `vite` (via Turborepo) |

---

## 2. Communication

```mermaid
sequenceDiagram
    participant Browser as Spoke Template (:11404)
    participant Vite as Vite Dev Proxy
    participant GW as API Gateway (:11400)
    participant BFF as BFF Service (:11406)

    Browser->>Vite: fetch("/api/admin/data/Page")
    Vite->>GW: Proxy → /admin/data/Page
    GW-->>Vite: JSON Response
    Vite-->>Browser: Render via TanStack Query

    Browser->>Vite: fetch("/bff/spoke-objects")
    Vite->>BFF: Proxy → /bff/spoke-objects
    BFF-->>Vite: Sanitized DTO Response
    Vite-->>Browser: Render spoke data

    Note over Browser,GW: Real-Time via Socket.io
    GW-->>Browser: Event: DATA_CHANGED
    Browser->>Browser: useRealtime() → invalidateQueries()
```

| Channel | Target | Mechanism |
|---|---|---|
| **HTTP (Core)** | Gateway `:11400` | `/api/*` → Vite proxy → rewrite to `/` |
| **HTTP (Data)** | BFF `:11406` | `/bff/*` → Vite proxy (no rewrite) |
| **WebSocket** | Gateway `:11400` | `/socket.io` → `useRealtime()` hook |

### Dual Proxy Architecture

Unlike the Admin App (single proxy), the Spoke Template has **two** proxy targets:

| Proxy | Target | Purpose |
|---|---|---|
| `/api/*` | `http://localhost:11400` | Core Gateway APIs (auth, CMS, AI, admin data) |
| `/bff/*` | `http://localhost:11406` | BFF Service (Spoke DTO sanitization, JSON Schema introspection) |

---

## 3. Feature Domains (9)

```mermaid
graph TB
    subgraph DOMAINS ["Spoke Template — 9 Feature Domains"]
        direction TB

        subgraph BUILDER ["No-Code CMS"]
            D_SITE["Site Structure<br/>Page Builder · Advanced IDE<br/>Sitemap · Data Objects"]
        end

        subgraph PORTAL ["Portal & Theming"]
            D_THEME["Theming<br/>Brand · Components"]
            D_DASH["Dashboards<br/>Health · Tickets · Logs · AI"]
        end

        subgraph DATA ["Data & Bindings"]
            D_DATA["Data Hub<br/>Spoke Objects · Schema Studio"]
            D_BIND["Bindings<br/>Forms · Workflow Tester"]
        end

        subgraph COMMS ["Communication"]
            D_MSG["Messaging<br/>Email Templates · Alerts"]
            D_CHAT["Chat<br/>AI Chat Overlay"]
        end

        subgraph AI_GROUP ["AI"]
            D_AI["AI Orchestration<br/>Page Actions · Page Agents"]
        end

        subgraph IDENTITY ["Auth"]
            D_AUTH["Auth<br/>Login · SSO Callback"]
        end
    end

    style DOMAINS fill:#0f3460,stroke:#16213e,color:#fff
    style BUILDER fill:#533483,stroke:#e94560,color:#fff
    style PORTAL fill:#1a1a2e,stroke:#e94560,color:#fff
    style DATA fill:#1a1a2e,stroke:#16213e,color:#fff
    style COMMS fill:#16213e,stroke:#16213e,color:#fff
    style AI_GROUP fill:#533483,stroke:#16213e,color:#fff
    style IDENTITY fill:#0f3460,stroke:#e94560,color:#fff
```

### Site Structure — CMS Engine (Most Complex Domain)

The site-structure feature is the heart of the Spoke Template. It contains 7 internal subdirectories:

| Sub-Dir | Purpose |
|---|---|
| `pages/` | Route targets (CMS list, page builder, advanced IDE, sitemap, preview, dynamic viewer) |
| `components/` | Builder UI blocks, drag-and-drop canvas, property panels |
| `contexts/` | Page builder context (selected block, AST state, undo/redo) |
| `stores/` | Zustand stores for builder state |
| `registry/` | Block type registry (component definitions for the page builder) |
| `api/` | CMS API client functions |
| `config/` | Builder configuration constants |
| `utils/` | Builder utility functions |

| Sub-Page | Route | Purpose |
|---|---|---|
| CMS Pages List | `/admin/site-structure/pages` | Browse and manage CMS pages |
| Page Builder | `/admin/site-structure/pages/:id` | Drag-and-drop visual page builder |
| Advanced Builder IDE | `/admin/site-structure/pages/:id/advanced` | Code editor with Monaco + react-live preview |
| Sitemap Builder | `/admin/site-structure/navigation` | Hierarchical sitemap management |
| Data Objects | `/admin/site-structure/data-objects` | Spoke object data landscape |
| Schema Studio | `/admin/site-structure/data-objects/studio` | Visual spoke schema designer |
| Spoke Object View | `/admin/site-structure/data-objects/:modelName` | Per-object master-detail view |
| Object Schema | `/admin/site-structure/data-objects/:modelName/schema` | Per-object schema editor |

### Data Hub

| Sub-Page | Route | Purpose |
|---|---|---|
| Data Objects Landing | `/admin/site-structure/data-objects` | Browse Spoke data objects |
| Spoke Objects Page | `/admin/site-structure/data-objects/:modelName` | Master-detail record viewer |
| Spoke Schema Studio | `/admin/site-structure/data-objects/studio` | Visual schema designer |

### Dashboards (4 Sub-Pages)

| Sub-Page | Route | Purpose |
|---|---|---|
| Health Dashboard | `/admin/dashboards/health` | System health monitoring |
| Tickets Dashboard | `/admin/dashboards/tickets` | Support ticket overview |
| Logs Dashboard | `/admin/dashboards/logs` | Centralized log viewer |
| AI Validation | `/admin/dashboards/ai-validation` | AI response validation dashboard |

### Bindings (2 Sub-Pages)

| Sub-Page | Route | Purpose |
|---|---|---|
| Forms Binding | `/admin/bindings/forms` | Data binding configuration for forms |
| Workflow Tester | `/admin/bindings/tester` | Workflow execution testing sandbox |

### Messaging (2 Sub-Pages)

| Sub-Page | Route | Purpose |
|---|---|---|
| Email Templates | `/admin/messaging/email-templates` | Email template management |
| In-App Alerts | `/admin/messaging/in-app-alerts` | Alert notification configuration |

### AI Orchestration (2 Sub-Pages)

| Sub-Page | Route | Purpose |
|---|---|---|
| Page Actions | `/admin/ai/actions` | AI-accessible page action definitions |
| Page Management | `/admin/ai/pages` | Agent-to-page routing configuration |

### Theming (2 Sub-Pages)

| Sub-Page | Route | Purpose |
|---|---|---|
| Brand | `/admin/theming/brand` | Brand identity and color configuration |
| Components | `/admin/theming/components` | Component styling overrides |

---

## 4. Route Map

### Public Routes

| Route | Page | Auth |
|---|---|---|
| `/auth/login` | Login page | Public |
| `/auth/callback` | SSO callback | Public |
| `/unauthorized` | Permission denial | Public |
| `/preview/:id` | CMS page preview (isolated) | Public |
| `/*` | Dynamic CMS page viewer (PortalShell) | Public |

### Protected Routes (`read:admin` required)

| Route | Page |
|---|---|
| `/admin` | → Redirects to `/admin/theming` |
| `/admin/theming/brand` | Brand Settings |
| `/admin/theming/components` | Component Theming |
| `/admin/site-structure/pages` | CMS Pages List |
| `/admin/site-structure/pages/:id` | Page Builder |
| `/admin/site-structure/pages/:id/advanced` | Advanced Builder IDE |
| `/admin/site-structure/navigation` | Sitemap Builder |
| `/admin/site-structure/data-objects` | Data Objects Landing |
| `/admin/site-structure/data-objects/studio` | Spoke Schema Studio |
| `/admin/site-structure/data-objects/:modelName` | Spoke Object View |
| `/admin/site-structure/data-objects/:modelName/schema` | Object Schema Editor |
| `/admin/dashboards/health` | Health Dashboard |
| `/admin/dashboards/tickets` | Tickets Dashboard |
| `/admin/dashboards/logs` | Logs Dashboard |
| `/admin/dashboards/ai-validation` | AI Validation Dashboard |
| `/admin/bindings/forms` | Forms Binding |
| `/admin/bindings/tester` | Workflow Tester |
| `/admin/messaging/email-templates` | Email Templates |
| `/admin/messaging/in-app-alerts` | In-App Alerts |
| `/admin/ai/actions` | AI Page Actions |
| `/admin/ai/pages` | AI Page Management |

### Dynamic Portal Route

The `/*` catch-all route renders CMS-built pages at runtime through the `PortalShell` → `DynamicPageViewer` pipeline. This is the public-facing portal where end users see content created in the page builder.

---

## 5. Internal Architecture

```mermaid
graph TB
    subgraph APP ["App Architecture"]
        MAIN["main.tsx<br/>React DOM Root"]
        PROVIDERS["Providers<br/>Auth · Theme · Query · Realtime"]
        ROUTER["React Router v7<br/>createBrowserRouter"]
    end

    subgraph SHELLS ["4 Shells"]
        APPSH["AppShell<br/>Admin sidebar + header"]
        AUTHSH["AuthShell<br/>Centered card layout"]
        PORTALSH["PortalShell<br/>Public CMS portal wrapper"]
        FRONTSH["FrontendShell<br/>Public-facing layout"]
    end

    subgraph UNIQUE ["Spoke Template Unique Infrastructure"]
        CHAT_OVR["Chat Overlay<br/>AI chat floating panel<br/>+ DOM Scanner"]
        CHAT_CTX["ChatContext<br/>Agent resolution<br/>Page-aware routing"]
        BFF_LIB["BFF Client Libraries<br/>spoke-object-client<br/>data-model-client"]
        DYN_CRUD["DynamicCrudForm<br/>JSON Schema → auto-generated forms"]
    end

    subgraph FEATURES ["Feature Modules (9)"]
        FEAT["site-structure · data-hub · theming<br/>dashboards · bindings · messaging<br/>chat · ai-orchestration · auth"]
    end

    MAIN --> PROVIDERS
    PROVIDERS --> ROUTER
    ROUTER --> SHELLS
    SHELLS --> FEATURES
    UNIQUE --> FEATURES

    style APP fill:#0f3460,stroke:#e94560,color:#fff
    style SHELLS fill:#1a1a2e,stroke:#e94560,color:#fff
    style UNIQUE fill:#533483,stroke:#e94560,color:#fff
    style FEATURES fill:#16213e,stroke:#16213e,color:#fff
```

### What Makes Spoke Template Unique (vs Admin App)

| Capability | Spoke Template | Admin App |
|---|---|---|
| **BFF Proxy** | ✅ Dual proxy (`/api` + `/bff`) | ❌ Single proxy (`/api` only) |
| **CMS Page Builder** | ✅ Drag-and-drop + Advanced IDE | ❌ Not present |
| **Dynamic Portal** | ✅ `PortalShell` renders CMS pages publicly | ❌ Not present |
| **Chat Overlay** | ✅ AI chat overlay with DOM scanner | ❌ Not present |
| **Monaco Editor** | ✅ Code editing in Advanced Builder | ❌ Not present |
| **react-live** | ✅ Live React component preview | ❌ Not present |
| **dnd-kit** | ✅ Drag-and-drop for page builder | ❌ Not present |
| **SEO** | ✅ react-helmet-async for meta tags | ❌ Not present |
| **Theme Provider** | ✅ Dynamic theming context | ❌ Not present |

---

## 6. Directory Structure

```
apps/spoke-template/
├── public/                     # Static assets
├── src/
│   ├── main.tsx                # React DOM entry point
│   ├── index.css               # Global styles
│   ├── App.css                 # App-level CSS overrides
│   ├── app/
│   │   ├── layouts/
│   │   │   ├── app-shell.tsx       # Admin layout (sidebar + header)
│   │   │   ├── auth-shell.tsx      # Auth layout (centered card)
│   │   │   ├── portal-shell.tsx    # Public CMS portal wrapper
│   │   │   └── frontend-shell.tsx  # Public-facing shell
│   │   ├── providers/
│   │   │   ├── index.tsx           # Provider composition
│   │   │   ├── auth-provider.tsx   # JWT auth context
│   │   │   └── theme-provider.tsx  # Dynamic theming context
│   │   └── router/
│   │       ├── index.tsx           # Full route tree (~30 routes)
│   │       └── registry.tsx        # Route registry helpers
│   ├── components/
│   │   ├── chat/
│   │   │   ├── chat-overlay.tsx    # AI chat floating overlay (29KB)
│   │   │   ├── chat-overlay.css    # Chat overlay styles
│   │   │   └── dom-scanner.ts      # DOM element scanner for AI context
│   │   ├── layout/
│   │   │   ├── header/         # AppHeader
│   │   │   └── sidebar/        # AppSidebar with navigation
│   │   └── shared/
│   │       ├── dynamic-crud-form.tsx  # JSON Schema → auto-generated forms
│   │       ├── empty-state.tsx
│   │       ├── error-state.tsx
│   │       ├── loading-state.tsx
│   │       ├── metric-card.tsx
│   │       └── theme-toggle.tsx
│   ├── context/
│   │   └── chat-context.tsx    # AI chat context (agent resolution, page routing)
│   ├── config/
│   │   └── env.ts              # Environment config
│   ├── lib/
│   │   ├── spoke-object-client.ts  # BFF Spoke object API client
│   │   └── data-model-client.ts    # BFF data model API client
│   ├── hooks/
│   │   ├── use-realtime.ts         # WebSocket event subscription
│   │   └── realtime-provider.tsx   # Socket.io connection manager
│   ├── utils/                  # Utility functions
│   ├── features/               # 9 feature domain modules
│   │   ├── site-structure/     # CMS page builder (7 sub-dirs: api, components, config, contexts, pages, registry, stores, utils)
│   │   ├── data-hub/           # Spoke data objects (components, pages)
│   │   ├── theming/            # Brand & component theming (pages, utils)
│   │   ├── dashboards/         # Health, tickets, logs, AI validation (api, pages)
│   │   ├── bindings/           # Forms & workflow tester (api, pages)
│   │   ├── messaging/          # Email templates & alerts (pages)
│   │   ├── chat/               # AI chat feature (pages)
│   │   ├── ai-orchestration/   # Page actions & agent routing (config, pages)
│   │   └── auth/               # Login & SSO callback (pages)
│   ├── pages/                  # Standalone pages (Unauthorized)
│   └── assets/                 # Static assets
├── docs/                       # PROJECT.md, REQUIREMENTS.md, ROADMAP.md
├── vite.config.ts              # Dev server + dual proxy + build config
├── tsconfig.json               # TypeScript configuration
└── package.json
```

---

## 7. Authentication

| Mechanism | Implementation |
|---|---|
| **Auth Provider** | React Context in `auth-provider.tsx` storing JWT in `localStorage` |
| **Protected Routes** | `<ProtectedRoute>` wrapper checks `isAuthenticated` + optional `requiredPermission` |
| **Permission Gate** | `useHasPermission(permission)` hook |
| **Login Flow** | Email/password → JWT → redirect to `/admin/theming` |
| **SSO Flow** | Provider redirect → `/auth/callback` |
| **Public Portal** | `PortalShell` + `DynamicPageViewer` — no auth required for CMS pages |

---

## 8. Dependencies

| Package | Version | Purpose |
|---|---|---|
| `react` | ^19.2.4 | UI framework |
| `react-router-dom` | ^7.13.1 | Client-side routing |
| `@appsimple/ui` | workspace | Shared Shadcn component library |
| `@appsimple/shared-types` | ^1.0.0 | Cross-package TypeScript types |
| `@tanstack/react-query` | ^5.90.21 | Server state + cache management |
| `@tanstack/react-table` | ^8.21.3 | Data table rendering |
| `react-hook-form` | ^7.71.2 | Form state management |
| `@hookform/resolvers` | ^5.2.2 | Zod resolver for form validation |
| `zod` | ^4.3.6 | Schema validation |
| `zustand` | ^5.0.12 | Client-side state management |
| `socket.io-client` | ^4.8.3 | WebSocket real-time events |
| `@dnd-kit/core` | ^6.3.1 | Drag-and-drop framework (page builder) |
| `@dnd-kit/sortable` | ^10.0.0 | Sortable drag-and-drop |
| `@dnd-kit/utilities` | ^3.2.2 | dnd-kit utility helpers |
| `@monaco-editor/react` | ^4.7.0 | Code editor (Advanced Builder IDE) |
| `react-live` | ^4.1.8 | Live React component preview |
| `react-helmet-async` | ^3.0.0 | SEO meta tag management |
| `react-markdown` | ^10.1.0 | Markdown rendering (AI responses) |
| `reactflow` | ^11.11.4 | Visual flow diagrams |
| `framer-motion` | ^12.37.0 | Animations and transitions |
| `lucide-react` | ^0.477.0 | Icon library |
| `tailwindcss` | ^4.2.1 | Utility-first CSS |
| `vite` | ^8.0.0 | Build tooling + dev server |

---

## 9. Build Configuration

| Setting | Value |
|---|---|
| **Chunk Size Warning** | 1000 KB |
| **Manual Chunks** | `vendor-react`, `vendor-ui`, `vendor-core` |
| **Strict Port** | `true` — fails if 11404 is occupied |
| **Optimized Deps** | Force-refreshed on every dev start |
