# Enterprise Hub-and-Spoke Platform

[![GitHub Repository](https://img.shields.io/badge/GitHub-Repository-blue?logo=github)](https://github.com/osogroup-blair/appsimple-v1)

A production-grade, AI-powered enterprise platform built as a **Hub-and-Spoke TypeScript monorepo**. This platform orchestrates business data, custom APIs, and AI workflows into dynamic frontend spoke applications — bridging marketing agility with enterprise-grade IT security.


---

## 💡 Why I Built This

Most organizations struggle with fragmented AI prototypes: building custom AI features usually requires reinventing authentication, multi-tenant data isolation, security boundaries, UI components, background workers, and API orchestration from scratch for every project.

This platform provides a **reusable enterprise foundation for turning business workflows into secure, AI-enabled applications** without rebuilding authentication, data access, orchestration, UI, and integration infrastructure each time. Developers can rapidly deploy dynamic frontend spoke applications powered by a single secure Hub.

---

## 🔄 End-to-End Execution Flow

To see the system sophistication in action, here is how a single end-to-end request flows through the architecture:

```mermaid
sequenceDiagram
    autonumber
    actor User as User / Spoke App
    participant Gateway as API Gateway (Hub)
    participant Agent as AI Engine & Orchestrator
    participant Tool as Tool Selection & Workflow
    participant DB as PostgreSQL (Prisma)

    User->>Gateway: 1. User Request ("Publish CMS page & sync telemetry")
    Note over Gateway: Origin Verification, Auth & Tenant Check
    Gateway->>Agent: 2. Route to AI Engine
    Agent->>Agent: 3. Intent Analysis & Tool Selection
    Agent->>Tool: 4. Execute API / Workflow Step
    Tool->>DB: 5. Query / Update Business Objects
    DB-->>Tool: 6. Return Database Record
    Tool-->>Gateway: 7. DTO Sanitization via BFF
    Gateway-->>User: 8. Streamed Response / WebSocket Event
```

### Flow Breakdown:
1. **User Request**: The user interacts with a spoke app (e.g. Customer Portal or Admin Console). The request is proxied to the central API Gateway with origin headers (`x-app-source`).
2. **AI Agent & Tool Selection**: The **AI Engine** determines the necessary action and dynamically selects the relevant tool (e.g., CMS controller, record lookup, page builder).
3. **Workflow & API Execution**: The selected tool executes the underlying business logic, invoking the **BFF Service** to enforce schema contracts.
4. **Business Object & Database**: Only the API Gateway accesses the **PostgreSQL** database via Prisma, maintaining secure connection boundaries.
5. **Real-time Sanitized Response**: Data is sanitized and returned to the frontend via HTTP REST or streamed live over **Socket.io WebSockets**.

---

## 🚀 System Architecture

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
        CMS["CMS Engine<br/>Page Builder + sitemap"]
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

### 🛡️ Architectural Principles

*   **Zero-Trust Frontends**: Frontend applications never access the database directly. The API Gateway orchestrates all requests, sanitizes outputs, and enforces schema compliance.
*   **Proxy-Only HTTP Communication**: Frontend apps communicate using relative paths (`/api/...`) routed dynamically through Vite proxy settings to avoid CORS issues and hardcoded endpoints.
*   **Secure Origin Verification**: Inbound requests require origin validation headers (`x-app-source`) verified against a dynamic database registry of connected applications.
*   **Single Database Connection Owner**: Only the API Gateway establishes database connections via the Prisma client, reducing connection pools and ensuring consistent transaction handling.

---

## 🛠️ Technology Stack

| Layer | Technologies |
| :--- | :--- |
| **Language** | TypeScript (Unified across backend, frontend, and shared packages) |
| **Database** | PostgreSQL + pgvector via Prisma ORM |
| **Backend** | Node.js + Express (REST API) + Socket.io (Real-Time WebSockets) |
| **Frontend** | Vite + React (Client-Side Rendering) |
| **UI Component Library** | Tailwind CSS + custom UI package (`packages/ui`) with 30+ reusable components |
| **State / Data** | TanStack Query + React Hook Form + Zod validation |
| **AI Integration** | Multi-provider LLM integrations (OpenAI / open-source alternatives) |
| **Monorepo Tooling** | Turborepo + npm Workspaces |

---

## 📦 Project Structure

*   `services/api-gateway/` — Express REST API gateway, WebSocket handler, and database client (port `11400`).
*   `platform/admin-app/` — Vite + React workspace for platform administration, content management, and configuration (port `11401`).
*   `apps/spoke-template/` — Template application for generating tenant-centric spoke applications (port `11404`).
*   `services/bff-service/` — Backend-for-Frontend service validating and sanitizing data objects (port `11406`).
*   `packages/` — Shared libraries containing common logic, UI components, and TypeScript types.
    *   `packages/ui` — Core Tailwind UI library.
    *   `packages/shared-features` — Reusable react business flows.
    *   `packages/shared-types` — Common TypeScript types and interfaces.

---

## ✨ Core Features

### 1. API Gateway & Microservices
*   **24 Controller Domains**: Handling Authentication, Dynamic RBAC, Telemetry, API Studio mocks, App Manifest registries, and Support Ticketing.
*   **17 Dedicated Services**: Including background jobs, telemetry pipelines, sync engines, schema compilers, and automated cron daemons.

### 2. Autonomous AI Orchestration Engine
*   **Agent Workflows**: Multi-turn LLM agent supporting real-time streaming answers.
*   **AI Tool Integration**: Built-in AI tools (CMS builders, page-builder controllers, record listing, and conversational handoff).
*   **Real-time WebSockets**: Socket.io event streaming for agent state updates.

### 3. Visual Page & Content Builder
*   Interactive drag-and-drop page builder enabling dynamic visual layouts and live previews.
*   Automated edge asset proxy handling image transcoding and WebP compression.

---

## ⚡ Quick Start

### Prerequisites
Make sure you have [Node.js](https://nodejs.org/) (v20+ recommended) and [Docker](https://www.docker.com/) installed on your machine.

### 1. Spin up the Database
Start the PostgreSQL database service with pgvector:
```bash
docker-compose up -d
```

### 2. Run the Development Server
Install dependencies and spin up all monorepo applications concurrently:
```bash
npm install
npm run dev
```

### 3. Access the Services
Once compilation completes, you can access the applications at their respective local URLs:
*   **Admin Console**: [http://localhost:11401](http://localhost:11401)
*   **Spoke Web Application**: [http://localhost:11404](http://localhost:11404)
*   **API Gateway REST Explorer**: [http://localhost:11400](http://localhost:11400)
*   **BFF Service**: [http://localhost:11406](http://localhost:11406)
