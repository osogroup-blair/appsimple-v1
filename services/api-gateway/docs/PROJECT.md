---
document_type: project-intent
status: active
last_updated: 2026-03-26
tags:
  - project
  - api-gateway
  - hub
dependencies:
  - docs/PROJECT.md
---

# API Gateway — The Hub

The API Gateway is the **brain** of the App Simple platform. It is the single backend process that all frontend Spokes communicate with — the only application permitted to connect to the database, manage secrets, orchestrate AI, and broadcast real-time events.

---

## 1. Application Snapshot

```mermaid
graph LR
    subgraph GATEWAY ["API Gateway"]
        direction TB
        PORT[":11400"]
        STACK["Express 5 · Prisma · Socket.io<br/>OpenAI · Anthropic · Gemini<br/>Sharp · Cron · Handlebars"]
        SCALE["24 Controllers · 17 Services<br/>12 AI Tools · 76 Prisma Models<br/>120+ REST Endpoints"]
    end

    style GATEWAY fill:#1a1a2e,stroke:#e94560,color:#fff
```

| Property | Value |
|---|---|
| **Name** | API Gateway (Hub) |
| **Port** | `11400` |
| **Entry Point** | `src/index.ts` |
| **Runtime** | Node.js + Express 5 |
| **Database** | PostgreSQL via Prisma ORM |
| **Real-Time** | Socket.io (shared HTTP server) |
| **AI Providers** | OpenAI, Anthropic, Google Gemini |
| **Dev Command** | `tsx watch src/index.ts` |

---

## 2. Internal Architecture

```mermaid
graph TB
    subgraph ENTRY ["Request Pipeline"]
        REQ["Inbound Request"] --> TENANT["Tenant Middleware"]
        TENANT --> ACTIVITY["Activity Logger"]
        ACTIVITY --> AUTH_MW["JWT Auth"]
        AUTH_MW --> RBAC_MW["RBAC Permission Check"]
        RBAC_MW --> CTRL["Controller"]
    end

    subgraph CORE ["Core Services"]
        direction TB
        CTRL --> SVC["Service Layer<br/>17 services"]
        SVC --> PRISMA["Prisma ORM"]
        PRISMA --> DB[(PostgreSQL<br/>76 Models)]
    end

    subgraph REALTIME ["Real-Time"]
        CTRL --> WS_OUT["Socket.io Emit"]
        WS_OUT --> ROOMS["Rooms: broadcast · admin · user:id"]
    end

    subgraph BACKGROUND ["Background"]
        SYNC["Sync Worker"]
        CRON["Cron Daemon"]
        BGWORKER["Background Worker"]
    end

    style ENTRY fill:#0f3460,stroke:#e94560,color:#fff
    style CORE fill:#1a1a2e,stroke:#e94560,color:#fff
    style REALTIME fill:#533483,stroke:#e94560,color:#fff
    style BACKGROUND fill:#16213e,stroke:#16213e,color:#fff
```

---

## 3. Middleware Stack

Requests pass through these layers in order:

| # | Middleware | File | Purpose |
|---|---|---|---|
| 1 | Helmet | (npm) | HTTP security headers |
| 2 | CORS | (npm) | Origin allowlist from `ALLOWED_ORIGINS` env |
| 3 | Tenant Enforcement | `tenant.middleware.ts` | Extracts and validates tenant context |
| 4 | Activity Logger | `activityLogger.ts` | Per-domain request logging and telemetry |
| 5 | JWT Auth | `auth.ts` | Token validation via `requireAuth` |
| 6 | RBAC Permissions | `auth.ts` | `requirePermission('read:admin')` and dynamic model permissions |
| 7 | Spoke Permissions | `auth.ts` | `requireSpokePermission('write')` for Spoke object access |
| 8 | Simulation | `simulation.ts` | Mock mode for testing without real data |
| 9 | Auth Proxy | `auth-proxy.middleware.ts` | Integration connector vault resolution |
| 10 | Error Handler | `errorHandler.ts` | Global error catch and formatting |

---

## 4. Route Map

### 4.1 Authentication (`/auth`)

| Method | Path | Auth | Handler |
|---|---|---|---|
| POST | `/auth/login` | Public | Login with email/password |
| POST | `/auth/signup` | Public | Create new account |
| POST | `/auth/verify-registration` | Public | Email verification |
| POST | `/auth/forgot-password` | Public | Password reset request |
| POST | `/auth/reset-password` | Public | Password reset execution |
| POST | `/auth/accept-invite` | Public | Accept user invitation |
| GET | `/auth/me` | JWT | Get current user profile |
| PATCH | `/auth/me` | JWT | Update current user profile |
| GET | `/auth/branding` | Public | Fetch tenant auth branding |
| GET | `/auth/sso/providers` | Public | List SSO providers |
| GET | `/auth/sso/authorize` | Public | SSO authorization redirect |
| GET | `/auth/sso/callback` | Public | SSO callback handler |

### 4.2 Admin (`/admin`)

| Method | Path | Auth | Handler |
|---|---|---|---|
| **User Management** ||||
| GET | `/admin/users` | Admin | List all users |
| POST | `/admin/users` | Admin | Create user |
| POST | `/admin/users/invite` | Admin | Send user invitation |
| PATCH | `/admin/users/:id/role` | Admin | Change user role |
| PATCH | `/admin/users/:id/tenant` | Admin | Assign tenant |
| DELETE | `/admin/users/:id` | Admin | Delete user |
| POST | `/admin/users/:id/app-roles` | Admin | Assign application role |
| DELETE | `/admin/users/:id/app-roles/:appId/:roleId` | Admin | Revoke application role |
| **Settings** ||||
| GET | `/admin/settings` | Admin | Get system settings |
| PATCH | `/admin/settings/:key` | Admin | Update setting |
| **Auth Config** ||||
| * | `/admin/auth/*` | Admin | Auth settings (providers, branding, security) |
| **Tenants** ||||
| GET/POST | `/admin/tenants` | Admin | List / create tenants |
| PATCH/DELETE | `/admin/tenants/:id` | Admin | Update / delete tenant |
| POST | `/admin/tenants/:id/subscriptions` | Admin | Toggle subscriptions |
| POST | `/admin/tenants/:id/bulk-app-access` | Admin | Bulk app access |
| **Applications** ||||
| GET | `/admin/applications` | Admin | List connected apps |
| **Theme** ||||
| GET/PUT | `/admin/theme` | Admin | Get / update theme config |
| **Connections** ||||
| GET/POST | `/admin/connections` | Admin | List / create DB connections |
| POST | `/admin/connections/test` | Admin | Test connection |
| PATCH/DELETE | `/admin/connections/:id` | Admin | Update / delete |
| **Dynamic Data** ||||
| GET | `/admin/data-models` | Admin | List app data models |
| GET | `/admin/data-models/available` | Admin | Available Prisma models |
| GET | `/admin/data/models` | Admin | List all model names |
| GET | `/admin/data/schema` | Admin | Get schema definition |
| POST | `/admin/data/schema/deploy` | Admin | Deploy schema changes |
| GET | `/admin/data/:model` | Admin | Read model records |
| POST | `/admin/data/:model/query` | Admin | Advanced query |
| POST | `/admin/data/:model` | Admin | Create record |
| PATCH | `/admin/data/:model/:id` | Admin | Update record |
| DELETE | `/admin/data/:model/:id` | Admin | Delete record |
| **API Studio** ||||
| POST | `/admin/studio/execute` | Admin | Execute sandbox request |
| GET/POST/DELETE | `/admin/studio/collections*` | Admin | Studio collection CRUD |
| PATCH/DELETE | `/admin/studio/requests*` | Admin | Studio request CRUD |
| **Notifications** ||||
| GET/POST | `/admin/notifications/templates` | Admin | Template CRUD |
| GET/PATCH/DELETE | `/admin/notifications/templates/:id` | Admin | Template by ID |
| GET | `/admin/notifications/logs` | Admin | Outbound notification logs |
| POST | `/admin/notifications/test` | Admin | Test notification send |
| **Support** ||||
| GET | `/admin/support/tickets` | Admin | List support tickets |
| PATCH | `/admin/support/tickets/:id/status` | Admin | Update ticket status |

### 4.3 AI Intelligence (`/ai`)

| Method | Path | Auth | Handler |
|---|---|---|---|
| **Chatbot** ||||
| POST | `/ai/chat` | JWT | Multi-turn chat (JSON + SSE streaming) |
| **Provider Config** ||||
| GET | `/ai/config/providers` | JWT | List all provider configs |
| GET | `/ai/config/provider` | JWT | Get specific provider |
| POST | `/ai/config/provider` | JWT | Update provider config |
| POST | `/ai/config/test-connection` | JWT | Test LLM connection |
| POST | `/ai/config/sync-models` | JWT | Sync available models |
| **Skills** ||||
| GET/POST | `/ai/skills` | JWT | List / create skills |
| PUT/DELETE | `/ai/skills/:id` | JWT | Update / delete skill |
| GET | `/ai/skills/agent/:agentId` | JWT | Get agent's skills |
| POST | `/ai/skills/agent/:agentId/assign` | JWT | Assign skills to agent |
| **Workflows** ||||
| GET/POST | `/ai/workflows` | JWT | List / create workflows |
| GET/PUT/DELETE | `/ai/workflows/:id` | JWT | Workflow CRUD |
| POST | `/ai/workflows/:id/execute` | JWT | Execute workflow |
| POST/GET | `/ai/workflows/webhook/:id` | Public | Webhook trigger |
| **Executions** ||||
| GET | `/ai/executions` | JWT | List all executions |
| GET | `/ai/workflows/:id/executions` | JWT | Executions per workflow |
| GET | `/ai/workflows/executions/paused` | JWT | Paused (awaiting approval) |
| GET | `/ai/workflows/executions/:id/status` | JWT | Execution status poll |
| GET | `/ai/workflows/executions/:id/rehydrate` | JWT | Debug replay |
| POST | `/ai/workflows/executions/:id/resume` | JWT | Human-in-the-loop resume |
| **Sandbox** ||||
| POST | `/ai/workflows/evaluate/node` | JWT | Dry-run node evaluation |
| **Feedback** ||||
| POST | `/ai/feedback` | JWT | Submit RLHF feedback |

### 4.4 AI Tools (`/ai/tools`)

| Method | Path | Auth | Handler |
|---|---|---|---|
| GET/POST | `/ai/tools` | JWT | List / register tools |
| GET/PUT/DELETE | `/ai/tools/:id` | JWT | Tool CRUD |
| POST | `/ai/tools/:id/test` | JWT | Test tool execution |
| GET | `/ai/tools/grants/:agentId` | JWT | Get agent tool grants |
| POST | `/ai/tools/grants/:agentId` | JWT | Set agent tool grants |

### 4.5 Other Domains

| Prefix | Routes | Auth | Purpose |
|---|---|---|---|
| `/rbac` | 6 endpoints | JWT + `write:roles` | Roles, permissions, assignment |
| `/telemetry` | 8 endpoints | Mixed | Log ingestion (public) + admin log/rule/setting CRUD |
| `/schema` | 1 endpoint | JWT + Admin | Prisma schema introspection |
| `/knowledge` | 8 endpoints | JWT | KB status, config, sync, document CRUD, embedding provider |
| `/chat` | 5 endpoints | JWT | Agent resolution, page-agent route CRUD |
| `/spoke-objects` | 10 endpoints | JWT + Spoke perm | Spoke object CRUD + templates |
| `/integrations` | 1 endpoint | JWT | Integration connector listing |
| `/mock` | Dynamic | Public | Mock server request handler |
| `/v1/system` | System routes | JWT | System diagnostics |
| `/v1/health` | Health routes | Public | Service health checks |

### 4.6 Inline Routes (in `index.ts`)

| Method | Path | Auth | Purpose |
|---|---|---|---|
| GET | `/public/cms` | Tenant | Full CMS payload (sitemap + pages + A/B experiments) |
| GET | `/public/cms/page/:id/data` | Tenant | Dynamic view data execution (Prisma query graph) |
| POST | `/admin/cms/evaluate-view` | JWT | Live data evaluation panel |
| POST | `/public/support/tickets` | JWT | Public ticket submission |
| POST | `/api/proxy-integration` | Auth Proxy | Integration vault proxy |
| GET | `/public/assets` | Public | Edge asset image transcoder (Sharp → WebP) |
| GET | `/health` | Public | Legacy health check |

---

## 5. Database Schema (76 Prisma Models)

```mermaid
graph TB
    subgraph IDENTITY ["Identity & Access (12 models)"]
        User
        Role
        Permission
        RolePermission
        Tenant
        TenantSubscription
        Application
        UserApplicationRole
        IdentityProvider
        AuthBranding
        SecurityPolicy
        VerificationToken
    end

    subgraph AI ["AI & Intelligence (18 models)"]
        AiAgent
        AiTool
        AiToolGrant
        AiSkill
        AiAgentSkill
        AiSkillTool
        AiWorkflow
        AiWorkflowVersion
        AiWorkflowConfig
        AiWorkflowStep
        AiExecutionLog
        AiExecutionTrace
        AiNodeExecutionState
        AiChatSession
        AiChatMessage
        AiInvocationLog
        AiBackgroundTask
        AiFeedback
        AiProviderConfig
    end

    subgraph CONTENT ["Content & CMS (6 models)"]
        Page
        PageRevision
        SitemapNode
        Experiment
        ExperimentVariant
        IntegrationsConfig
    end

    subgraph DATA ["Dynamic Data (4 models)"]
        SpokeObjectStore
        SpokeTemplate
        ModelMetadata
        DataSourceConnection
    end

    subgraph KNOWLEDGE ["Knowledge (2 models)"]
        KnowledgeDocument
        KnowledgeEmbedding
    end

    subgraph DX ["Developer Experience (8 models)"]
        ApiSchema
        MockRoute
        AppDomain
        AppFeature
        ApiDependency
        TestScript
        CollectionVariable
        TestResult
    end

    subgraph STUDIO ["API Studio (3 models)"]
        StudioCollection
        StudioRequest
        StudioEnvironment
    end

    subgraph OPS ["Operations (7 models)"]
        SystemLog
        LoggingRule
        SystemSetting
        NotificationTemplate
        NotificationLog
        Ticket
        AuditLog
    end

    subgraph INTEGRATIONS ["Integrations (3 models)"]
        IntegrationConnector
        EnvironmentMapping
        DataSyncRule
        SyncEventLog
    end

    subgraph BUSINESS ["Business Domain (5 models)"]
        Company
        Contact
        Deal
        Activity
        PageAgentRoute
    end

    subgraph COMMERCE ["Commerce (3 models)"]
        Product
        Order
        OrderItem
    end

    subgraph THEMING ["Theming (1 model)"]
        ThemeConfig
    end

    style IDENTITY fill:#0f3460,stroke:#e94560,color:#fff
    style AI fill:#533483,stroke:#e94560,color:#fff
    style CONTENT fill:#1a1a2e,stroke:#e94560,color:#fff
    style DATA fill:#1a1a2e,stroke:#16213e,color:#fff
    style KNOWLEDGE fill:#533483,stroke:#16213e,color:#fff
    style DX fill:#0f3460,stroke:#16213e,color:#fff
    style STUDIO fill:#16213e,stroke:#e94560,color:#fff
    style OPS fill:#16213e,stroke:#16213e,color:#fff
    style INTEGRATIONS fill:#0f3460,stroke:#e94560,color:#fff
    style BUSINESS fill:#1a1a2e,stroke:#e94560,color:#fff
    style COMMERCE fill:#533483,stroke:#e94560,color:#fff
    style THEMING fill:#16213e,stroke:#16213e,color:#fff
```

---

## 6. Directory Structure

```
services/api-gateway/
├── prisma/
│   ├── schema.prisma          # 76 models
│   └── seed.ts                # Seed data (users, roles, permissions, apps)
├── src/
│   ├── index.ts               # Express + Socket.io server entry point
│   ├── controllers/           # 24 route handler modules
│   │   ├── admin/             # Tenants, Applications, Theme sub-controllers
│   │   ├── auth.controller.ts
│   │   ├── admin.controller.ts
│   │   ├── ai.controller.ts
│   │   ├── ai-skill.controller.ts
│   │   ├── ai-feedback.controller.ts
│   │   ├── chat-routing.controller.ts
│   │   ├── knowledge.controller.ts
│   │   ├── tools.controller.ts
│   │   ├── spoke.controller.ts
│   │   ├── spoke-template.controller.ts
│   │   ├── rbac.controller.ts
│   │   ├── telemetry.controller.ts
│   │   ├── notification.controller.ts
│   │   ├── support.controller.ts
│   │   ├── schema.controller.ts
│   │   ├── mock.controller.ts
│   │   ├── data-model.controller.ts
│   │   ├── studio.controller.ts
│   │   ├── studio-storage.controller.ts
│   │   ├── connections.controller.ts
│   │   ├── apps.controller.ts
│   │   ├── auth-settings.controller.ts
│   │   ├── health.controller.ts
│   │   └── system.controller.ts
│   ├── services/              # 17 business logic services
│   │   ├── ai-tools/          # 12 built-in AI tool definitions + registry
│   │   ├── ai-orchestrator.engine.ts
│   │   ├── chatbot.service.ts
│   │   ├── workflow-orchestrator.service.ts
│   │   ├── llm-factory.service.ts
│   │   ├── llm-execution.service.ts
│   │   ├── knowledge.service.ts
│   │   ├── react-evaluation.engine.ts
│   │   ├── ai-state.service.ts
│   │   ├── schema.compiler.ts
│   │   ├── assertion.engine.ts
│   │   ├── notification.service.ts
│   │   ├── telemetry.service.ts
│   │   ├── background-worker.service.ts
│   │   ├── cron-daemon.service.ts
│   │   ├── sync-engine.service.ts
│   │   ├── sync-worker.service.ts
│   │   └── spoke-gc.service.ts
│   ├── middleware/            # 6 middleware modules
│   ├── routes/                # 16 Express Router configs
│   ├── repositories/          # Data access patterns
│   ├── lib/                   # Shared utilities
│   ├── utils/                 # Helper functions (prop-interpolator, etc.)
│   ├── ws/                    # Socket.io server + event constants
│   ├── db/                    # Prisma client singleton
│   └── scripts/               # Utility scripts
├── docs/                      # PROJECT.md, REQUIREMENTS.md, ROADMAP.md
└── package.json
```

---

## 7. Background Workers

Three persistent services start alongside the HTTP server:

| Worker | File | Purpose |
|---|---|---|
| Sync Worker | `sync-worker.service.ts` | Processes data synchronization tasks on interval |
| Cron Daemon | `cron-daemon.service.ts` | Scheduled job execution via `node-cron` |
| Background Worker | `background-worker.service.ts` | Async task queue for delegated AI operations |

---

## 8. Environment Variables

| Variable | Purpose |
|---|---|
| `PORT` | Server port (default: `11400`) |
| `DATABASE_URL` | PostgreSQL connection string |
| `JWT_SECRET` | JWT signing key (**required**, server refuses to boot without it) |
| `ALLOWED_ORIGINS` | Comma-separated CORS allowlist |
| `OPENAI_API_KEY` | OpenAI LLM provider key |
| `GEMINI_API_KEY` | Google Gemini provider key |
| `ANTHROPIC_API_KEY` | Anthropic provider key |

---

## 9. Dependencies

| Package | Version | Purpose |
|---|---|---|
| `express` | ^5.2.1 | HTTP server framework |
| `@prisma/client` | ^6.4.1 | Database ORM |
| `socket.io` | ^4.8.3 | WebSocket real-time events |
| `openai` | ^6.32.0 | OpenAI SDK (chat, tool calling) |
| `@anthropic-ai/sdk` | ^0.80.0 | Anthropic Claude SDK |
| `@google/generative-ai` | ^0.24.1 | Google Gemini SDK |
| `jsonwebtoken` | ^9.0.3 | JWT signing and verification |
| `bcryptjs` | ^3.0.3 | Password hashing |
| `zod` | ^4.3.6 | Input/output validation |
| `helmet` | ^8.1.0 | HTTP security headers |
| `cors` | ^2.8.6 | Cross-origin resource sharing |
| `sharp` | ^0.34.5 | Image processing (WebP transcoding) |
| `node-cron` | ^4.2.1 | Scheduled job execution |
| `nodemailer` | ^8.0.3 | Email dispatch (notifications) |
| `handlebars` | ^4.7.8 | Template rendering (notifications) |
| `axios` | ^1.13.6 | HTTP client for outbound requests |
| `dotenv` | ^17.3.1 | Environment variable loading |

---

## 10. Seeded Data

| Entity | Details |
|---|---|
| **Admin User** | `blair@oso.group` (Admin role) |
| **Test Admin** | `admin@company.com` (Admin role) |
| **Test Customer** | `customer@company.com` (Customer role) |
| **Roles** | `Admin` (with `read:admin`, `write:admin`, `read:logs`, `write:roles`), `Customer` |
| **Connected Apps** | Admin App, Simple App (with domain whitelists) |
