<div align="center">

# Nexus

**One operating system for your entire team.**

An AI-powered Team Operating System built with an Nx monorepo, Next.js, and NestJS microservices.

![Status](https://img.shields.io/badge/status-active%20development-38BDF8?style=for-the-badge)

![Nx](https://img.shields.io/badge/Nx-143055?style=flat-square&logo=nx&logoColor=white)
![Next.js](https://img.shields.io/badge/Next.js-000000?style=flat-square&logo=nextdotjs&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)
![NestJS](https://img.shields.io/badge/NestJS-E0234E?style=flat-square&logo=nestjs&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white)
![GraphQL](https://img.shields.io/badge/GraphQL-E10098?style=flat-square&logo=graphql&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/Neon_PostgreSQL-4169E1?style=flat-square&logo=postgresql&logoColor=white)
![Prisma](https://img.shields.io/badge/Prisma-2D3748?style=flat-square&logo=prisma&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-47A248?style=flat-square&logo=mongodb&logoColor=white)
![Redis](https://img.shields.io/badge/Redis-DC382D?style=flat-square&logo=redis&logoColor=white)
![RabbitMQ](https://img.shields.io/badge/RabbitMQ-FF6600?style=flat-square&logo=rabbitmq&logoColor=white)
![LLM](https://img.shields.io/badge/LLM-8B5CF6?style=flat-square)
![MCP](https://img.shields.io/badge/MCP-000000?style=flat-square&logo=modelcontextprotocol&logoColor=white)
![LangChain](https://img.shields.io/badge/LangChain-1C3C3C?style=flat-square&logo=langchain&logoColor=white)
![LangGraph](https://img.shields.io/badge/LangGraph-1C3C3C?style=flat-square)
![Docker](https://img.shields.io/badge/Docker-2496ED?style=flat-square&logo=docker&logoColor=white)
![Swagger](https://img.shields.io/badge/Swagger-85EA2D?style=flat-square&logo=swagger&logoColor=black)

</div>

---

> [!NOTE]
> 🚧 **Entering active development.** Architectural decisions, database design planning, and core feature planning are established. The Auth service APIs have been implemented and tested, and development of the remaining infrastructure and services is ongoing. Nexus is not production-ready.

## 📖 About

Nexus is a Team Operating System that brings organizations, workspaces, teams, projects, tasks, communication, and AI-powered assistance into one multi-organization SaaS platform. Instead of spreading people management, work tracking, and conversation across disconnected tools, Nexus aims to keep them in a single, consistent system.

The backend consists of ten NestJS applications: AI, Auth, Chat, Gateway, Organization, Payment, Project, Task, Media, and Notification. They live in a single Nx monorepo alongside shared libraries and communicate through RabbitMQ where appropriate. Each domain uses the database that fits its data: Neon PostgreSQL with Prisma for relational data, and MongoDB for chat, notifications, and LangGraph long-term memory.

Clients reach the platform through the Gateway over **REST and GraphQL**, with **Swagger / OpenAPI** documentation for the REST surface. The REST API documentation is maintained in the `openapi.json` file located in the root directory. The AI service uses **LLMs** orchestrated with LangChain and LangGraph, and plans to expose and consume tools through the **Model Context Protocol (MCP)**.

## ✨ Features

| Feature | Description | Status |
| --- | --- | --- |
| 🏢 **Organizations** | Multi-organization support, profiles, settings, and invitations | 📐 Planned |
| 🗂️ **Workspaces and teams** | Workspaces per organization, teams, memberships, and roles | 📐 Planned |
| 📁 **Projects** | Project creation, ownership, members, and progress tracking | 📐 Planned |
| ✅ **Tasks** | Assignment, statuses, priorities, and deadlines | 📐 Planned |
| 💬 **Chat** | Team communication | 📐 Planned |
| 🔔 **Notifications** | User and activity notifications | 📐 Planned |
| 🔐 **Auth and access control** | Authentication and authorization APIs implemented and tested | ✅ Completed |
| 💳 **Payments** | Payments and subscription management | 📐 Planned |
| 🖼️ **Media** | Media upload and management | 📐 Planned |
| 🤖 **AI assistance** | LLM-powered productivity support with long-term memory | 📐 Planned |
| 🔌 **MCP integration** | Model Context Protocol server and client support, so AI agents can use Nexus data and actions as tools and connect to external tools | 📐 Planned |
| 🧬 **GraphQL API** | Flexible, typed querying of organizations, projects, and tasks alongside REST | 📐 Planned |
| 📚 **Swagger / OpenAPI docs** | REST API documentation maintained in the root `openapi.json` file | ✅ Available |

## 🧰 Tech Stack

| Layer | Technologies |
| --- | --- |
| **Monorepo** | [Nx](https://nx.dev/) |
| **Frontend** | [Next.js](https://nextjs.org/), [TypeScript](https://www.typescriptlang.org/), [Tailwind CSS](https://tailwindcss.com/) |
| **Backend** | [NestJS](https://nestjs.com/), TypeScript, REST, [GraphQL](https://graphql.org/) |
| **API docs** | [Swagger / OpenAPI](https://swagger.io/specification/) (REST) |
| **Relational database** | [Neon PostgreSQL](https://neon.tech/) with [Prisma](https://www.prisma.io/) |
| **Document database** | [MongoDB](https://www.mongodb.com/) |
| **Messaging** | [RabbitMQ](https://www.rabbitmq.com/) |
| **Caching** | [Redis](https://redis.io/) |
| **AI / LLM** | Large language models (LLMs) via [LangChain](https://www.langchain.com/) and [LangGraph](https://www.langchain.com/langgraph) |
| **AI tooling protocol** | [Model Context Protocol (MCP)](https://modelcontextprotocol.io/) |
| **Infrastructure** | [Docker](https://www.docker.com/) |

## 🏗️ Architecture

> [!IMPORTANT]
> The diagram shows the designed architecture. The Auth service APIs have been implemented and tested, while the remaining services and integrations are under development. Which relational services use PostgreSQL will be confirmed during schema design.

```mermaid
flowchart LR
    Client["Next.js Frontend"]
    Gateway["API Gateway<br/>REST + GraphQL<br/>Swagger docs"]

    subgraph Relational["Relational domain services"]
        Auth["Auth"]
        Org["Organization"]
        Project["Project"]
        Task["Task"]
        Payment["Payment"]
    end

    subgraph Document["Document-oriented services"]
        Chat["Chat"]
        Notification["Notification"]
        AI["AI Service"]
    end

    Media["Media Service"]

    subgraph AIStack["AI layer"]
        LC["LangChain"]
        LG["LangGraph"]
        LLM["LLM providers"]
        MCP["MCP server / client"]
    end

    ExtTools["External MCP tools<br/>and AI agents"]

    MQ{{"RabbitMQ"}}
    Redis[("Redis")]
    PG[("Neon PostgreSQL<br/>via Prisma")]
    Mongo[("MongoDB")]

    Client --> Gateway
    Gateway --> Relational
    Gateway --> Document
    Gateway --> Media

    Relational <--> MQ
    Document <--> MQ
    Media <--> MQ

    Gateway -.-> Redis
    Relational -.-> Redis
    Document -.-> Redis

    Relational --> PG

    Chat --> Mongo
    Notification --> Mongo

    AI --> LC
    LC --> LG
    LC --> LLM
    LG -->|"long-term memory"| Mongo
    AI --> MCP
    MCP <--> ExtTools
```

Solid arrows show request flow and data access. Dotted arrows show Redis usage. Each service accesses only the database that belongs to its domain.

### Service responsibilities

| Service | Responsibility |
| --- | --- |
| **Gateway** | Single client-facing entry point; exposes REST (documented with Swagger / OpenAPI) and GraphQL, and routes requests to backend services |
| **Auth** | Authentication and authorization (APIs implemented and tested) |
| **Organization** | Organizations, workspaces, teams, and memberships |
| **Project** | Project management within organizations and workspaces |
| **Task** | Task management, including assignment and tracking |
| **Chat** | Team communication |
| **Notification** | Delivery and management of notifications |
| **Payment** | Payments and subscription management |
| **Media** | Media upload and management |
| **AI** | LLM-powered assistance built on LangChain and LangGraph, including long-term memory, with MCP support for exposing Nexus capabilities as tools and connecting to external ones |

Detailed APIs, events, and contracts will be documented as each service is implemented.

### API strategy

| Interface | Purpose |
| --- | --- |
| **REST + Swagger / OpenAPI** | Resource-oriented endpoints with interactive, auto-generated documentation |
| **GraphQL** | Typed, flexible queries across related data (for example organization → projects → tasks) |
| **MCP** | A standard protocol that lets LLM-based agents call Nexus tools and data in a controlled, permission-aware way |

All interfaces are planned to sit behind the Gateway and respect the same authentication and role-based access rules.

### 📚 REST API Documentation

The REST API documentation for Nexus is available in the **[`openapi.json`](./openapi.json)** file located in the root directory of the repository.

This file contains the OpenAPI specification for the REST API endpoints and can be used with Swagger UI, Postman, or other OpenAPI-compatible tools.

### Database strategy

| Database | Used for | Why |
| --- | --- | --- |
| **Neon PostgreSQL** | Primary relational application data | Structured relationships, integrity, constraints, and transactional consistency |
| **MongoDB** | Chat data, notification data, and LangGraph long-term memory | Document-oriented storage suits these data shapes |

Prisma is the ORM for PostgreSQL. A service owns its data: other services reach it through the owning service's API or messaging contracts, never through direct database access.

## 📁 Project Structure

The project is organized into an Nx monorepo containing ten backend services under `apps/api` and the Next.js frontend under `apps/web`, alongside shared libraries.

```text
nexus/
├── apps/
│   ├── api/
│   │   ├── ai
│   │   ├── auth
│   │   ├── chat
│   │   ├── gateway
│   │   ├── organization
│   │   ├── payment
│   │   ├── project
│   │   ├── task
│   │   ├── media
│   │   └── notification
│   └── web/                          # Next.js frontend
├── libs/
│   ├── db (MongoDB)                  # Shared MongoDB infrastructure
│   ├── gateway filters                # Gateway exception handling
│   ├── services exception filters     # Shared service exception handling
│   ├── media                          # Shared media functionality
│   ├── redis                          # Shared Redis integration
│   └── shared                         # DTOs, interfaces, types, contracts
└── openapi.json                       # REST API documentation
```

## 🚀 Getting Started

> [!NOTE]
> Nexus is actively under development. The Auth service APIs have been implemented and tested, while the remaining services and platform integrations are being developed.

Clone the repository and install the dependencies from the root directory:

```bash
git clone https://github.com/your-username/nexus.git
cd nexus
npm install
```

Individual services can be started using the commands listed in the [Development Commands](#️-development-commands) section. Prerequisites, environment variables, database configuration, and full setup instructions will be documented as the project progresses.

## 🛠️ Development Commands

Nexus uses Nx to manage and run its applications from the root of the monorepo. Each backend microservice and the frontend can be started independently using the npm scripts defined in the root `package.json`.

### Running services

| Command | Service |
| --- | --- |
| `npm run dev:gateway` | API Gateway |
| `npm run dev:auth` | Auth |
| `npm run dev:organization` | Organization |
| `npm run dev:project` | Project |
| `npm run dev:task` | Task |
| `npm run dev:payment` | Payment |
| `npm run dev:media` | Media |
| `npm run dev:chat` | Chat |
| `npm run dev:notification` | Notification |
| `npm run dev:ai` | AI |
| `npm run dev:web` | Next.js frontend |

### Prisma commands

Each relational service maintains its own Prisma configuration and database schema.

| Service | Migration | Generate Client |
| --- | --- | --- |
| **Auth** | `npm run auth:migrate` | `npm run auth:generate` |
| **AI** | `npm run ai:migrate` | `npm run ai:generate` |
| **Payment** | `npm run payment:migrate` | `npm run payment:generate` |
| **Project** | `npm run project:migrate` | `npm run project:generate` |
| **Task** | `npm run task:migrate` | `npm run task:generate` |
| **Organization** | `npm run organization:migrate` | `npm run organization:generate` |

- **Migration:** Creates and applies database migrations during development.
- **Generate:** Generates the Prisma Client based on the respective service's schema.

All commands are executed from the root directory of the Nx monorepo.

## 🗺️ Roadmap

- [x] 🧭 Architecture and core feature planning
- [x] 🗄️ Database technology selection and domain database strategy
- [x] 🔐 Auth service APIs implementation and testing
- [x] 📚 REST API OpenAPI documentation
- [ ] 🧱 Database schema design and implementation
- [ ] ⚙️ Nx infrastructure and backend foundational setup
- [ ] 🔐 Authentication integration with the API Gateway
- [ ] 🧬 GraphQL API layer
- [ ] 🏢 Organization and membership management
- [ ] 📁 Core project and task management
- [ ] 🐇 RabbitMQ integration and inter-service communication
- [ ] 💬 Chat and notification infrastructure
- [ ] 🤖 LLM, LangChain, and LangGraph integration
- [ ] 🔌 MCP server and client integration
- [ ] 💳 Payment integration
- [ ] 🖥️ Frontend development and integration
- [ ] 🚢 Testing, deployment, and production preparation

## 🤝 Contributing

Feedback, discussion, and issues are welcome while the foundations are being built. A formal contribution workflow has not been established yet and will be added as the project matures.

## 📄 License

A license has not been selected yet. Until one is added, all rights are reserved by the project owner.

---

<div align="center">

**Nexus** · Active development

</div>
