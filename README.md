<div align="center">

# Nexus

**An AI-powered Team Operating System that unifies organizations, teams, work, and communication in one platform.**

<br>

![Status](https://img.shields.io/badge/status-active%20development-38BDF8?style=flat-square&labelColor=0B1120)
![Architecture](https://img.shields.io/badge/architecture-microservices-2DD4BF?style=flat-square&labelColor=0B1120)
![Monorepo](https://img.shields.io/badge/monorepo-Nx-38BDF8?style=flat-square&labelColor=0B1120)
![Backend](https://img.shields.io/badge/backend-NestJS-2DD4BF?style=flat-square&labelColor=0B1120)
![Language](https://img.shields.io/badge/language-TypeScript-38BDF8?style=flat-square&labelColor=0B1120)

</div>

<br>

> **Project status: entering active development.**
> Architectural decisions, database design planning, and core feature planning are established, and implementation is beginning. Nexus is not production-ready. Every capability described in this document is a design goal unless explicitly stated otherwise.

<br>

## Contents

[Overview](#overview) · [Core Capabilities](#core-capabilities) · [Technology Stack](#technology-stack) · [Architecture](#architecture) · [Service Responsibilities](#service-responsibilities) · [Database Architecture](#database-architecture) · [Monorepo Structure](#monorepo-structure) · [Roadmap](#development-roadmap) · [Getting Started](#getting-started) · [Contributing](#contributing) · [License](#license)

---

## Overview

Nexus is a **Team Operating System** for modern organizations. Work is usually spread across disconnected tools for people management, project tracking, task coordination, and communication. Nexus aims to bring these together in a single multi-organization SaaS platform.

The platform is designed around a clear hierarchy of organizations, workspaces, teams, projects, and tasks, with chat, notifications, and AI-powered assistance built into the same system rather than bolted on.

| Principle | Intent |
| :--- | :--- |
| **Unify** | Combine organizational structure, work management, collaboration, and communication in one place. |
| **Scale** | Support many organizations with clear tenant boundaries. |
| **Separate concerns** | Keep business logic inside independently owned services with explicit data boundaries. |
| **Assist** | Provide AI-powered productivity support through LangChain and LangGraph. |
| **Stay developer-friendly** | Use a typed Nx monorepo with documented APIs. |

## Core Capabilities

> These describe the designed scope of Nexus. None should be assumed to be implemented yet.

| Area | Designed scope |
| :--- | :--- |
| **Organization management** | Multi-organization support, profiles and settings, membership and invitations, organization-level administration |
| **Workspace management** | Multiple workspaces per organization, membership and role management |
| **Teams and memberships** | Team creation and management, member assignment, team-level permissions |
| **Projects** | Project creation and organization, ownership and members, progress tracking |
| **Task management** | Task creation, assignment, and organization; statuses, priorities, and deadlines |
| **Collaboration** | Shared workspaces for teams, coordination across projects and tasks |
| **Chat** | Real-time team communication |
| **Notifications** | User and activity notifications |
| **Authentication and authorization** | Identity, access control, and role-based permissions |
| **Payments and subscriptions** | Subscription and billing management for the SaaS platform |
| **AI-powered assistance** | LLM-powered productivity support with long-term memory |
| **Media management** | Upload and handling of media assets |

## Technology Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | [Next.js](https://nextjs.org/) · [TypeScript](https://www.typescriptlang.org/) · [Tailwind CSS](https://tailwindcss.com/) |
| **Backend** | [NestJS](https://nestjs.com/) · [TypeScript](https://www.typescriptlang.org/) · REST · [GraphQL](https://graphql.org/) |
| **Databases and ORM** | [Neon PostgreSQL](https://neon.tech/) · [Prisma](https://www.prisma.io/) · [MongoDB](https://www.mongodb.com/) |
| **Messaging** | [RabbitMQ](https://www.rabbitmq.com/) |
| **Caching** | [Redis](https://redis.io/) |
| **AI** | [LangChain](https://www.langchain.com/) · [LangGraph](https://www.langchain.com/langgraph) |
| **Infrastructure** | [Nx](https://nx.dev/) · [Docker](https://www.docker.com/) |
| **API documentation** | [Swagger / OpenAPI](https://swagger.io/specification/) |

## Architecture

Nexus is a microservices backend inside an Nx monorepo. The Next.js frontend talks to a single API Gateway, which routes requests to domain services. Each service owns its responsibilities and its data.

- **Single entry point.** The Gateway is the client-facing boundary.
- **Messaging.** Services communicate through RabbitMQ.
- **Shared infrastructure.** Redis is provided to services through a shared library.
- **Domain-owned data.** Services access only the database that fits their domain. Relational domains use Neon PostgreSQL through Prisma. Chat, notifications, and LangGraph long-term memory use MongoDB.

> The diagram shows the **designed architecture**. It does not imply the services are implemented. The set of relational services shown is based on domain fit and will be confirmed during schema design.

```mermaid
%%{init: {
  "theme": "base",
  "themeVariables": {
    "fontFamily": "ui-sans-serif, system-ui, sans-serif",
    "primaryColor": "#111827",
    "primaryTextColor": "#F1F5F9",
    "primaryBorderColor": "#38BDF8",
    "lineColor": "#94A3B8",
    "secondaryColor": "#0B1120",
    "tertiaryColor": "#0B1120",
    "clusterBkg": "#0B1120",
    "clusterBorder": "#263449",
    "edgeLabelBackground": "#111827"
  }
}}%%
flowchart TB
    subgraph CLIENT["Client"]
        FE["Next.js Frontend"]
    end

    subgraph EDGE["Entry point"]
        GW["API Gateway"]
    end

    subgraph REL["Relational domain services"]
        AUTH["Auth"]
        ORG["Organization"]
        PROJ["Project"]
        TASK["Task"]
        PAY["Payment"]
    end

    subgraph DOC["Document-oriented domain services"]
        CHAT["Chat"]
        NOTIF["Notification"]
        AI["AI<br/>LangChain and LangGraph"]
    end

    subgraph OTHER["Media"]
        MEDIA["Media"]
    end

    subgraph INFRA["Shared infrastructure"]
        MQ["RabbitMQ"]
        RD["Redis"]
    end

    subgraph DATA["Databases"]
        PG[("Neon PostgreSQL<br/>via Prisma")]
        MG[("MongoDB")]
    end

    FE --> GW
    GW --> REL
    GW --> DOC
    GW --> OTHER

    REL <--> MQ
    DOC <--> MQ
    OTHER <--> MQ

    GW -.-> RD
    REL -.-> RD
    DOC -.-> RD

    REL --> PG
    CHAT --> MG
    NOTIF --> MG
    AI -->|"long-term memory"| MG

    classDef core fill:#111827,stroke:#38BDF8,stroke-width:1.5px,color:#F1F5F9;
    classDef infra fill:#111827,stroke:#2DD4BF,stroke-width:1.5px,color:#F1F5F9;
    classDef data fill:#111827,stroke:#263449,stroke-width:1.5px,color:#F1F5F9;

    class FE,GW,AUTH,ORG,PROJ,TASK,PAY,CHAT,NOTIF,AI,MEDIA core;
    class MQ,RD infra;
    class PG,MG data;

    style CLIENT fill:#0B1120,stroke:#263449,color:#94A3B8
    style EDGE fill:#0B1120,stroke:#263449,color:#94A3B8
    style REL fill:#0B1120,stroke:#263449,color:#94A3B8
    style DOC fill:#0B1120,stroke:#263449,color:#94A3B8
    style OTHER fill:#0B1120,stroke:#263449,color:#94A3B8
    style INFRA fill:#0B1120,stroke:#263449,color:#94A3B8
    style DATA fill:#0B1120,stroke:#263449,color:#94A3B8
```

Solid arrows indicate request flow and data access. Dotted arrows indicate Redis usage.

## Service Responsibilities

| Service | Responsibility |
| :--- | :--- |
| **Gateway** | Single client-facing entry point; routes requests to backend services. |
| **Auth** | Authentication and authorization. |
| **Organization** | Organizations, workspaces, teams, and memberships. |
| **Project** | Project management within organizations and workspaces. |
| **Task** | Task management, including assignment and tracking. |
| **Chat** | Team communication. |
| **Notification** | Delivery and management of notifications. |
| **Payment** | Payments and subscription management. |
| **Media** | Media upload and management. |
| **AI** | AI-powered assistance built on LangChain and LangGraph, including long-term memory. |

Detailed APIs, events, and contracts will be documented as each service is implemented.

## Database Architecture

Nexus uses a dual-database architecture. Each domain uses the database that fits its data and persistence requirements. Services do not share one database by default.

| Database | Used for | Why |
| :--- | :--- | :--- |
| **Neon PostgreSQL** | Primary relational application data | Structured relationships, integrity, constraints, and transactional consistency for business data. |
| **MongoDB** | Chat data, notification data, and LangGraph long-term memory | Document-oriented storage suits these data shapes and persistence needs. |

**Prisma** is the ORM for PostgreSQL, providing typed data access and schema management for relational domains.

**Domain ownership.** A service owns its data. Other services reach that data through the owning service's API or messaging contracts, not through direct database access. This keeps boundaries clear and lets each domain evolve independently.

> Schemas and collections are being designed as the first implementation step and are intentionally not documented here yet.

## Monorepo Structure

Nexus is an Nx monorepo with a NestJS and TypeScript backend. The tree below is **illustrative**: it shows the services and shared libraries decided for the project, not exact directory names or paths.

```text
nexus/
├── backend services
│   ├── ai
│   ├── auth
│   ├── chat
│   ├── gateway
│   ├── organization
│   ├── payment
│   ├── project
│   ├── task
│   ├── media
│   └── notification
├── shared libraries
│   ├── db (MongoDB)            # Shared MongoDB infrastructure
│   ├── gateway filters         # Gateway exception handling
│   ├── services exception filters  # Shared service exception handling
│   ├── media                   # Shared media functionality
│   ├── redis                   # Shared Redis integration
│   └── shared                  # DTOs, interfaces, types, contracts
└── frontend (Next.js)
```

## Development Roadmap

> Items are checked only when the work is complete. Unchecked items are planned.

- [x] Architecture and core feature planning
- [x] Database technology selection and domain database strategy
- [ ] Database schema design and implementation
- [ ] Nx infrastructure and backend foundational setup
- [ ] Authentication and API Gateway
- [ ] Organization and membership management
- [ ] Core project and task management
- [ ] RabbitMQ integration and inter-service communication
- [ ] Chat and notification infrastructure
- [ ] AI and LangGraph integration
- [ ] Payment integration
- [ ] Frontend development and integration
- [ ] Testing, deployment, and production preparation

## Getting Started

> **Development notice.** Implementation is just beginning, so there is no stable, runnable release yet. Setup instructions, environment variables, and commands will be documented here as the foundational infrastructure is implemented.

In the meantime you can:

1. Clone the repository to follow development progress.
2. Review the architecture and roadmap above.
3. Open an issue to share ideas or questions.

## Contributing

Feedback, discussion, and issues are welcome while the foundations are being built. A formal contribution workflow (branching, commit conventions, code standards, and pull request process) has not been established yet and will be added as the project matures.

## License

A license has not been selected yet. Until one is added, all rights are reserved by the project owner. This section will be updated once a license is chosen.

---

<div align="center">

<sub>Nexus · Active development</sub>

</div>