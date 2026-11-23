<div align="center">

# Nexus

**A Team Operating System that brings people, projects, and collaboration into one unified workspace.**

![Status](https://img.shields.io/badge/status-planning%20%2F%20early%20development-orange)
![Architecture](https://img.shields.io/badge/architecture-microservices-blue)
![Monorepo](https://img.shields.io/badge/monorepo-Nx-143055)
![Language](https://img.shields.io/badge/language-TypeScript-3178C6)

</div>

---

> [!WARNING]
> **Nexus is in the planning and early development stage.** It is not production-ready. Everything described in this document as a feature, service, or integration is a **planned design goal** unless explicitly stated otherwise. Nothing here should be read as a claim of completed functionality.

## Table of Contents

- [Overview](#overview)
- [Vision and Goals](#vision-and-goals)
- [Planned Capabilities](#planned-capabilities)
- [Technology Stack](#technology-stack)
- [Architecture (Proposed)](#architecture-proposed)
- [Proposed Folder Structure](#proposed-folder-structure)
- [Database Architecture](#database-architecture)
- [Development Roadmap](#development-roadmap)
- [Getting Started](#getting-started)
- [Contributing](#contributing)
- [License](#license)

## Overview

Nexus is a **Team Operating System** designed for modern organizations. It aims to bring teams, workspaces, projects, tasks, communication, and collaboration together in a single, centralized platform.

It is intended to be a scalable, **multi-organization SaaS platform** built on a microservices-based architecture inside an Nx monorepo.

## Vision and Goals

The vision for Nexus is to simplify how organizations manage their people, coordinate projects, organize workflows, and collaborate across teams.

Goals for the project:

- **Unify** organization, team, project, and task management in one platform.
- **Scale** across many organizations with clear tenant boundaries.
- **Separate concerns** through independently owned microservices.
- **Stay developer-friendly** with a typed, monorepo-based codebase and documented APIs.
- **Assist productivity** through planned LLM-powered capabilities.

## Planned Capabilities

> [!NOTE]
> The capabilities below describe the **intended scope** of Nexus. None of them should be assumed to be implemented.

| Area | Planned scope |
| --- | --- |
| **Organization Management** | Multi-organization support, organization profiles and settings, membership and invitations, organization-level administration |
| **Workspace Management** | Multiple workspaces per organization, workspace membership and role management, workspace-level collaboration |
| **Team Management** | Create and manage teams, assign team members, team-level permissions and responsibilities |
| **Project Management** | Create and organize projects, project members and ownership, project progress tracking |
| **Task Management** | Create, assign, and organize tasks, statuses, priorities, and deadlines, assignment and progress tracking |
| **Collaboration** | Centralized team collaboration, communication and coordination, notifications and activity tracking |
| **AI-Powered Capabilities** | LLM-powered assistance, intelligent workflow support, AI-assisted productivity features |

## Technology Stack

The following technologies are the **chosen stack for the project**. Their presence here reflects design intent, not necessarily current configuration in the repository.

### Frontend

- [Next.js](https://nextjs.org/)
- [TypeScript](https://www.typescriptlang.org/)
- [Tailwind CSS](https://tailwindcss.com/)

### Backend

- [NestJS](https://nestjs.com/)
- [Node.js](https://nodejs.org/)
- [TypeScript](https://www.typescriptlang.org/)
- Microservices architecture
- [GraphQL](https://graphql.org/)
- REST API

### Databases and ORM

- [MongoDB](https://www.mongodb.com/)
- [Neon PostgreSQL](https://neon.tech/)
- [Prisma ORM](https://www.prisma.io/)

### Messaging and Caching

- [RabbitMQ](https://www.rabbitmq.com/): inter-service communication and asynchronous messaging
- [Redis](https://redis.io/): caching, temporary data, and other in-memory operations

### AI Integration

- LLM integration: planned AI-powered capabilities and intelligent assistance

### Infrastructure and Documentation

- [Docker](https://www.docker.com/)
- [Nx](https://nx.dev/) monorepo
- [Swagger / OpenAPI](https://swagger.io/specification/): REST API documentation

## Architecture (Proposed)

Nexus is intended to follow a microservices architecture within an Nx monorepo. The design principles are:

- **Service ownership:** each microservice owns its business logic and responsibilities.
- **Messaging:** services communicate through RabbitMQ where asynchronous or request-response messaging is appropriate.
- **Single entry point:** an API Gateway provides a centralized entry point for frontend communication.
- **Client-facing APIs:** REST and GraphQL are used for client communication where appropriate.
- **Data access:** Prisma manages PostgreSQL access; MongoDB serves data suited to document-oriented storage.
- **Caching:** Redis supports caching and temporary data.
- **Containerization:** Docker supports containerization and local development.

> [!IMPORTANT]
> The diagram below is a **proposed / planned** architecture. It does not represent services that currently exist.

```mermaid
flowchart LR
    subgraph Client["Client"]
        FE["Next.js Frontend<br/>(planned)"]
    end

    subgraph Edge["Entry Point"]
        GW["API Gateway<br/>REST / GraphQL<br/>(planned)"]
    end

    subgraph Services["Microservices (planned)"]
        S1["Service A"]
        S2["Service B"]
        S3["Service N"]
    end

    subgraph Infra["Supporting Infrastructure (planned)"]
        MQ[["RabbitMQ"]]
        RD[("Redis")]
    end

    subgraph Data["Databases (planned)"]
        PG[("Neon PostgreSQL<br/>via Prisma")]
        MG[("MongoDB")]
    end

    FE --> GW
    GW --> S1
    GW --> S2
    GW --> S3

    S1 <--> MQ
    S2 <--> MQ
    S3 <--> MQ

    GW -.-> RD
    S1 -.-> RD
    S2 -.-> RD
    S3 -.-> RD

    S1 --> PG
    S2 --> PG
    S3 --> MG
```

The individual service boundaries (shown generically as Service A, B, and N) have not been finalized.

## Proposed Folder Structure

The monorepo is proposed to be organized as follows. This layout may change as the design evolves.

```text
nexus/
├── apps/
│   ├── web/        # Next.js frontend
│   └── api/        # Backend application(s): API Gateway and microservices
├── libs/           # Shared libraries
├── nx.json
├── package.json
└── README.md
```

## Database Architecture

Nexus is intended to use two databases, each for the kind of data it suits best.

### Neon PostgreSQL

- Relational data.
- Organization and membership relationships.
- Workspace, team, project, and task relationships.
- Accessed through Prisma ORM.

### MongoDB

- Document-oriented data where appropriate.
- Flexible data structures for suitable application domains.

### Ownership principle

Database ownership should remain with the responsible microservice. A service owns its data and exposes it to others through its API or messaging contracts rather than through direct database access.

> [!NOTE]
> Schemas, collections, models, and cross-entity relationships have **not yet been designed** and are intentionally not documented here.

## Development Roadmap

> [!NOTE]
> Roadmap items are **planned** and are not necessarily implemented. Checkboxes will be updated as work is completed.

- [ ] Project planning and architecture design
- [ ] Nx monorepo and infrastructure setup
- [ ] API Gateway and authentication
- [ ] Organization and workspace management
- [ ] Team and membership management
- [ ] Project and task management
- [ ] RabbitMQ-based microservice communication
- [ ] Redis integration
- [ ] Frontend development
- [ ] AI / LLM integration
- [ ] Testing, Docker deployment, and production preparation

## Getting Started

> [!WARNING]
> Nexus is in the planning and early development stage. There is **no stable, runnable release** yet, and setup instructions, environment variables, and commands have not been finalized. They will be documented here once the foundational setup is in place.

In the meantime, you can:

1. Clone the repository to follow development progress.
2. Review the architecture and roadmap above.
3. Open an issue to discuss ideas or questions.

## Contributing

Nexus is at a very early stage, and the architecture is still taking shape. Feedback, ideas, and discussion are welcome through issues.

Formal contribution guidelines (branching, commit conventions, code standards, and pull request process) have not been established yet and will be added as the project matures.

## License

A license has not been selected yet. Until one is added, all rights are reserved by the project owner. This section will be updated once a license is chosen.

---

<div align="center">

**Nexus** · Planning / Early Development

</div>
