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
![PostgreSQL](https://img.shields.io/badge/Neon_PostgreSQL-4169E1?style=flat-square&logo=postgresql&logoColor=white)
![Prisma](https://img.shields.io/badge/Prisma-2D3748?style=flat-square&logo=prisma&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-47A248?style=flat-square&logo=mongodb&logoColor=white)
![Redis](https://img.shields.io/badge/Redis-DC382D?style=flat-square&logo=redis&logoColor=white)
![RabbitMQ](https://img.shields.io/badge/RabbitMQ-FF6600?style=flat-square&logo=rabbitmq&logoColor=white)
![LangChain](https://img.shields.io/badge/LangChain-1C3C3C?style=flat-square&logo=langchain&logoColor=white)
![LangGraph](https://img.shields.io/badge/LangGraph-1C3C3C?style=flat-square)
![Docker](https://img.shields.io/badge/Docker-2496ED?style=flat-square&logo=docker&logoColor=white)
![Swagger](https://img.shields.io/badge/Swagger-85EA2D?style=flat-square&logo=swagger&logoColor=black)

</div>

---

> [!NOTE]
> 🚧 **Entering active development.** Architectural decisions, database design planning, and core feature planning are established, and implementation is beginning. Nexus is not production-ready, and every feature below is a planned design goal rather than a shipped capability.

## 📖 About

Nexus is a Team Operating System that brings organizations, workspaces, teams, projects, tasks, communication, and AI-powered assistance into one multi-organization SaaS platform. Instead of spreading people management, work tracking, and conversation across disconnected tools, Nexus aims to keep them in a single, consistent system.

The backend consists of ten NestJS applications: AI, Auth, Chat, Gateway, Organization, Payment, Project, Task, Media, and Notification. They live in a single Nx monorepo alongside shared libraries and communicate through RabbitMQ where appropriate. Each domain uses the database that fits its data: Neon PostgreSQL with Prisma for relational data, and MongoDB for chat, notifications, and LangGraph long-term memory.

## ✨ Features

| Feature | Description | Status |
| --- | --- | --- |
| 🏢 **Organizations** | Multi-organization support, profiles, settings, and invitations | 📐 Planned |
| 🗂️ **Workspaces and teams** | Workspaces per organization, teams, memberships, and roles | 📐 Planned |
| 📁 **Projects** | Project creation, ownership, members, and progress tracking | 📐 Planned |
| ✅ **Tasks** | Assignment, statuses, priorities, and deadlines | 📐 Planned |
| 💬 **Chat** | Team communication | 📐 Planned |
| 🔔 **Notifications** | User and activity notifications | 📐 Planned |
| 🔐 **Auth and access control** | Authentication, authorization, and role-based permissions | 📐 Planned |
| 💳 **Payments** | Payments and subscription management | 📐 Planned |
| 🖼️ **Media** | Media upload and management | 📐 Planned |
| 🤖 **AI assistance** | LLM-powered productivity support with long-term memory | 📐 Planned |

## 🧰 Tech Stack

| Layer | Technologies |
| --- | --- |
| **Monorepo** | [Nx](https://nx.dev/) |
| **Frontend** | [Next.js](https://nextjs.org/), [TypeScript](https://www.typescriptlang.org/), [Tailwind CSS](https://tailwindcss.com/) |
| **Backend** | [NestJS](https://nestjs.com/), TypeScript, REST, [GraphQL](https://graphql.org/) |
| **Relational database** | [Neon PostgreSQL](https://neon.tech/) with [Prisma](https://www.prisma.io/) |
| **Document database** | [MongoDB](https://www.mongodb.com/) |
| **Messaging** | [RabbitMQ](https://www.rabbitmq.com/) |
| **Caching** | [Redis](https://redis.io/) |
| **AI** | [LangChain](https://www.langchain.com/), [LangGraph](https://www.langchain.com/langgraph) |
| **Infrastructure** | [Docker](https://www.docker.com/) |
| **API docs** | [Swagger / OpenAPI](https://swagger.io/specification/) |

## 🏗️ Architecture

> [!IMPORTANT]
> The diagram shows the **designed architecture**, not implemented services. Which relational services use PostgreSQL will be confirmed during schema design.

```mermaid
flowchart LR
    Client["Next.js Frontend"]
    Gateway["API Gateway"]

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
    end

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
    LG -->|"long-term memory"| Mongo
```

Solid arrows show request flow and data access. Dotted arrows show Redis usage. Each service accesses only the database that belongs to its domain.

### Service responsibilities

| Service | Responsibility |
| --- | --- |
| **Gateway** | Single client-facing entry point; routes requests to backend services |
| **Auth** | Authentication and authorization |
| **Organization** | Organizations, workspaces, teams, and memberships |
| **Project** | Project management within organizations and workspaces |
| **Task** | Task management, including assignment and tracking |
| **Chat** | Team communication |
| **Notification** | Delivery and management of notifications |
| **Payment** | Payments and subscription management |
| **Media** | Media upload and management |
| **AI** | AI-powered assistance built on LangChain and LangGraph, including long-term memory |

Detailed APIs, events, and contracts will be documented as each service is implemented.

### Database strategy

| Database | Used for | Why |
| --- | --- | --- |
| **Neon PostgreSQL** | Primary relational application data | Structured relationships, integrity, constraints, and transactional consistency |
| **MongoDB** | Chat data, notification data, and LangGraph long-term memory | Document-oriented storage suits these data shapes |

Prisma is the ORM for PostgreSQL. A service owns its data: other services reach it through the owning service's API or messaging contracts, never through direct database access.

## 📁 Project Structure

The tree is **illustrative**: it shows the services and shared libraries decided for the project, not exact directory names.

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
│   ├── db (MongoDB)                  # Shared MongoDB infrastructure
│   ├── gateway filters               # Gateway exception handling
│   ├── services exception filters    # Shared service exception handling
│   ├── media                         # Shared media functionality
│   ├── redis                         # Shared Redis integration
│   └── shared                        # DTOs, interfaces, types, contracts
└── frontend (Next.js)
```

## 🚀 Getting Started

> [!NOTE]
> Implementation is just beginning, so there is no stable, runnable release yet. Prerequisites, installation steps, environment variables, and run commands will be documented here as the foundational infrastructure is implemented.

In the meantime you can clone the repository to follow progress, review the architecture and roadmap, or open an issue with questions or ideas.

## 🗺️ Roadmap

- [x] 🧭 Architecture and core feature planning
- [x] 🗄️ Database technology selection and domain database strategy
- [ ] 🧱 Database schema design and implementation
- [ ] ⚙️ Nx infrastructure and backend foundational setup
- [ ] 🔐 Authentication and API Gateway
- [ ] 🏢 Organization and membership management
- [ ] 📁 Core project and task management
- [ ] 🐇 RabbitMQ integration and inter-service communication
- [ ] 💬 Chat and notification infrastructure
- [ ] 🤖 AI and LangGraph integration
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
