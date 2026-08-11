# Enterprise Platform Architecture

A production-grade, AI-powered enterprise platform built as a **Hub-and-Spoke TypeScript monorepo**. The platform orchestrates business data into dynamic, no-code visual frontend applications — bridging marketing agility with enterprise IT security.

---

## 1. System Overview

```mermaid
graph TB
    subgraph PlatformUI ["Platform UI"]
        ADMIN["Admin App<br/>:11401<br/>19 feature domains"]
    end

    subgraph Clients ["Frontend Spokes (Vite + React)"]
        SIMPLE["Simple App<br/>Customer Portal<br/>9 feature domains"]
    end

    subgraph Gateway ["API Gateway — The Hub (:11400)"]
        direction TB
        REST["REST API<br/>Express + 24 Controllers"]
        WS["WebSocket<br/>Socket.io"]
        AI_ENGINE["AI Engine<br/>Orchestrator + Workflows"]
        CMS["CMS Engine<br/>Page Builder + Sitemap"]
        STUDIO["API Studio<br/>Schemas + Mocks"]
        BG["Background<br/>Workers + Cron"]
    end

    BFF["BFF Service<br/>DTO Sanitization<br/>JSON Schema"]
    DB[(PostgreSQL<br/>Prisma ORM)]
    LLM["LLM Providers<br/>OpenAI / Open Source"]

    ADMIN -- "/api/* (Vite Proxy)" --> REST
    SIMPLE -- "/api/* (Vite Proxy)" --> REST
    ADMIN <-- "Socket.io Events" --> WS
    SIMPLE <-- "Socket.io Events" --> WS

    REST --> DB
    AI_ENGINE --> LLM
    AI_ENGINE --> DB
    CMS --> DB
    STUDIO --> DB
    BG --> DB
    BFF --> DB

    style Gateway fill:#1a1a2e,stroke:#e94560,color:#fff
    style Clients fill:#0f3460,stroke:#16213e,color:#fff
    style PlatformUI fill:#1a1a2e,stroke:#e94560,color:#fff
    style DB fill:#533483,stroke:#e94560,color:#fff
    style LLM fill:#0f3460,stroke:#e94560,color:#fff
    style BFF fill:#1a1a2e,stroke:#16213e,color:#fff
```

### Key Principles

| Principle | Rule |
|---|---|
| **Zero-Trust Frontends** | Spokes never touch the DB. Gateway strips sensitive fields before sending JSON. |
| **Proxy-Only HTTP** | All apps use relative `/api/...` URLs via Vite proxy → port 11400. Never hardcoded. |
| **Origin Verification** | Every request carries `x-app-source` header, validated against `ConnectedApp` DB registry. |
| **Single DB Owner** | Only the API Gateway process connects to PostgreSQL via Prisma. |
| **JWT Everywhere** | HTTP routes use Bearer tokens. WebSocket handshakes are JWT-authenticated. |

---

## 2. Tech Stack

| Layer | Technology |
|---|---|
| Language | TypeScript (universal) |
| Database | PostgreSQL via Prisma ORM |
| Backend | Node.js + Express |
| Real-Time | Socket.io |
| Frontend | Vite + React (CSR) |
| UI Library | Shadcn/UI (`packages/ui`, 30+ components) |
| Styling | Tailwind CSS v4 |
| State / Data | TanStack Query + React Hook Form + Zod |
| AI | OpenAI-compatible LLM providers (multi-provider) |
| Monorepo | Turborepo + npm workspaces |

---

## 3. Gateway Internals

The API Gateway is the brain of the platform. It contains 24 controllers, 17 services, and 12 AI tools organized into responsibility domains.

```mermaid
graph LR
    subgraph Controllers ["Controllers (Request Handling)"]
        direction TB
        C_AUTH["Auth & Identity<br/>auth · auth-settings · rbac · sso"]
        C_AI["AI & Intelligence<br/>ai · ai-skill · ai-feedback<br/>tools · chat-routing · knowledge"]
        C_DATA["Data & Models<br/>admin · spoke · spoke-template<br/>data-model · schema · mock"]
        C_OPS["Operations<br/>telemetry · notification · support<br/>health · system · apps · connections"]
        C_STUDIO["Studio<br/>studio · studio-storage"]
    end

    subgraph Services ["Services (Business Logic)"]
        direction TB
        S_AI["AI Layer<br/>ai-orchestrator.engine<br/>chatbot.service<br/>workflow-orchestrator<br/>llm-factory · llm-execution<br/>knowledge · ai-state<br/>react-evaluation.engine"]
        S_DATA["Data Layer<br/>schema.compiler<br/>assertion.engine<br/>spoke-gc · sync-engine<br/>sync-worker"]
        S_OPS["Ops Layer<br/>telemetry · notification<br/>background-worker<br/>cron-daemon"]
    end

    subgraph Tools ["AI Tool Registry (12 Tools)"]
        direction TB
        T_CMS["Content<br/>cms-builder · page-builder<br/>page-context-reader"]
        T_DATA["Data<br/>spoke-object · manage-record<br/>list-records"]
        T_FLOW["Orchestration<br/>execute-workflow<br/>delegate-background-task<br/>transfer-conversation<br/>list-available-agents"]
        T_UI["UI Control<br/>dom-interact<br/>update-ui-state"]
    end

    Controllers --> Services
    Services --> Tools

    style Controllers fill:#16213e,stroke:#e94560,color:#fff
    style Services fill:#1a1a2e,stroke:#e94560,color:#fff
    style Tools fill:#533483,stroke:#e94560,color:#fff
```

### 3.1 Controller Domains (24)

#### Auth & Identity
| Controller | Responsibility |
|---|---|
| `auth` | Login, signup, forgot-password, session management |
| `auth-settings` | Auth provider configuration |
| `rbac` | Role & permission CRUD |

#### AI & Intelligence
| Controller | Responsibility |
|---|---|
| `ai` | Agent management, workflow execution, AI settings |
| `ai-skill` | Skill CRUD and assignment |
| `ai-feedback` | AI response feedback collection |
| `tools` | AI tool registry management |
| `chat-routing` | Conversational AI routing and streaming |
| `knowledge` | Knowledge base / RAG integration |

#### Data & Models
| Controller | Responsibility |
|---|---|
| `admin` | User management, dynamic model CRUD, data explorer |
| `spoke` | Dynamic data object management (Spoke DTOs) |
| `spoke-template` | Spoke object templates |
| `data-model` | Visual data model designer backend |
| `schema` | OpenAPI specification registry |
| `mock` | Mock server and failure simulation |

#### Operations & Platform
| Controller | Responsibility |
|---|---|
| `apps` | Connected app registry |
| `connections` | External integration connections |
| `telemetry` | System log ingestion and retrieval |
| `notification` | Notification system |
| `support` | Support ticket management |
| `health` | Service health checks |
| `system` | System diagnostics |
| `studio` | API Studio workspace management |
| `studio-storage` | Studio asset storage |

### 3.2 Service Layer (17)

#### AI & Intelligence Services
| Service | File | Responsibility |
|---|---|---|
| AI Orchestrator | `ai-orchestrator.engine.ts` | Deterministic agent execution engine |
| Chatbot | `chatbot.service.ts` | Multi-turn conversation with streaming & tool calling |
| Workflow Orchestrator | `workflow-orchestrator.service.ts` | Step chaining: conditionals, LLM calls, API triggers |
| LLM Factory | `llm-factory.service.ts` | Multi-provider instantiation (OpenAI, open-source) |
| LLM Execution | `llm-execution.service.ts` | Prompt execution and response handling |
| Knowledge | `knowledge.service.ts` | RAG-style document retrieval |
| React Evaluator | `react-evaluation.engine.ts` | Server-side React component evaluation |
| AI State | `ai-state.service.ts` | Agent session state management |

#### Data & Schema Services
| Service | File | Responsibility |
|---|---|---|
| Schema Compiler | `schema.compiler.ts` | OpenAPI compilation and validation |
| Assertion Engine | `assertion.engine.ts` | API test script execution |
| Spoke GC | `spoke-gc.service.ts` | Garbage collection for orphaned Spoke objects |
| Sync Engine | `sync-engine.service.ts` | Cross-system data sync orchestration |
| Sync Worker | `sync-worker.service.ts` | Sync task workers |

#### Operations Services
| Service | File | Responsibility |
|---|---|---|
| Telemetry | `telemetry.service.ts` | Log processing and storage |
| Notification | `notification.service.ts` | Notification dispatch |
| Background Worker | `background-worker.service.ts` | Async task processing |
| Cron Daemon | `cron-daemon.service.ts` | Scheduled job execution |

### 3.3 AI Tool Registry (12 Built-in)

| Tool | File | Purpose |
|---|---|---|
| CMS Builder | `cms-builder.tool.ts` | AI-driven CMS page generation |
| Page Builder | `page-builder.tool.ts` | Advanced page builder manipulation |
| Page Context Reader | `page-context-reader.tool.ts` | Read current page context & data |
| Spoke Object | `spoke-object.tool.ts` | Dynamic data object CRUD |
| Manage Record | `manage-record.tool.ts` | Generic record management |
| List Records | `list-records.tool.ts` | Query and list data records |
| Execute Workflow | `execute-workflow.tool.ts` | Trigger workflow execution |
| Delegate Background Task | `delegate-background-task.tool.ts` | Async task delegation |
| Transfer Conversation | `transfer-conversation.tool.ts` | Agent-to-agent handoff |
| List Available Agents | `list-available-agents.tool.ts` | Enumerate registered agents |
| DOM Interact | `dom-interact.tool.ts` | Frontend DOM manipulation |
| Update UI State | `update-ui-state.tool.ts` | UI state updates via WebSocket |

---

## 4. Frontend Layer

```mermaid
graph TB
    subgraph UI ["packages/ui (Shadcn + Tailwind v4)"]
        PRIMITIVES["30+ Primitives<br/>Button · Input · Dialog · Select<br/>DataTable · DataTableToolbar<br/>DataTablePagination · QueryProvider"]
    end

    subgraph ADMIN_APP ["Admin App (:11401) — 19 Domains"]
        direction LR
        A1["Auth · Dashboard<br/>Users · IAM · RBAC"]
        A2["Intelligence · Studio<br/>Data · Data-Modeler"]
        A3["Logs · Settings<br/>Notifications · Support"]
        A4["Tenants · Wiki<br/>Dev-API · System<br/>Profile · Sandbox"]
    end

    subgraph SIMPLE_APP ["Simple App — 9 Domains"]
        direction LR
        S1["Auth · Dashboards<br/>Site-Structure · Chat"]
        S2["Messaging · Data-Hub<br/>Bindings · Theming<br/>AI-Orchestration"]
    end

    subgraph APP_CORE ["App Internals (per spoke)"]
        P["providers/<br/>Theme · Query · Router · Auth"]
        L["layouts/<br/>AppShell · AuthShell · PortalShell"]
        R["router/<br/>URL → Feature Page mapping"]
        C["components/<br/>AppSidebar · AppHeader<br/>MetricCard · EmptyState"]
        H["hooks/<br/>useRealtime · custom hooks"]
    end

    UI --> ADMIN_APP
    UI --> SIMPLE_APP
    APP_CORE --> ADMIN_APP
    APP_CORE --> SIMPLE_APP

    style UI fill:#533483,stroke:#e94560,color:#fff
    style ADMIN_APP fill:#1a1a2e,stroke:#e94560,color:#fff
    style SIMPLE_APP fill:#1a1a2e,stroke:#16213e,color:#fff
    style APP_CORE fill:#0f3460,stroke:#16213e,color:#fff
```

### 4.1 Admin App Feature Domains

| Domain | Purpose |
|---|---|
| `auth` | Admin authentication flows |
| `dashboard` | System-wide metrics and overview |
| `users` | User management (list, roles, CRUD) |
| `iam` | Identity & access management |
| `rbac` | Permission / role configuration |
| `logs` | Centralized telemetry log browser |
| `settings` | Platform config (AI providers, auth) |
| `intelligence` | AI agents, chatbot studio, tools, skills, workflows, knowledge |
| `studio` | API specification registry & mock engines |
| `data` | Dynamic data explorer |
| `data-modeler` | Visual data model designer |
| `developer-api` | Developer-facing API documentation |
| `notifications` | Notification management |
| `support` | Support ticket system |
| `tenants` | Multi-tenant management |
| `wiki` | Knowledge base / documentation |
| `system` | Health and diagnostics |
| `profile` | Admin user profile |
| `sandbox` | Component reference (30+ Shadcn examples) |

### 4.2 Simple App Feature Domains

| Domain | Purpose |
|---|---|
| `auth` | Customer login / signup |
| `dashboards` | Customer dashboards |
| `site-structure` | No-code page builder / Advanced Builder IDE |
| `chat` | AI-powered conversational interface |
| `messaging` | Messaging system |
| `data-hub` | Data landscape studio |
| `bindings` | Data bindings & integrations |
| `theming` | Theming & branding controls |
| `ai-orchestration` | AI workflow triggers & execution |

---

## 5. Communication Flows

### 5.1 HTTP Request Lifecycle

Every frontend request flows through the Vite proxy to the Gateway, which validates identity, checks permissions, then touches the database.

```mermaid
sequenceDiagram
    participant Browser as Spoke App
    participant Vite as Vite Dev Proxy
    participant GW as API Gateway (:11400)
    participant MW as JWT + RBAC Middleware
    participant Ctrl as Controller
    participant Prisma as Prisma ORM
    participant DB as PostgreSQL

    Browser->>Vite: fetch("/api/admin/users")<br/>+ x-app-source header
    Vite->>GW: Proxy → /admin/users
    GW->>MW: Validate JWT + Origin<br/>Check ConnectedApp registry
    MW-->>GW: ✅ Authorized
    GW->>Ctrl: Route to admin.controller
    Ctrl->>Prisma: prisma.user.findMany()
    Prisma->>DB: SELECT * FROM users
    DB-->>Prisma: Rows
    Prisma-->>Ctrl: User[]
    Ctrl-->>GW: Strip sensitive fields
    GW-->>Vite: JSON Response
    Vite-->>Browser: Render data
```

### 5.2 Real-Time Event Flow

After a data mutation, the Gateway broadcasts a WebSocket event. Connected frontends receive it via `useRealtime()` and auto-refresh their UI through TanStack Query cache invalidation.

```mermaid
sequenceDiagram
    participant Admin as Admin App
    participant GW as API Gateway
    participant WS as Socket.io
    participant Client as Simple App
    participant TQ as TanStack Query

    Admin->>GW: PATCH /api/admin/users/:id/role
    GW->>GW: Update DB via Prisma
    GW->>WS: io.to("admin").emit("USER_UPDATED", payload)
    WS-->>Admin: Event: USER_UPDATED
    WS-->>Client: Event: USER_UPDATED
    Admin->>TQ: useRealtime() → invalidateQueries(["users"])
    Client->>TQ: useRealtime() → invalidateQueries(["users"])
    TQ-->>Admin: Re-fetch & re-render
    TQ-->>Client: Re-fetch & re-render
```

**Event Constants** (from `services/api-gateway/src/ws/index.ts`):

| Event | Trigger |
|---|---|
| `USER_CREATED` | After signup |
| `USER_UPDATED` | After profile update or role change |
| `LOG_CREATED` | After telemetry log ingestion |
| `DATA_CHANGED` | After generic model mutations |

**WebSocket Rooms:**

| Room | Audience |
|---|---|
| `broadcast` | All connected clients |
| `admin` | Users with `read:admin` permission |
| `user:{id}` | Individual user's personal channel |

### 5.3 AI Chat with Tool Calling

When a user sends a message, the chatbot service streams the LLM response. If the LLM decides to call a tool, execution loops back through the tool registry before sending the final response.

```mermaid
sequenceDiagram
    participant User as Browser (Chat UI)
    participant GW as Chat Routing Controller
    participant CB as Chatbot Service
    participant LLM as LLM Provider
    participant TR as Tool Registry
    participant Tool as AI Tool (e.g. spoke-object)
    participant DB as Prisma / PostgreSQL

    User->>GW: POST /api/ai/chat { message, agentId }
    GW->>CB: startConversation(agent, message)
    CB->>LLM: Stream prompt + system instructions + tools schema
    LLM-->>CB: ⚡ Streamed text chunks
    CB-->>User: WebSocket: partial response tokens

    Note over LLM,CB: LLM decides to call a tool
    LLM-->>CB: tool_call: { name: "spoke-object", args: {...} }
    CB->>TR: Resolve tool by name
    TR->>Tool: Execute handler(args)
    Tool->>DB: CRUD operation
    DB-->>Tool: Result
    Tool-->>TR: Tool result
    TR-->>CB: Return tool output to LLM
    CB->>LLM: Continue with tool result
    LLM-->>CB: ⚡ Final streamed response
    CB-->>User: WebSocket: complete response
```

### 5.4 Workflow Execution

Workflows are deterministic step-by-step automations. Each step can be a conditional, an LLM evaluation, an API call, or a data transformation — chained together with a rolling context map.

```mermaid
sequenceDiagram
    participant Trigger as UI / AI Agent / Cron
    participant WO as Workflow Orchestrator
    participant Step as Workflow Step
    participant LLM as LLM Provider
    participant API as Internal API / Tool
    participant DB as Prisma / PostgreSQL

    Trigger->>WO: Execute workflow (workflowId, input)
    WO->>DB: Load workflow + steps (ordered)

    loop For each step
        WO->>Step: Evaluate step type
        alt LLM Step
            Step->>LLM: Prompt with rolling context
            LLM-->>Step: AI response
        else API Step
            Step->>API: Execute tool / HTTP call
            API-->>Step: Response
        else Conditional Step
            Step->>Step: Evaluate condition against context
        end
        Step-->>WO: Merge result into rolling context
    end

    WO-->>Trigger: Final workflow output
```

---

## 6. Data Layer

### 6.1 Core Business Domains

```mermaid
erDiagram
    User ||--o{ ChatSession : "has"
    User ||--o{ Notification : "receives"
    User ||--o{ SupportTicket : "submits"

    AiAgent ||--o{ AiSkill : "has"
    AiAgent ||--o{ AiTool : "uses"
    AiAgent ||--o{ ChatSession : "serves"
    AiAgent ||--o{ KnowledgeBase : "references"

    AiWorkflow ||--o{ AiWorkflowStep : "contains"
    AiTool ||--o{ AiWorkflow : "can trigger"

    ChatSession ||--o{ ChatMessage : "has"

    KnowledgeBase ||--o{ KnowledgeEntry : "contains"

    CmsPage ||--o{ PageRevision : "versioned by"
    CmsPage ||--o{ SitemapNode : "routed by"

    Spoke ||--o{ SpokeField : "defines"
    SpokeTemplate ||--o{ Spoke : "scaffolds"

    ApiSchema ||--o{ MockRoute : "generates"
    DataModel ||--o{ ApiSchema : "designs"

    ConnectedApp ||--o{ SystemLog : "produces"
```

### 6.2 BFF Service (`services/bff-service`)

A dedicated Backend-for-Frontend providing:
- **DTO Factory** — AI-proof sanitization pipeline for Spoke dynamic data objects
- **JSON Schema Draft-07** — Introspection endpoints for automatic UI form generation
- **Repository Pattern** — Relational synchronization for Spoke field relationships

---

## 7. Extending the Platform

### Adding a new API endpoint
1. Use relative `/api/...` paths in `fetch()` or TanStack Query hooks.
2. The Vite proxy (`vite.config.ts`) rewrites `/api/...` → `http://localhost:11400/...`.

### Adding a real-time feature
1. Import `getIO` and `WS_EVENTS` in the Gateway controller.
2. Emit after DB write: `getIO().to('admin').emit(WS_EVENTS.USER_UPDATED, payload)`.
3. Subscribe in frontend: `useRealtime({ USER_UPDATED: () => queryClient.invalidateQueries({ queryKey: ['...'] }) })`.

### Adding a new AI tool
1. Create a tool definition in `services/api-gateway/src/services/ai-tools/`.
2. Register in `tool-registry.ts` with its JSON schema and handler.
3. Assign to agents via Admin Intelligence UI or AI Skills.

### Adding a new workflow
1. Define steps in Admin Intelligence → Workflows UI.
2. Steps chain LLM calls, conditionals, API triggers, and data transforms.
3. Optionally expose as an AI tool via the `execute-workflow` type.

### Adding new forms
Use `React Hook Form` + `Zod`. Reference: `src/features/settings/pages/settings-page.tsx`.

### Adding new data tables
Use `TanStack Table` + `DataTablePagination` + `DataTableToolbar` from `@appsimple/ui`. Reference: `src/features/users/pages/users-list-page.tsx`.

### 7.x Running API Studio Tests in CI
The API Studio pipeline includes a Headless Runner executable that can be integrated natively into CI/CD workflows (GitHub Actions, GitLab CI, etc.). This ensures that all AST Javascript sandboxes execute deterministically and tests pass before code can be merged.

**Command Syntax**:
```bash
npx tsx src/scripts/studio-runner.ts --collectionId=<uuid>
```

**Exit Codes**:
- `0`: All assertions and pipeline steps passed successfully.
- `1`: One or more assertions failed or an execution error occurred. Pipe this directly into pipeline merge blockers to enforce release reliability.
