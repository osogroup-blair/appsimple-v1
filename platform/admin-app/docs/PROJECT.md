---
document_type: project-intent
status: active
last_updated: 2026-03-26
tags:
  - project
  - admin-app
  - platform
dependencies:
  - docs/PROJECT.md
  - services/api-gateway/docs/PROJECT.md
---

# Admin App — Internal Administration Portal

The Admin App is the primary **Platform UI** for system administrators. It provides a comprehensive internal tooling dashboard for managing users, data models, AI agents, workflows, API Studio, telemetry, and platform governance — all communicating exclusively through the API Gateway Hub.

---

## 1. Application Snapshot

```mermaid
graph LR
    subgraph ADMIN ["Admin App"]
        direction TB
        PORT[":11401"]
        STACK["Vite 8 · React 19 · TypeScript<br/>Tailwind v4 · Shadcn UI<br/>TanStack · ReactFlow · Zustand"]
        SCALE["19 Feature Domains<br/>40+ Routes<br/>2 App Shells"]
    end

    ADMIN -- "/api/* Vite Proxy" --> GW[":11400 Gateway"]
    ADMIN <-- "Socket.io Events" --> GW

    style ADMIN fill:#1a1a2e,stroke:#e94560,color:#fff
    style GW fill:#533483,stroke:#e94560,color:#fff
```

| Property | Value |
|---|---|
| **Name** | Admin App (Internal Tooling Dashboard) |
| **Port** | `11401` |
| **Entry Point** | `src/main.tsx` |
| **Runtime** | Vite 8 + React 19 (CSR) |
| **Styling** | Tailwind CSS v4 + Shadcn UI (`@appsimple/ui`) |
| **State** | TanStack Query + Zustand |
| **Dev Command** | `vite` (via Turborepo) |

---

## 2. Communication

```mermaid
sequenceDiagram
    participant Browser as Admin App (:11401)
    participant Vite as Vite Dev Proxy
    participant GW as API Gateway (:11400)

    Browser->>Vite: fetch("/api/admin/users")
    Vite->>GW: Proxy → /admin/users
    GW-->>Vite: JSON Response
    Vite-->>Browser: Render via TanStack Query

    Note over Browser,GW: Real-Time via Socket.io
    GW-->>Browser: Event: USER_UPDATED
    Browser->>Browser: useRealtime() → invalidateQueries()
```

| Channel | Mechanism |
|---|---|
| **HTTP** | Relative `/api/...` URLs → Vite proxy → Gateway `:11400` |
| **WebSocket** | `/socket.io` Vite proxy → `useRealtime()` hook → TanStack Query invalidation |
| **Proxy Config** | `vite.config.ts` rewrites `/api/*` → `http://localhost:11400` |

---

## 3. Feature Domains (19)

```mermaid
graph TB
    subgraph DOMAINS ["Admin App — 19 Feature Domains"]
        direction TB

        subgraph CORE ["Core Administration"]
            D_DASH["Dashboard"]
            D_USERS["Users"]
            D_IAM["IAM"]
            D_RBAC["RBAC"]
            D_TENANTS["Tenants"]
            D_SETTINGS["Settings"]
            D_PROFILE["Profile"]
        end

        subgraph INTELLIGENCE ["AI & Intelligence"]
            D_INTEL["Intelligence<br/>10 sub-pages"]
        end

        subgraph DATA_GROUP ["Data & Schema"]
            D_DATA["Data Explorer<br/>5 sub-pages"]
            D_MODELER["Data Modeler"]
            D_STUDIO["API Studio"]
        end

        subgraph OPS ["Operations"]
            D_LOGS["Logs"]
            D_NOTIF["Notifications"]
            D_SUPPORT["Support"]
            D_SYSTEM["System"]
        end

        subgraph DX ["Developer Experience"]
            D_API["Developer API"]
            D_WIKI["Wiki"]
            D_SANDBOX["Sandbox<br/>8 showcases"]
        end
    end

    style DOMAINS fill:#0f3460,stroke:#16213e,color:#fff
    style CORE fill:#1a1a2e,stroke:#e94560,color:#fff
    style INTELLIGENCE fill:#533483,stroke:#e94560,color:#fff
    style DATA_GROUP fill:#1a1a2e,stroke:#16213e,color:#fff
    style OPS fill:#16213e,stroke:#16213e,color:#fff
    style DX fill:#0f3460,stroke:#e94560,color:#fff
```

### Domain Breakdown

| Domain | Route | Purpose |
|---|---|---|
| **Dashboard** | `/admin` | System-wide KPI metrics and overview |
| **Users** | `/admin/users` | User list, role assignment, invitations, CRUD |
| **IAM** | `/admin/iam` | Identity & access management hub |
| **Authentication** | `/admin/authentication` | Auth provider config, SSO, branding, security policies |
| **RBAC** | (via IAM) | Role & permission management |
| **Tenants** | `/admin/tenants` | Multi-tenant management and dashboard |
| **Settings** | `/admin/settings` | Platform config + connected app registry |
| **Profile** | `/admin/profile` | Admin user profile management |
| **Support** | `/admin/support` | Support ticket dashboard and status management |
| **Logs** | `/admin/logs` | Real-time centralized telemetry log browser |
| **Notifications** | `/admin/notifications` | Template management, outbound logs, test sends |
| **System** | (via routes) | Health checks and system diagnostics |
| **Developer API** | `/admin/api` | Developer-facing API documentation |
| **Wiki** | (public) | Knowledge base / documentation |

### Intelligence Domain (10 Sub-Pages)

| Sub-Page | Route | Purpose |
|---|---|---|
| Chatbot Studio | `/admin/intelligence/chatbots` | Multi-turn conversational AI management |
| AI Agents | `/admin/intelligence/agents` | Agent persona configuration (model, prompt, tools) |
| AI Workflows | `/admin/intelligence/workflows` | Workflow list and management |
| Workflow Builder | `/admin/intelligence/workflows/builder/:id` | Visual DAG workflow builder (ReactFlow) |
| AI Skills | `/admin/intelligence/skills` | Skill bundle management and assignment |
| Tool Management | `/admin/intelligence/tools` | AI tool registry (API, workflow, built-in) |
| Knowledge Studio | `/admin/intelligence/knowledge` | RAG document management and embedding config |
| AI Settings | `/admin/intelligence/settings` | Multi-provider LLM configuration |
| AI Logs | `/admin/intelligence/logs` | AI invocation and execution logs |
| Integrations Hub | `/admin/integrations` | External integration connector management |

### Data Domain (5 Sub-Pages)

| Sub-Page | Route | Purpose |
|---|---|---|
| Data Objects Library | `/admin/data` | Browse all available Prisma data models |
| Spoke Objects | `/admin/data/spokes` | Dynamic Spoke data object management |
| Data Grid | `/admin/data/:model/entries` | Paginated record viewer with inline CRUD |
| Schema Builder | `/admin/data/:model/schema` | Visual schema definition |
| Metadata Editor | `/admin/data/:model/metadata` | Model metadata configuration |
| Sync Rules | `/admin/data/:model/sync` | Data synchronization rule management |
| Data Sources | `/admin/storage` | External database connections |

### API Studio

| Route | Purpose |
|---|---|
| `/admin/studio` | REST endpoint sandbox with collection management |

---

## 4. Route Map

### Public Routes

| Route | Page | Auth |
|---|---|---|
| `/auth/login` | Login page | Public |
| `/auth/callback` | SSO callback handler | Public |
| `/accept-invite` | User invitation acceptance | Public |
| `/unauthorized` | Permission denial screen | Public |

### Protected Routes (`read:admin` required)

| Route | Page |
|---|---|
| `/admin` | Dashboard |
| `/admin/users` | User Management |
| `/admin/iam` | IAM Dashboard |
| `/admin/authentication` | Auth Hub |
| `/admin/tenants` | Tenant List |
| `/admin/tenants/:id` | Tenant Dashboard |
| `/admin/settings` | Settings |
| `/admin/settings/applications` | Application Registry |
| `/admin/support` | Support Tickets |
| `/admin/data` | Data Objects Library |
| `/admin/data/spokes` | Spoke Objects |
| `/admin/data/:model/entries` | Data Grid |
| `/admin/data/:model/schema` | Schema Builder |
| `/admin/data/:model/metadata` | Metadata Editor |
| `/admin/data/:model/sync` | Sync Rules |
| `/admin/storage` | Data Sources |
| `/admin/logs` | Telemetry Logs |
| `/admin/api` | Developer API |
| `/admin/studio` | API Studio Sandbox |
| `/admin/intelligence/chatbots` | Chatbot Studio |
| `/admin/intelligence/workflows` | AI Workflows |
| `/admin/intelligence/workflows/builder/:id` | Workflow Builder |
| `/admin/intelligence/agents` | AI Agents |
| `/admin/intelligence/skills` | AI Skills |
| `/admin/intelligence/tools` | Tool Management |
| `/admin/intelligence/knowledge` | Knowledge Studio |
| `/admin/intelligence/settings` | AI Settings |
| `/admin/intelligence/logs` | AI Logs |
| `/admin/integrations` | Integrations Hub |
| `/admin/notifications` | Notification Management |
| `/admin/profile` | User Profile |

### Sandbox Routes (No Auth)

| Route | Showcase |
|---|---|
| `/sandbox` | Home (index of all showcases) |
| `/sandbox/primitives` | 30+ Shadcn UI primitives |
| `/sandbox/forms` | React Hook Form + Zod patterns |
| `/sandbox/feedback` | Toast, Alert, Loading states |
| `/sandbox/feature-layouts` | Page layout patterns |
| `/sandbox/animations` | Framer Motion animations |
| `/sandbox/complex` | Complex UI blocks |
| `/sandbox/data-views` | TanStack Table patterns |
| `/sandbox/state` | State management patterns |

---

## 5. Internal Architecture

```mermaid
graph TB
    subgraph APP_SHELL ["App Architecture"]
        MAIN["main.tsx<br/>React DOM Root"]
        PROVIDERS["Providers<br/>Auth · Query · Realtime · Theme"]
        ROUTER["React Router v7<br/>createBrowserRouter"]
    end

    subgraph SHELLS ["Shells"]
        APPSH["AppShell<br/>Sidebar + Header + Outlet"]
        AUTHSH["AuthShell<br/>Centered card layout"]
        SANDSH["SandboxShell<br/>Reference component layout"]
    end

    subgraph FEATURES ["Feature Modules (19)"]
        FEAT["Each feature contains:<br/>pages/ — route targets<br/>components/ — domain UI<br/>store/ — local state (optional)"]
    end

    subgraph SHARED ["Shared Layer"]
        HOOKS["hooks/<br/>useRealtime · RealtimeProvider"]
        COMPS["components/<br/>AppSidebar · AppHeader<br/>MetricCard · EmptyState<br/>ErrorState · LoadingState<br/>PageHeader · ThemeToggle"]
        CTX["context/<br/>Shared React contexts"]
    end

    MAIN --> PROVIDERS
    PROVIDERS --> ROUTER
    ROUTER --> SHELLS
    SHELLS --> FEATURES
    SHARED --> FEATURES

    style APP_SHELL fill:#0f3460,stroke:#e94560,color:#fff
    style SHELLS fill:#1a1a2e,stroke:#e94560,color:#fff
    style FEATURES fill:#533483,stroke:#e94560,color:#fff
    style SHARED fill:#16213e,stroke:#16213e,color:#fff
```

---

## 6. Directory Structure

```
platform/admin-app/
├── public/                     # Static assets
├── src/
│   ├── main.tsx                # React DOM entry point
│   ├── index.css               # Global styles (@import tailwindcss)
│   ├── App.css                 # App-level CSS overrides
│   ├── app/
│   │   ├── layouts/
│   │   │   ├── app-shell.tsx       # Main admin layout (Sidebar + Header)
│   │   │   └── auth-shell.tsx      # Auth page layout (centered card)
│   │   ├── providers/
│   │   │   ├── index.tsx           # Provider composition (Auth + Query + Realtime)
│   │   │   └── auth-provider.tsx   # JWT auth context + ProtectedRoute
│   │   └── router/
│   │       ├── index.tsx           # Full route tree (40+ routes)
│   │       └── registry.tsx        # Route registry helpers
│   ├── components/
│   │   ├── layout/
│   │   │   ├── header/         # AppHeader with breadcrumbs + user menu
│   │   │   └── sidebar/        # AppSidebar with navigation tree
│   │   └── shared/
│   │       ├── empty-state.tsx
│   │       ├── error-state.tsx
│   │       ├── loading-state.tsx
│   │       ├── metric-card.tsx
│   │       ├── page-header.tsx
│   │       └── theme-toggle.tsx
│   ├── context/                # Shared React contexts
│   ├── hooks/
│   │   ├── use-realtime.ts         # WebSocket event subscription hook
│   │   └── realtime-provider.tsx   # Socket.io connection manager
│   ├── features/               # 19 feature domain modules
│   │   ├── auth/               # Login, SSO callback
│   │   ├── dashboard/          # KPI overview
│   │   ├── users/              # User CRUD + role assignment
│   │   ├── iam/                # IAM dashboard + auth hub
│   │   ├── rbac/               # Role & permission config
│   │   ├── tenants/            # Multi-tenant management
│   │   ├── settings/           # Platform config + app registry
│   │   ├── profile/            # User profile
│   │   ├── intelligence/       # AI agents, workflows, chatbot, tools, skills, knowledge, settings, logs
│   │   ├── studio/             # API Studio sandbox + store
│   │   ├── data/               # Dynamic data explorer + schema builder + spokes
│   │   ├── data-modeler/       # Visual data model designer
│   │   ├── logs/               # Real-time telemetry browser
│   │   ├── notifications/      # Template management + logs
│   │   ├── support/            # Ticket management
│   │   ├── system/             # Health & diagnostics
│   │   ├── developer-api/      # API documentation
│   │   ├── wiki/               # Knowledge base
│   │   └── sandbox/            # Component reference (8 showcases, 30+ examples)
│   ├── pages/                  # Standalone pages (AcceptInvite, Unauthorized)
│   └── assets/                 # Static assets (images, icons)
├── docs/                       # PROJECT.md, REQUIREMENTS.md, ROADMAP.md
├── vite.config.ts              # Dev server + proxy + build config
├── tsconfig.json               # TypeScript configuration
└── package.json
```

---

## 7. Data Architecture (Tenant-Centric)

The platform enforces a strict multi-tenant data architecture using PostgreSQL constraints and application-layer scopes.

### Core Rules for Data Models
- **Tenant Isolation**: ALL business data models (e.g. `Company`, `Contact`, or dynamic `SpokeObjectStore` records) MUST include a `tenantId String?` column in Prisma, an index `@@index([tenantId])`, and a relation to the `Tenant` model.
- **REST API Enforcement**: The API Gateway dynamically injects `req.tenantScope(model)` into all generic CRUD queries (`/api/admin/data/:model`). If a model has a `tenantId`, it is strictly isolated to the incoming request's active tenant without requiring manual controller updates.
- **Platform/Super Admin Context**: Super Admins resolve to a `tenantId: null` or are assigned to the default `Platform` tenant, granting cross-tenant visibility where appropriate.
- **Development Bypasses**: Bypassing tenant constraints via `x-app-source: app-simple` is strictly disabled in `production` environments to enforce secure zero-trust data access.

---

## 8. Authentication

| Mechanism | Implementation |
|---|---|
| **Auth Provider** | React Context in `auth-provider.tsx` storing JWT in `localStorage` |
| **Protected Routes** | `<ProtectedRoute>` wrapper checks `isAuthenticated` + optional `requiredPermission` |
| **Permission Gate** | `useHasPermission(permission)` hook for granular UI control |
| **Login Flow** | Email/password → JWT → `localStorage` → redirect to `/admin` |
| **SSO Flow** | Provider redirect → `/auth/callback` → JWT exchange |
| **Invitation Flow** | Email link → `/accept-invite` → account setup |
| **Unauthorized** | Permission failures redirect to `/unauthorized` page |

---

## 9. Dependencies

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
| `framer-motion` | ^12.37.0 | Animations and transitions |
| `lucide-react` | ^0.477.0 | Icon library |
| `reactflow` | ^11.11.4 | Visual workflow builder canvas |
| `react-resizable-panels` | ^4.7.5 | Resizable panel layouts |
| `react-markdown` | ^10.1.0 | Markdown rendering (AI responses) |
| `tailwindcss` | ^4.2.1 | Utility-first CSS |
| `vite` | ^8.0.0 | Build tooling + dev server |

---

## 10. Build Configuration

| Setting | Value |
|---|---|
| **Chunk Size Warning** | 1000 KB |
| **Manual Chunks** | `vendor-react` (React core), `vendor-ui` (Lucide, Framer, TanStack, Shadcn), `vendor-core` (other node_modules) |
| **Strict Port** | `true` — fails if 11401 is occupied |
| **Optimized Deps** | Force-refreshed on every dev start |
