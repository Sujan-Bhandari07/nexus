<div align="center">

# Nexus

**An AI-powered operating system for teams and organizations.**

![Status](https://img.shields.io/badge/status-planning-orange)
![Nx](https://img.shields.io/badge/monorepo-Nx-143055?logo=nx&logoColor=white)
![NestJS](https://img.shields.io/badge/backend-NestJS-E0234E?logo=nestjs&logoColor=white)
![Next.js](https://img.shields.io/badge/frontend-Next.js-000000?logo=nextdotjs&logoColor=white)
![TypeScript](https://img.shields.io/badge/language-TypeScript-3178C6?logo=typescript&logoColor=white)

</div>

> [!IMPORTANT]
> **Nexus is in the planning stage.** Features described here are planned, not implemented. The architecture and technology stack are subject to change as the project evolves.

---

## 📖 Introduction

Nexus is intended to be a single platform where organizations manage their structure, people, projects, and subscriptions, with AI assistance built in over time.

The long-term vision is an intelligent operating system for teams, not just another project management tool.

## 🎯 The Problem

Teams often run on a patchwork of disconnected tools: one for projects, another for membership and access, another for billing, and little shared context between them. This creates friction in several places:

- Organizational structure, permissions, and projects live in separate systems.
- Admins have no single view of how teams and resources are used.
- Repetitive operational work stays manual.
- Subscription limits and feature access are hard to tie back to how an organization actually works.

Nexus aims to bring these concerns into one coherent platform with a consistent access model.

## ✨ Planned Features

> All items below are planned and may change during development.

| Area | Planned capabilities |
|---|---|
| **Platform Administration** (Super Admin) | Manage registered organizations, monitor platform activity and usage, configure subscription plans and billing, platform-level analytics |
| **Organizations** | Registration and management, owners and administrators, membership and invitations, role-based access control (RBAC), organization-specific settings |
| **Workspaces** | Multiple workspaces per organization, workspace membership and permissions, workspace-level collaboration and resource management |
| **Projects** | Project creation and management, team member assignment, tasks and workflows, progress tracking, project-level permissions |
| **Subscription & Billing** | Subscription plans, organization-based subscriptions, lifecycle management, payment and billing management, usage limits and feature access by plan |
| **AI Capabilities** | Team productivity assistance, project and task assistance, workflow automation, organization-level insights, agents for repetitive operations |

## 🏛️ Platform Hierarchy

Nexus is planned around a layered structure, with permissions and subscription limits applying at each level:

```text
Platform (Super Admin)
└── Organization
    ├── Members & Roles (RBAC)
    ├── Subscription
    └── Workspace
        └── Project
            └── Tasks & Workflows
```

| Level | Role in the platform |
|---|---|
| Platform | Oversees all organizations, plans, and platform-wide usage |
| Organization | The tenant: owns members, roles, settings, and a subscription |
| Workspace | A collaboration space within an organization |
| Project | A unit of work with its own members, tasks, and permissions |

## 🧰 Technology Stack

| Technology | Purpose |
|---|---|
| [Nx](https://nx.dev) | Monorepo management |
| [NestJS](https://nestjs.com) | Backend development |
| [Next.js](https://nextjs.org) | Frontend development |
| [TypeScript](https://www.typescriptlang.org) | Primary programming language |

Additional technologies will be introduced as architecture and development progress, and this section will be updated to match. Nothing beyond the table above is confirmed.

## 🏗️ Architecture

Nexus is being developed as an **Nx monorepo**. The initial organization separates frontend applications, backend applications, and shared libraries.

Benefits of this approach:

- **Centralized codebase:** one repository for all applications and libraries.
- **Shared libraries and types:** frontend and backend can reuse the same TypeScript types and utilities.
- **Consistent tooling:** linting, testing, and builds are configured in one place.
- **Independent application development:** each app can be developed, built, and tested on its own.
- **Maintainability and scalability:** Nx's project graph helps keep dependencies explicit as the codebase grows.

No application or service is claimed to be complete. This describes the intended direction.

### Planned Monorepo Structure

The layout below is illustrative and may change.

```text
nexus/
├── apps/
│   ├── web/        # Next.js frontend
│   └── api/        # NestJS backend
├── libs/
│   └── shared/     # Shared types and utilities
├── nx.json
├── package.json
└── README.md
```

## 🗺️ Roadmap

The roadmap is a working plan and will be refined as the project progresses.

- [ ] **Phase 0: Planning.** Define scope, domain model, and architecture.
- [ ] **Phase 1: Foundation.** Monorepo setup, shared tooling, base frontend and backend applications.
- [ ] **Phase 2: Organizations & Access.** Organization registration, membership, invitations, and RBAC.
- [ ] **Phase 3: Workspaces & Projects.** Workspace management, projects, tasks, and project-level permissions.
- [ ] **Phase 4: Subscriptions & Billing.** Plans, organization subscriptions, usage limits, and billing.
- [ ] **Phase 5: Platform Administration.** Super Admin tooling, usage monitoring, and analytics.
- [ ] **Phase 6: AI Capabilities.** Productivity assistance, workflow automation, insights, and agents.

## 🚀 Getting Started

Setup instructions will be added as development progresses. There is nothing to install or run yet.

## 🤝 Contributing

Nexus is at an early stage, and ideas and feedback are welcome. For now, the most useful contributions are:

- Opening an issue to discuss scope, architecture, or the roadmap.
- Suggesting improvements to this document.

Detailed contribution guidelines will be added once the foundation is in place.

## 🔄 Technology Stack Updates

The stack above reflects the current foundation only. When new technologies (for example, databases, authentication, billing providers, or AI tooling) are adopted, they will be added to this README along with their purpose.

## 📄 License

The license for Nexus has not been decided yet. A license will be added to the repository and referenced here once it is chosen.