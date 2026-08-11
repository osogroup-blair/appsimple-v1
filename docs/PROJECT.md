---
document_type: project-intent
status: active
last_updated: 2026-03-26
loaded_by_default: true
tags:
  - project
  - monorepo
  - api-gateway
  - constraints
dependencies:
  - docs/SOLUTION_BRIEF.md
---

# App Simple

This document is the **Global Contract** for the entire App Simple ecosystem. It defines the product vision, universal constraints, shared architecture, and high-level structure that all services and applications within this monorepo must obey.

> [!IMPORTANT]
> Changes to this document affect every Spoke and Service. Treat edits as architectural decisions requiring team review.

---

## 1. Project Snapshot

```mermaid
graph LR
    subgraph Identity ["App Simple"]
        direction TB
        TYPE["API Gateway &<br/>Micro-Frontend Suite"]
        OUTCOME["Orchestrate business data<br/>into no-code visual apps"]
        MATURITY["Phase 10 — Enterprise<br/>No-Code Page Builder"]
        DELIVERY["Turborepo Monorepo<br/>8 Workspace Packages"]
    end

    style Identity fill:#1a1a2e,stroke:#e94560,color:#fff
```

| Property | Value |
|---|---|
| **Project Name** | App Simple |
| **Workspace Name** | `appsimple-monorepo` |
| **Project Type** | API Gateway & Micro-Frontend Suite |
| **Primary Outcome** | Orchestrate business data securely into dynamic, no-code visual frontend applications |
| **Current Maturity** | Phase 10 — Enterprise No-Code Page Builder (AI Orchestration Complete) |
| **Delivery Mode** | Turborepo Monorepo with npm Workspaces |
| **Total Packages** | 8 (2 services, 4 apps, 2 shared packages) |

---

## 2. Product Vision

Build an enterprise-grade platform where backend logic is universally accessible via a single API Gateway, allowing specialized frontend applications — customer portals, admin dashboards, no-code page builders — to be constructed and deployed instantly.

The goal is empowering non-technical teams with robust drag-and-drop autonomy and AI-powered content generation while satisfying strict IT governance, security gating, and data integrity constraints.

---

## 3. Monorepo Structure

```mermaid
graph TB
    subgraph MONO ["App Simple Monorepo"]
        direction TB

        subgraph SERVICES ["services/"]
            GW["api-gateway<br/>:11400<br/>76 models · 120+ endpoints"]
            BFF["bff-service<br/>:11406<br/>DTO sanitization · JSON Schema"]
        end

        subgraph APPS ["apps/"]
            SIMPLE["spoke-template<br/>:11404<br/>9 features · ~30 routes"]
        end

        subgraph PLATFORM ["platform/"]
            ADMIN["admin-app<br/>:11401<br/>19 features · 40+ routes"]
        end

        subgraph PKGS ["packages/"]
            UI["ui<br/>Shadcn · 30+ components"]
            TYPES["shared-types<br/>Cross-package types"]
        end

        subgraph INFRA ["Infrastructure"]
            DOCKER["Docker Compose<br/>pgvector/pg15 · :5434"]
            TURBO["Turborepo 2.8<br/>npm workspaces"]
        end
    end

    APPS -- "/api/* proxy" --> GW
    PLATFORM -- "/api/* proxy" --> GW
    SIMPLE -- "/bff/* proxy" --> BFF
    BFF --> GW
    PKGS --> APPS

    style MONO fill:#0f3460,stroke:#16213e,color:#fff
    style SERVICES fill:#1a1a2e,stroke:#e94560,color:#fff
    style APPS fill:#533483,stroke:#e94560,color:#fff
    style PLATFORM fill:#1a1a2e,stroke:#e94560,color:#fff
    style PKGS fill:#1a1a2e,stroke:#16213e,color:#fff
    style INFRA fill:#16213e,stroke:#16213e,color:#fff
```

### Port Map

| Service | Port | Role |
|---|---|---|
| API Gateway | `:11400` | Hub — database, auth, AI, CMS, real-time |
| Admin App | `:11401` | Platform UI — platform governance |
| Spoke Template | `:11404` | Customer Spoke — CMS portal & platform reference |
| BFF Service | `:11406` | Backend-for-Frontend — DTO sanitization |
| PostgreSQL | `:5434` | Primary database (pgvector/pg15) |
| Template DB | `:5435` | Template app database (pg15-alpine) |

### Directory Tree

```
app-simple/
├── apps/
│   ├── spoke-template/         # Customer portal & no-code builder (platform reference)
│   └── api-gateway/        # (Legacy location — actual code in services/)
├── services/
│   ├── api-gateway/        # The Hub (Express 5, Prisma, Socket.io)
│   └── bff-service/        # BFF layer (Express 4, Axios)
├── platform/
│   └── admin-app/          # Internal administration dashboard
├── packages/
│   ├── ui/                 # Shared Shadcn component library
│   └── shared-types/       # Cross-package TypeScript types
├── docs/
│   └── PROJECT.md          # ← This file (Global Contract)
├── ARCHITECTURE.md         # Full architectural documentation
├── docker-compose.yml      # PostgreSQL + pgvector infrastructure
├── turbo.json              # Turborepo pipeline config
└── package.json            # npm workspace root
```

---

## 4. Persona Ecosystem

```mermaid
graph TB
    subgraph Personas ["Who Uses App Simple?"]
        direction TB
        CUSTOMER["🧑 Customer<br/>Dashboards · Messaging<br/>AI Workflows"]
        ADMIN["🔒 System Admin<br/>Telemetry · RBAC<br/>AI Providers · Data Models"]
        MARKETER["🎨 Marketer<br/>No-Code Page Builder<br/>AI-Assisted Landing Pages"]
        DESIGNER["✏️ Designer<br/>Design Systems · Theming<br/>Brand Governance"]
        AGENT["🤖 AI Agent<br/>Tool Calling · Workflows<br/>Page Generation · Chat"]
        DEV["💻 Developer<br/>API Studio · Mocks<br/>Code Snippets"]
    end

    CUSTOMER -- "Spoke Template" --> APP_SIMPLE["Spoke Template"]
    ADMIN -- "Admin App" --> APP_ADMIN["Admin App"]
    MARKETER -- "Spoke Template" --> APP_SIMPLE
    DESIGNER -- "Admin App" --> APP_ADMIN
    AGENT -- "Gateway" --> GW["API Gateway"]
    DEV -- "Admin App" --> APP_ADMIN

    style Personas fill:#0f3460,stroke:#e94560,color:#fff
    style APP_SIMPLE fill:#1a1a2e,stroke:#16213e,color:#fff
    style APP_ADMIN fill:#1a1a2e,stroke:#16213e,color:#fff
    style GW fill:#533483,stroke:#e94560,color:#fff
```

| Persona | Primary App | Key Capabilities |
|---|---|---|
| **Customer** | Spoke Template | Dashboards, messaging, AI-powered conversational workflows |
| **System Administrator** | Admin App | Telemetry, RBAC, AI provider config, data model governance |
| **Marketer** | Spoke Template | No-code page builder, AI-assisted landing page generation |
| **Designer** | Admin App | Design systems, theming controls, brand adherence |
| **AI Agent** | Gateway | Tool calling, workflow execution, page generation, chat |
| **Developer** | Admin App | API Studio, schema design, mock servers, code snippets |

---

## 5. Architecture & Solution Shape

### Hub and Spoke

```mermaid
graph TB
    subgraph HUB ["The Hub — API Gateway (:11400)"]
        direction TB
        AUTH["Auth & RBAC<br/>JWT · SSO · Permissions"]
        DATA["Database<br/>PostgreSQL via Prisma<br/>76 Models"]
        AI["AI Engine<br/>Agents · Workflows · Tools<br/>OpenAI · Anthropic · Gemini"]
        CMS["CMS Engine<br/>Page Builder · Sitemap"]
        STUDIO["API Studio<br/>Schemas · Mocks · Tests"]
        WORKERS["Background<br/>Workers · Cron · Sync"]
        REALTIME["Real-Time<br/>Socket.io Events"]
    end

    subgraph BFF_LAYER ["BFF Service (:11406)"]
        BFF["DTO Sanitization<br/>JSON Schema Draft-07<br/>Spoke Introspection"]
    end

    subgraph SPOKES ["The Spokes — Frontend Apps"]
        direction LR
        ADMIN_APP["Admin App<br/>:11401<br/>19 feature domains"]
        SIMPLE_APP["Spoke Template<br/>:11404<br/>9 feature domains"]
    end

    subgraph SHARED ["Shared Packages"]
        direction LR
        UI["packages/ui<br/>Shadcn · 30+ components"]
        TYPES["packages/shared-types<br/>Cross-package types"]
    end

    SPOKES -- "/api/* via Vite Proxy" --> HUB
    SIMPLE_APP -- "/bff/* via Vite Proxy" --> BFF_LAYER
    SPOKES <-- "Socket.io Events" --> REALTIME
    BFF_LAYER --> DATA
    HUB --> DATA

    SHARED --> SPOKES

    style HUB fill:#1a1a2e,stroke:#e94560,color:#fff
    style SPOKES fill:#0f3460,stroke:#16213e,color:#fff
    style BFF_LAYER fill:#1a1a2e,stroke:#16213e,color:#fff
    style SHARED fill:#533483,stroke:#16213e,color:#fff
```

### The Hub: `services/api-gateway`
- Single source of truth for the database connection (76 Prisma models)
- Handles all authentication and authorization (JWT + RBAC)
- Exposes data via 120+ typed REST endpoints to the Spokes
- Runs Socket.io on shared HTTP server for real-time event broadcasting
- Orchestrates all AI agent execution across OpenAI, Anthropic, and Google Gemini
- Manages the CMS page engine (JSON AST, sitemap routing, page rendering)
- Hosts the API Studio (schema registry, mock servers, assertion engine)
- Runs 3 background workers: sync worker, cron daemon, background task queue

### The BFF: `services/bff-service`
- DTO transformation and AI-proof sanitization for Spoke dynamic data objects
- JSON Schema Draft-07 introspection endpoints for automatic UI form generation
- Lightweight Express 4 service connecting back to the Gateway for data access

### The Spokes: `apps/*`
- "Dumb" clients — no direct database access
- Use relative `/api/...` URLs via Vite proxy exclusively
- Responsible only for UX, UI state, and persona-specific workflows
- Connect to Gateway WebSocket via `/socket.io` Vite proxy using `useRealtime()`

### Sub-Project Documentation

| Project | Doc Location |
|---|---|
| API Gateway | [PROJECT.md](file:///c:/Users/blair/OneDrive/Documents/app-simple/services/api-gateway/docs/PROJECT.md) |
| Admin App | [PROJECT.md](file:///c:/Users/blair/OneDrive/Documents/app-simple/platform/admin-app/docs/PROJECT.md) |
| Spoke Template | [PROJECT.md](file:///c:/Users/blair/OneDrive/Documents/app-simple/apps/spoke-template/docs/PROJECT.md) |

---

## 6. Global Constraints

### Security Perimeter

```mermaid
graph LR
    subgraph TRUST_BOUNDARY ["Zero-Trust Boundary"]
        direction TB
        GW["API Gateway<br/>✅ DB Access<br/>✅ Secrets<br/>✅ JWT Signing<br/>✅ LLM Keys"]
    end

    subgraph UNTRUSTED ["Untrusted Zone (Spokes)"]
        direction TB
        APP1["Admin App<br/>❌ No DB<br/>❌ No Secrets"]
        APP2["Spoke Template<br/>❌ No DB<br/>❌ No Secrets"]
    end

    APP1 -- "x-app-source header<br/>Validated against<br/>ConnectedApp registry" --> GW
    APP2 -- "x-app-source header" --> GW

    GW -- "Stripped JSON<br/>No passwords<br/>No internal IDs" --> UNTRUSTED

    style TRUST_BOUNDARY fill:#1a1a2e,stroke:#e94560,color:#fff
    style UNTRUSTED fill:#0f3460,stroke:#16213e,color:#fff
```

### Technical Constraints

| Constraint | Rule |
|---|---|
| **Language** | TypeScript universally across Gateway and all Apps |
| **Database** | PostgreSQL (pgvector) via Prisma ORM — exclusively inside the API Gateway |
| **Validation** | All inputs and outputs validated with Zod |
| **Frontend** | Vite + React 19 (CSR). Next.js App Router is prohibited for standard spokes |
| **UI Library** | `packages/ui` built on Shadcn. Reference `platform/admin-app/src/features/sandbox` for patterns |
| **Package Manager** | npm workspaces via Turborepo 2.8 |
| **Custom CSS** | Prohibited unless explicitly required |

### Security Constraints

| Constraint | Rule |
|---|---|
| **Zero-Trust Frontends** | Never send raw DB objects to a frontend. Strip sensitive fields before JSON response |
| **Origin Verification** | Every request carries `x-app-source` header, validated against `ConnectedApp` DB registry |
| **Secret Management** | Only the API Gateway loads `.env` secrets (DB credentials, LLM keys, third-party services) |

### Delivery Constraints

| Constraint | Rule |
|---|---|
| **Gateway** | Deployable as a long-running Node container on port `11400` |
| **BFF Service** | Deployable as a lightweight Node container on port `11406` |
| **Frontend Apps** | Deployable as static assets to CDNs |
| **Dev Proxy** | Frontend apps connect to Gateway exclusively through the Vite proxy |

---

## 7. Core Business Domains

```mermaid
graph TB
    subgraph IDENTITY ["Identity & Access (12 models)"]
        USER["User"]
        CONNECTED_APP["Application"]
        RBAC_D["Roles & Permissions"]
        TENANT["Tenant"]
    end

    subgraph INTELLIGENCE ["AI & Intelligence (18 models)"]
        AGENT["AiAgent"]
        SKILL["AiSkill"]
        TOOL["AiTool"]
        WORKFLOW["AiWorkflow"]
        KB["KnowledgeBase"]
        CHAT_SESSION["ChatSession"]
    end

    subgraph CONTENT ["Content & CMS (6 models)"]
        PAGE["Page"]
        REVISION["PageRevision"]
        SITEMAP["SitemapNode"]
    end

    subgraph DATA_OBJ ["Dynamic Data (4 models)"]
        SPOKE["SpokeObjectStore"]
        SPOKE_TPL["SpokeTemplate"]
        DATA_MODEL["ModelMetadata"]
    end

    subgraph DX ["Developer Experience (11 models)"]
        SCHEMA["ApiSchema"]
        MOCK["MockRoute"]
        STUDIO_COL["StudioCollection"]
    end

    subgraph OPS ["Operations (7 models)"]
        LOG["SystemLog"]
        NOTIF["NotificationTemplate"]
        TICKET["Ticket"]
    end

    subgraph BIZ ["Business & Commerce (8 models)"]
        COMPANY["Company"]
        DEAL["Deal"]
        PRODUCT["Product"]
    end

    subgraph INTEG ["Integrations (4 models)"]
        CONNECTOR["IntegrationConnector"]
        SYNC_RULE["DataSyncRule"]
    end

    USER --> CHAT_SESSION
    AGENT --> CHAT_SESSION
    AGENT --> SKILL
    AGENT --> TOOL
    TOOL --> WORKFLOW
    PAGE --> REVISION
    PAGE --> SITEMAP
    SPOKE_TPL --> SPOKE
    SCHEMA --> MOCK
    CONNECTED_APP --> LOG
    USER --> TICKET

    style IDENTITY fill:#0f3460,stroke:#e94560,color:#fff
    style INTELLIGENCE fill:#533483,stroke:#e94560,color:#fff
    style CONTENT fill:#1a1a2e,stroke:#e94560,color:#fff
    style DATA_OBJ fill:#1a1a2e,stroke:#16213e,color:#fff
    style DX fill:#0f3460,stroke:#16213e,color:#fff
    style OPS fill:#16213e,stroke:#16213e,color:#fff
    style BIZ fill:#533483,stroke:#16213e,color:#fff
    style INTEG fill:#1a1a2e,stroke:#e94560,color:#fff
```

### Domain Inventory (76 Prisma Models)

| Domain Group | Model Count | Key Objects |
|---|---|---|
| **Identity & Access** | 12 | User, Role, Permission, Tenant, Application, IdentityProvider, SecurityPolicy |
| **AI & Intelligence** | 18 | AiAgent, AiTool, AiSkill, AiWorkflow, AiChatSession, AiProviderConfig, AiFeedback |
| **Content & CMS** | 6 | Page, PageRevision, SitemapNode, Experiment, ExperimentVariant |
| **Dynamic Data** | 4 | SpokeObjectStore, SpokeTemplate, ModelMetadata, DataSourceConnection |
| **Developer Experience** | 11 | ApiSchema, MockRoute, StudioCollection, StudioRequest, TestScript |
| **Operations** | 7 | SystemLog, LoggingRule, SystemSetting, NotificationTemplate, Ticket, AuditLog |
| **Business & Commerce** | 8 | Company, Contact, Deal, Activity, Product, Order, PageAgentRoute |
| **Integrations** | 4 | IntegrationConnector, EnvironmentMapping, DataSyncRule, SyncEventLog |
| **Knowledge** | 2 | KnowledgeDocument, KnowledgeEmbedding |
| **Theming** | 1 | ThemeConfig |

---

## 8. Platform Capability Map

```mermaid
graph TB
    subgraph CAPABILITIES ["App Simple — What It Does"]
        direction TB

        subgraph AUTH_CAP ["🔐 Auth & Access"]
            AC1["JWT Login / Signup"]
            AC2["Role-Based Access Control"]
            AC3["SSO Integration"]
            AC4["Zero-Trust Origin Verification"]
            AC5["Multi-Tenant Isolation"]
        end

        subgraph AI_CAP ["🤖 AI Orchestration"]
            AI1["Multi-Provider LLM (OpenAI, Anthropic, Gemini)"]
            AI2["Agent Personas & Skills"]
            AI3["12 Built-in AI Tools"]
            AI4["Deterministic Workflow Engine"]
            AI5["Streaming Chat with Tool Calling"]
            AI6["RAG Knowledge Bases"]
        end

        subgraph CMS_CAP ["📄 No-Code CMS"]
            CMS1["Drag-and-Drop Page Builder"]
            CMS2["Advanced Builder IDE (Monaco)"]
            CMS3["Sitemap-Driven Routing"]
            CMS4["AI-Assisted Page Generation"]
            CMS5["Page Revision History"]
            CMS6["A/B Experiments"]
        end

        subgraph STUDIO_CAP ["🔧 API Studio"]
            ST1["OpenAPI Schema Registry"]
            ST2["Mock Server & Failure Simulation"]
            ST3["Assertion Engine"]
            ST4["Code Snippet Generation"]
        end

        subgraph DATA_CAP ["📊 Dynamic Data"]
            D1["Spoke Dynamic Objects"]
            D2["JSON Schema Introspection (BFF)"]
            D3["Template-Based Scaffolding"]
            D4["DTO Sanitization Pipeline"]
        end

        subgraph OPS_CAP ["⚙️ Operations"]
            O1["Centralized Telemetry"]
            O2["Real-Time WebSocket Events"]
            O3["Background Workers & Cron"]
            O4["Notification Templates (Handlebars)"]
            O5["Support Ticket Pipeline"]
        end
    end

    style CAPABILITIES fill:#0f3460,stroke:#16213e,color:#fff
    style AUTH_CAP fill:#1a1a2e,stroke:#e94560,color:#fff
    style AI_CAP fill:#533483,stroke:#e94560,color:#fff
    style CMS_CAP fill:#1a1a2e,stroke:#e94560,color:#fff
    style STUDIO_CAP fill:#0f3460,stroke:#e94560,color:#fff
    style DATA_CAP fill:#1a1a2e,stroke:#16213e,color:#fff
    style OPS_CAP fill:#16213e,stroke:#16213e,color:#fff
```

---

## 9. Development Quickstart

```bash
# 1. Start infrastructure
docker compose up -d          # PostgreSQL + pgvector on :5434

# 2. Install dependencies
npm install                   # All workspaces

# 3. Database setup
cd services/api-gateway
npx prisma db push            # Push schema to database (migration history purged)
npx prisma db seed            # Seed default data (admin user, roles, apps)

# 4. Start all services
npm run dev                   # Turborepo starts all packages in parallel
```

| After Startup | URL |
|---|---|
| API Gateway | `http://localhost:11400` |
| Admin App | `http://localhost:11401` |
| Spoke Template | `http://localhost:11404` |
| BFF Service | `http://localhost:11406` |

### Default Credentials

| User | Email | Role |
|---|---|---|
| Admin | `blair@oso.group` | Admin |
| Test Admin | `admin@company.com` | Admin |
| Test Customer | `customer@company.com` | Customer |

---

## 10. Review Checklist

- [x] Project name and vision are defined
- [x] Monorepo structure and port map are explicit
- [x] All 8 workspace packages are documented
- [x] Security perimeter (Gateway vs Spoke) is defined
- [x] Tech stack is fixed and AI-friendly
- [x] All personas are documented with app assignments
- [x] All 76 business domain models are inventoried
- [x] AI orchestration capabilities are documented
- [x] CMS and page builder scope is defined
- [x] Development quickstart is provided
- [x] Sub-project docs are cross-referenced
