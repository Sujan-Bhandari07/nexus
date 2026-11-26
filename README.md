<div align="center">

<img src="assets/banner.svg" alt="Nexus - Team Operating System" width="100%">

<br>

![Status](https://img.shields.io/badge/STATUS-PLANNING-0EA5E9?style=for-the-badge&labelColor=0B1120)
![Architecture](https://img.shields.io/badge/ARCHITECTURE-MICROSERVICES-14B8A6?style=for-the-badge&labelColor=0B1120)
![Monorepo](https://img.shields.io/badge/MONOREPO-NX-0EA5E9?style=for-the-badge&logo=nx&logoColor=white&labelColor=0B1120)
![TypeScript](https://img.shields.io/badge/TYPESCRIPT-3178C6?style=for-the-badge&logo=typescript&logoColor=white&labelColor=0B1120)

![Next.js](https://img.shields.io/badge/Next.js-000000?style=flat-square&logo=nextdotjs&logoColor=white&labelColor=0B1120)
![NestJS](https://img.shields.io/badge/NestJS-E0234E?style=flat-square&logo=nestjs&logoColor=white&labelColor=0B1120)
![Tailwind](https://img.shields.io/badge/Tailwind-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white&labelColor=0B1120)
![GraphQL](https://img.shields.io/badge/GraphQL-E10098?style=flat-square&logo=graphql&logoColor=white&labelColor=0B1120)
![PostgreSQL](https://img.shields.io/badge/Neon_PostgreSQL-4169E1?style=flat-square&logo=postgresql&logoColor=white&labelColor=0B1120)
![MongoDB](https://img.shields.io/badge/MongoDB-47A248?style=flat-square&logo=mongodb&logoColor=white&labelColor=0B1120)
![Prisma](https://img.shields.io/badge/Prisma-2D3748?style=flat-square&logo=prisma&logoColor=white&labelColor=0B1120)
![RabbitMQ](https://img.shields.io/badge/RabbitMQ-FF6600?style=flat-square&logo=rabbitmq&logoColor=white&labelColor=0B1120)
![Redis](https://img.shields.io/badge/Redis-DC382D?style=flat-square&logo=redis&logoColor=white&labelColor=0B1120)
![Docker](https://img.shields.io/badge/Docker-2496ED?style=flat-square&logo=docker&logoColor=white&labelColor=0B1120)

</div>

<br>

> [!IMPORTANT]
> **Project status: planning and early development.**
> Nexus is not production-ready. Everything described below as a feature, service, or integration is a planned design goal unless explicitly stated otherwise.

<br>

## Contents

[Overview](#overview) · [Vision and Goals](#vision-and-goals) · [Planned Capabilities](#planned-capabilities) · [Technology Stack](#technology-stack) · [Architecture](#architecture-proposed) · [Folder Structure](#proposed-folder-structure) · [Database Architecture](#database-architecture) · [Roadmap](#development-roadmap) · [Getting Started](#getting-started) · [Contributing](#contributing) · [License](#license)

<img src="assets/divider.svg" width="100%" height="4" alt="">

## Overview

Nexus is a **Team Operating System** designed for modern organizations. It aims to bring teams, workspaces, projects, tasks, communication, and collaboration together on one centralized platform.

It is intended to be a scalable, multi-organization SaaS product built on a microservices architecture inside an Nx monorepo.

## Vision and Goals

The vision is to simplify how organizations manage their people, coordinate projects, organize workflows, and collaborate across teams.

| Goal | Intent |
| :--- | :--- |
| **Unify** | Bring organization, team, project, and task management into one platform. |
| **Scale** | Support many organizations with clear tenant boundaries. |
| **Separate concerns** | Keep business logic inside independently owned microservices. |
| **Stay developer-friendly** | Use a typed monorepo codebase with documented APIs. |
| **Assist** | Provide LLM-powered productivity support. |

<img src="assets/divider.svg" width="100%" height="4" alt="">

## Planned Capabilities

> [!NOTE]
> These describe the intended scope of Nexus. None should be assumed to be implemented.

| Area | Planned scope |
| :--- | :--- |
| **Organization Management** | Multi-organization support, profiles and settings, membership and invitations, organization-level administration |
| **Workspace Management** | Multiple workspaces per organization, membership and role management, workspace-level collaboration |
| **Team Management** | Create and manage teams, assign members, team-level permissions and responsibilities |
| **Project Management** | Create and organize projects, project members and ownership, progress tracking |
| **Task Management** | Create, assign, and organize tasks, statuses, priorities, and deadlines, progress tracking |
| **Collaboration** | Centralized team collaboration, communication and coordination, notifications and activity tracking |
| **AI-Powered Capabilities** | LLM-powered assistance, intelligent workflow support, AI-assisted productivity features |

## Technology Stack

This is the chosen stack for the project. It reflects design intent, not necessarily what is currently configured in the repository.

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | [Next.js](https://nextjs.org/) · [TypeScript](https://www.typescriptlang.org/) · [Tailwind CSS](https://tailwindcss.com/) |
| **Backend** | [NestJS](https://nestjs.com/) · [Node.js](https://nodejs.org/) · [TypeScript](https://www.typescriptlang.org/) · Microservices · [GraphQL](https://graphql.org/) · REST |
| **Databases and ORM** | [MongoDB](https://www.mongodb.com/) · [Neon PostgreSQL](https://neon.tech/) · [Prisma](https://www.prisma.io/) |
| **Messaging and Caching** | [RabbitMQ](https://www.rabbitmq.com/) (inter-service and asynchronous messaging) · [Redis](https://redis.io/) (caching, temporary data, in-memory operations) |
| **AI Integration** | LLM integration (planned) |
| **Infrastructure and Docs** | [Docker](https://www.docker.com/) · [Nx](https://nx.dev/) · [Swagger / OpenAPI](https://swagger.io/specification/) (REST API documentation) |

<img src="assets/divider.svg" width="100%" height="4" alt="">

## Architecture (Proposed)

Nexus is intended to follow a microservices architecture within an Nx monorepo.

- **Service ownership.** Each microservice owns its business logic and responsibilities.
- **Messaging.** Services communicate through RabbitMQ where asynchronous or request-response messaging is appropriate.
- **Single entry point.** An API Gateway provides a centralized entry point for frontend communication.
- **Client-facing APIs.** REST and GraphQL are used for client communication where appropriate.
- **Data access.** Prisma manages PostgreSQL access. MongoDB serves data suited to document-oriented storage.
- **Caching.** Redis supports caching and temporary data.
- **Containerization.** Docker supports containerization and local development.

> [!NOTE]
> The diagram below is a **proposed design**. It does not represent services that currently exist. Service boundaries have not been finalized, so services are shown generically.

```mermaid
%%{init: {
  "theme": "base",
  "themeVariables": {
    "fontFamily": "ui-sans-serif, system-ui, sans-serif",
    "primaryColor": "#111827",
    "primaryTextColor": "#E2E8F0",
    "primaryBorderColor": "#0EA5E9",
    "lineColor": "#64748B",
    "secondaryColor": "#0B1120",
    "tertiaryColor": "#0B1120",
    "clusterBkg": "#0B1120",
    "clusterBorder": "#1B2A40",
    "edgeLabelBackground": "#111827"
  }
}}%%
flowchart LR
    subgraph CLIENT["Client (planned)"]
        FE["Next.js Frontend"]
    end

    subgraph EDGE["Entry point (planned)"]
        GW["API Gateway<br/>REST and GraphQL"]
    end

    subgraph SVC["Microservices (planned)"]
        S1["Service A"]
        S2["Service B"]
        S3["Service N"]
    end

    subgraph INFRA["Supporting infrastructure (planned)"]
        MQ["RabbitMQ"]
        RD["Redis"]
    end

    subgraph DATA["Databases (planned)"]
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

    classDef core fill:#111827,stroke:#0EA5E9,stroke-width:1.5px,color:#E2E8F0;
    classDef infra fill:#111827,stroke:#14B8A6,stroke-width:1.5px,color:#E2E8F0;
    classDef data fill:#111827,stroke:#1B2A40,stroke-width:1.5px,color:#E2E8F0;

    class FE,GW,S1,S2,S3 core;
    class MQ,RD infra;
    class PG,MG data;

    style CLIENT fill:#0B1120,stroke:#1B2A40,color:#94A3B8
    style EDGE fill:#0B1120,stroke:#1B2A40,color:#94A3B8
    style SVC fill:#0B1120,stroke:#1B2A40,color:#94A3B8
    style INFRA fill:#0B1120,stroke:#1B2A40,color:#94A3B8
    style DATA fill:#0B1120,stroke:#1B2A40,color:#94A3B8
```

Solid arrows indicate request flow and data access. Dotted arrows indicate caching usage.

<img src="assets/divider.svg" width="100%" height="4" alt="">

## Proposed Folder Structure

The monorepo is proposed to be organized as follows. The layout may change as the design evolves.

```text
nexus/
├── apps/
│   ├── web/        # Next.js frontend
│   └── api/        # Backend: API Gateway and microservices
├── libs/           # Shared libraries
├── nx.json
├── package.json
└── README.md
```

## Database Architecture

Nexus is intended to use two databases, each for the kind of data it suits best.

| Database | Intended use |
| :--- | :--- |
| **Neon PostgreSQL** | Relational data, including organization and membership relationships and the relationships between workspaces, teams, projects, and tasks. Accessed through Prisma ORM. |
| **MongoDB** | Document-oriented data where appropriate, and flexible data structures for suitable application domains. |

**Ownership principle.** Database ownership should remain with the responsible microservice. A service owns its data and exposes it to others through its API or messaging contracts rather than through direct database access.

> [!NOTE]
> Schemas, collections, models, and cross-entity relationships have not been designed yet and are intentionally not documented here.

<img src="assets/divider.svg" width="100%" height="4" alt="">

## Development Roadmap

> [!NOTE]
> Roadmap items are planned and are not necessarily implemented. Checkboxes will be updated as work is completed.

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
> **Development notice.** Nexus is in the planning and early development stage. There is no stable, runnable release yet, and setup instructions, environment variables, and commands have not been finalized. They will be documented here once the foundational setup is in place.

In the meantime you can:

1. Clone the repository to follow development progress.
2. Review the architecture and roadmap above.
3. Open an issue to discuss ideas or questions.

## Contributing

The architecture is still taking shape, and feedback and discussion are welcome through issues.

Formal contribution guidelines (branching, commit conventions, code standards, and the pull request process) have not been established yet and will be added as the project matures.

## License

A license has not been selected yet. Until one is added, all rights are reserved by the project owner. This section will be updated once a license is chosen.

<img src="assets/divider.svg" width="100%" height="4" alt="">

<div align="center">

<sub>Nexus · Planning and early development</sub>

</div>
