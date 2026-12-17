<div align="center">

<img width="100%" src="https://capsule-render.vercel.app/api?type=waving&color=gradient&customColorList=12,17,24&height=240&section=header&text=Nexus&fontSize=72&fontColor=ffffff&fontAlignY=38&animation=fadeIn&desc=One%20operating%20system%20for%20your%20entire%20team&descSize=20&descAlignY=60" alt="Nexus"/>

<a href="https://github.com/Sujan-Bhandari07/nexus">
  <img src="https://readme-typing-svg.demolab.com?font=Fira+Code&weight=600&size=20&duration=3000&pause=1000&color=38BDF8&center=true&vCenter=true&width=720&height=45&lines=AI-powered+Team+Operating+System;Nx+monorepo+%7C+Next.js+%7C+NestJS+microservices;Organizations+%C2%B7+Projects+%C2%B7+Tasks+%C2%B7+Chat+%C2%B7+AI" alt="Typing animation"/>
</a>

<br/>

![Status](https://img.shields.io/badge/status-active%20development-38BDF8?style=for-the-badge&logo=github&logoColor=white)
![Services](https://img.shields.io/badge/backend%20services-10-8B5CF6?style=for-the-badge&logo=nestjs&logoColor=white)
![Not production ready](https://img.shields.io/badge/production-not%20ready-F59E0B?style=for-the-badge&logo=hackthebox&logoColor=white)

<br/>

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
![LLM](https://img.shields.io/badge/LLM-8B5CF6?style=flat-square&logo=openai&logoColor=white)
![MCP](https://img.shields.io/badge/MCP-000000?style=flat-square&logo=modelcontextprotocol&logoColor=white)
![LangChain](https://img.shields.io/badge/LangChain-1C3C3C?style=flat-square&logo=langchain&logoColor=white)
![LangGraph](https://img.shields.io/badge/LangGraph-1C3C3C?style=flat-square&logo=langchain&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-2496ED?style=flat-square&logo=docker&logoColor=white)
![Swagger](https://img.shields.io/badge/Swagger-85EA2D?style=flat-square&logo=swagger&logoColor=black)

<br/>

[About](#about) · [Features](#features) · [Tech Stack](#tech-stack) · [Architecture](#architecture) · [Project Structure](#project-structure) · [Getting Started](#getting-started) · [Development Commands](#development-commands) · [Roadmap](#roadmap)

</div>

---

> [!NOTE]
> **Entering active development.** Architectural decisions, database design, and core feature planning are established. The Auth service APIs have been implemented and tested. The **Project service APIs are being implemented but have not been tested yet**, and the **Organization service is currently being built**. Development of the remaining infrastructure and services is ongoing. Nexus is not production-ready.

## About

Nexus is a Team Operating System that brings organizations, workspaces, teams, projects, tasks, communication, and AI-powered assistance into one multi-organization SaaS platform. Instead of spreading people management, work tracking, and conversation across disconnected tools, Nexus aims to keep them in a single, consistent system.

The backend consists of ten NestJS applications: AI, Auth, Chat, Gateway, Organization, Payment, Project, Task, Media, and Notification. They live in a single Nx monorepo alongside shared libraries and communicate through RabbitMQ where appropriate.

Each domain uses the database that fits its data. **MongoDB is used only for Chat, Notification, and the AI service's LangGraph long-term memory. The Media service uses no database. Every other service uses Neon PostgreSQL with Prisma.**

Clients reach the platform through the Gateway over **REST and GraphQL**, with **Swagger / OpenAPI** documentation for the REST surface. The REST API documentation is maintained in the `openapi.json` file located in the root directory. The AI service uses **LLMs** orchestrated with LangChain and LangGraph, and plans to expose and consume tools through the **Model Context Protocol (MCP)**.

## Features

<table>
  <tr>
    <th align="left">Feature</th>
    <th align="left">Description</th>
    <th align="left">Status</th>
  </tr>
  <tr>
    <td><img src="https://img.shields.io/badge/-Organizations-0EA5E9?style=flat-square&logo=academia&logoColor=white" alt="Organizations"/></td>
    <td>Multi-organization support, profiles, settings, and invitations</td>
    <td><img src="https://img.shields.io/badge/-In%20progress-F59E0B?style=flat-square" alt="In progress"/></td>
  </tr>
  <tr>
    <td><img src="https://img.shields.io/badge/-Workspaces%20%26%20Teams-0EA5E9?style=flat-square&logo=microsoftteams&logoColor=white" alt="Workspaces and teams"/></td>
    <td>Workspaces per organization, teams, memberships, and roles</td>
    <td><img src="https://img.shields.io/badge/-In%20progress-F59E0B?style=flat-square" alt="In progress"/></td>
  </tr>
  <tr>
    <td><img src="https://img.shields.io/badge/-Projects-0EA5E9?style=flat-square&logo=jirasoftware&logoColor=white" alt="Projects"/></td>
    <td>Project creation, ownership, members, and progress tracking</td>
    <td><img src="https://img.shields.io/badge/-In%20progress%20(APIs%20not%20yet%20tested)-F59E0B?style=flat-square" alt="In progress, APIs not yet tested"/></td>
  </tr>
  <tr>
    <td><img src="https://img.shields.io/badge/-Tasks-0EA5E9?style=flat-square&logo=todoist&logoColor=white" alt="Tasks"/></td>
    <td>Assignment, statuses, priorities, and deadlines</td>
    <td><img src="https://img.shields.io/badge/-Planned-64748B?style=flat-square" alt="Planned"/></td>
  </tr>
  <tr>
    <td><img src="https://img.shields.io/badge/-Chat-0EA5E9?style=flat-square&logo=rocketdotchat&logoColor=white" alt="Chat"/></td>
    <td>Team communication</td>
    <td><img src="https://img.shields.io/badge/-Planned-64748B?style=flat-square" alt="Planned"/></td>
  </tr>
  <tr>
    <td><img src="https://img.shields.io/badge/-Notifications-0EA5E9?style=flat-square&logo=bell&logoColor=white" alt="Notifications"/></td>
    <td>User and activity notifications</td>
    <td><img src="https://img.shields.io/badge/-Planned-64748B?style=flat-square" alt="Planned"/></td>
  </tr>
  <tr>
    <td><img src="https://img.shields.io/badge/-Auth%20%26%20Access%20Control-0EA5E9?style=flat-square&logo=auth0&logoColor=white" alt="Auth and access control"/></td>
    <td>Authentication and authorization APIs implemented and tested</td>
    <td><img src="https://img.shields.io/badge/-Completed-22C55E?style=flat-square" alt="Completed"/></td>
  </tr>
  <tr>
    <td><img src="https://img.shields.io/badge/-Payments-0EA5E9?style=flat-square&logo=stripe&logoColor=white" alt="Payments"/></td>
    <td>Payments and subscription management</td>
    <td><img src="https://img.shields.io/badge/-Planned-64748B?style=flat-square" alt="Planned"/></td>
  </tr>
  <tr>
    <td><img src="https://img.shields.io/badge/-Media-0EA5E9?style=flat-square&logo=cloudinary&logoColor=white" alt="Media"/></td>
    <td>Media upload and management</td>
    <td><img src="https://img.shields.io/badge/-Planned-64748B?style=flat-square" alt="Planned"/></td>
  </tr>
  <tr>
    <td><img src="https://img.shields.io/badge/-AI%20Assistance-8B5CF6?style=flat-square&logo=openai&logoColor=white" alt="AI assistance"/></td>
    <td>LLM-powered productivity support with long-term memory</td>
    <td><img src="https://img.shields.io/badge/-Planned-64748B?style=flat-square" alt="Planned"/></td>
  </tr>
  <tr>
    <td><img src="https://img.shields.io/badge/-MCP%20Integration-8B5CF6?style=flat-square&logo=modelcontextprotocol&logoColor=white" alt="MCP integration"/></td>
    <td>Model Context Protocol server and client support, so AI agents can use Nexus data and actions as tools and connect to external tools</td>
    <td><img src="https://img.shields.io/badge/-Planned-64748B?style=flat-square" alt="Planned"/></td>
  </tr>
  <tr>
    <td><img src="https://img.shields.io/badge/-GraphQL%20API-E10098?style=flat-square&logo=graphql&logoColor=white" alt="GraphQL API"/></td>
    <td>Flexible, typed querying of organizations, projects, and tasks alongside REST</td>
    <td><img src="https://img.shields.io/badge/-Planned-64748B?style=flat-square" alt="Planned"/></td>
  </tr>
  <tr>
    <td><img src="https://img.shields.io/badge/-Swagger%20%2F%20OpenAPI-85EA2D?style=flat-square&logo=swagger&logoColor=black" alt="Swagger / OpenAPI docs"/></td>
    <td>REST API documentation maintained in the root <code>openapi.json</code> file</td>
    <td><img src="https://img.shields.io/badge/-Available-22C55E?style=flat-square" alt="Available"/></td>
  </tr>
</table>

## Tech Stack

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

## Architecture

> [!IMPORTANT]
> The diagram shows the designed architecture. The Auth service APIs have been implemented and tested, the Project service APIs are in progress and untested, the Organization service is in progress, and the remaining services and integrations are under development.

```mermaid
flowchart LR
    Client["Next.js Frontend"]
    Gateway["API Gateway<br/>REST + GraphQL<br/>Swagger docs"]

    subgraph Relational["PostgreSQL services (Prisma)"]
        Auth["Auth"]
        Org["Organization"]
        Project["Project"]
        Task["Task"]
        Payment["Payment"]
    end

    subgraph Document["MongoDB services"]
        Chat["Chat"]
        Notification["Notification"]
    end

    subgraph AIStack["AI layer"]
        AI["AI Service"]
        LC["LangChain"]
        LG["LangGraph"]
        LLM["LLM providers"]
        MCP["MCP server / client"]
    end

    Media["Media Service<br/>(no database)"]

    ExtTools["External MCP tools<br/>and AI agents"]

    MQ{{"RabbitMQ"}}
    Redis[("Redis")]
    PG[("Neon PostgreSQL<br/>via Prisma")]
    Mongo[("MongoDB")]

    Client --> Gateway
    Gateway --> Relational
    Gateway --> Document
    Gateway --> Media
    Gateway --> AI

    Relational <--> MQ
    Document <--> MQ
    Media <--> MQ
    AI <--> MQ

    Gateway -.-> Redis
    Relational -.-> Redis
    Document -.-> Redis
    AI -.-> Redis

    Relational --> PG
    AI -->|"application data"| PG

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

| Service | Database | Responsibility |
| --- | --- | --- |
| **Gateway** | None (Redis for caching) | Single client-facing entry point; exposes REST (documented with Swagger / OpenAPI) and GraphQL, and routes requests to backend services |
| **Auth** | Neon PostgreSQL | Authentication and authorization (APIs implemented and tested) |
| **Organization** | Neon PostgreSQL | Organizations, workspaces, teams, memberships, and invitations (in progress) |
| **Project** | Neon PostgreSQL | Project management within organizations and workspaces (APIs in progress, not yet tested) |
| **Task** | Neon PostgreSQL | Task management, including assignment and tracking |
| **Payment** | Neon PostgreSQL | Payments and subscription management |
| **Media** | None | Media upload and management; stores no data in a database |
| **Chat** | MongoDB | Team communication |
| **Notification** | MongoDB | Delivery and management of notifications |
| **AI** | Neon PostgreSQL + MongoDB | LLM-powered assistance built on LangChain and LangGraph. Application data lives in PostgreSQL; LangGraph long-term memory lives in MongoDB. MCP support exposes Nexus capabilities as tools and connects to external ones |

Detailed APIs, events, and contracts will be documented as each service is implemented.

### API strategy

| Interface | Purpose |
| --- | --- |
| **REST + Swagger / OpenAPI** | Resource-oriented endpoints with interactive, auto-generated documentation |
| **GraphQL** | Typed, flexible queries across related data (for example organization → projects → tasks) |
| **MCP** | A standard protocol that lets LLM-based agents call Nexus tools and data in a controlled, permission-aware way |

All interfaces are planned to sit behind the Gateway and respect the same authentication and role-based access rules.

### REST API documentation

The REST API documentation for Nexus is available in the **[`openapi.json`](./openapi.json)** file located in the root directory of the repository.

This file contains the OpenAPI specification for the REST API endpoints and can be used with Swagger UI, Postman, or other OpenAPI-compatible tools.

### Database strategy

| Database | Used for | Why |
| --- | --- | --- |
| **Neon PostgreSQL** | All application data for Auth, Organization, Project, Task, Payment, and AI | Structured relationships, integrity, constraints, and transactional consistency |
| **MongoDB** | Chat data, notification data, and LangGraph long-term memory | Document-oriented storage suits these data shapes |

Prisma is the ORM for PostgreSQL. A service owns its data: other services reach it through the owning service's API or messaging contracts, never through direct database access.

## Project Structure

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
│   ├── gateway filters               # Gateway exception handling
│   ├── services exception filters    # Shared service exception handling
│   ├── media                         # Shared media functionality
│   ├── redis                         # Shared Redis integration
│   └── shared                        # DTOs, interfaces, types, contracts
└── openapi.json                      # REST API documentation
```

## Getting Started

> [!NOTE]
> Nexus is actively under development. The Auth service APIs have been implemented and tested, the Project service APIs are in progress and untested, the Organization service is in progress, and the remaining services and platform integrations are being developed.

Clone the repository and install the dependencies from the root directory:

```bash
git clone https://github.com/your-username/nexus.git
cd nexus
npm install
```

Individual services can be started using the commands listed in the [Development Commands](#development-commands) section. Prerequisites, environment variables, database configuration, and full setup instructions will be documented as the project progresses.

## Development Commands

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

Every service that uses Neon PostgreSQL maintains its own Prisma configuration and database schema. Chat and Notification use MongoDB, and Media uses no database, so none of them has a Prisma schema.

| Service | Migration | Generate Client |
| --- | --- | --- |
| **Auth** | `npm run auth:migrate` | `npm run auth:generate` |
| **Organization** | `npm run organization:migrate` | `npm run organization:generate` |
| **Project** | `npm run project:migrate` | `npm run project:generate` |
| **Task** | `npm run task:migrate` | `npm run task:generate` |
| **Payment** | `npm run payment:migrate` | `npm run payment:generate` |
| **AI** | `npm run ai:migrate` | `npm run ai:generate` |

- **Migration:** Creates and applies database migrations during development.
- **Generate:** Generates the Prisma Client based on the respective service's schema.

Each service's Prisma generator uses its own `output` path and its own database URL environment variable, so generated clients never overwrite each other.

All commands are executed from the root directory of the Nx monorepo.

## Roadmap

![Progress](https://img.shields.io/badge/progress-4%20of%2019%20milestones-38BDF8?style=for-the-badge)

- [x] Architecture and core feature planning
- [x] Database technology selection and domain database strategy
- [x] Auth service APIs implementation and testing
- [x] REST API OpenAPI documentation
- [ ] Organization service: schema design, APIs, and membership management *(in progress)*
- [ ] Project service: API implementation *(in progress)*
- [ ] Project service: API testing
- [ ] Database schema design for the remaining services
- [ ] Nx infrastructure and backend foundational setup
- [ ] Authentication integration with the API Gateway
- [ ] GraphQL API layer
- [ ] Task management
- [ ] RabbitMQ integration and inter-service communication
- [ ] Chat and notification infrastructure
- [ ] LLM, LangChain, and LangGraph integration
- [ ] MCP server and client integration
- [ ] Payment integration
- [ ] Frontend development and integration
- [ ] Testing, deployment, and production preparation

## Contributing

Feedback, discussion, and issues are welcome while the foundations are being built. A formal contribution workflow has not been established yet and will be added as the project matures.

## License

A license has not been selected yet. Until one is added, all rights are reserved by the project owner.

---

<div align="center">

<img src="https://readme-typing-svg.demolab.com?font=Fira+Code&size=14&duration=4000&pause=1500&color=94A3B8&center=true&vCenter=true&width=420&height=30&lines=Nexus+%C2%B7+Active+development;Built+by+Sujan+Bhandari" alt="Footer"/>

<img width="100%" src="https://capsule-render.vercel.app/api?type=waving&color=gradient&customColorList=12,17,24&height=110&section=footer" alt="Footer wave"/>

</div>
