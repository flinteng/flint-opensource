# Flint Developer Guides

This directory contains comprehensive guides for common development tasks in the Flint codebase. Each guide is self-contained and includes step-by-step instructions, code examples, and best practices.

## Getting Started

New to Flint? Start with the main [CLAUDE.md](../CLAUDE.md) for project setup and architecture overview.

## Available Guides

### Frontend Development

- **[Adding Pages](./adding-pages.md)**
  Learn how to add new authenticated and public pages, configure routing, and use role-based route guards.

- **[Adding Components](./adding-components.md)**
  Create reusable React components with proper styling, layout patterns, and Ant Design integration.

### Backend Development

- **[Adding Entities](./adding-entities.md)**
  Complete workflow for creating new database entities: shared types → TypeORM entity → service → controller → module registration.

- **[Exposing APIs](./exposing-apis.md)**
  Create REST API endpoints with NestJS controllers and automatically generate TypeScript client functions.

- **[Database Migrations](./database-migrations.md)**
  Create, run, and manage TypeORM migrations for schema changes.

### Features & Configuration

- **[Adding Feature Flags](./adding-feature-flags.md)**
  Implement feature flags for gradual rollouts and A/B testing across frontend and backend.

- **[Authentication & Authorization](./authentication-authorization.md)**
  Secure endpoints and pages with role-based access control, guards, and decorators.

### Real-time & Background Processing

- **[WebSocket Events](./websocket-events.md)**
  Implement real-time updates using Socket.io for collaborative features.

- **[Background Jobs](./background-jobs.md)**
  Create asynchronous tasks with Bull queues for scheduled operations and heavy processing.

### Integrations

- **[Adding Integrations](./adding-integrations.md)**
  Integrate third-party services with OAuth authentication and webhook handling (Slack, GitHub, etc.).

## Quick Navigation by Task

| I want to... | Guide to read |
|--------------|---------------|
| Add a new authenticated page | [Adding Pages](./adding-pages.md) |
| Create a reusable UI component | [Adding Components](./adding-components.md) |
| Add a new database table | [Adding Entities](./adding-entities.md) |
| Create a new API endpoint | [Exposing APIs](./exposing-apis.md) |
| Change the database schema | [Database Migrations](./database-migrations.md) |
| Add an on/off feature toggle | [Adding Feature Flags](./adding-feature-flags.md) |
| Protect an endpoint by role | [Authentication & Authorization](./authentication-authorization.md) |
| Add real-time notifications | [WebSocket Events](./websocket-events.md) |
| Schedule background tasks | [Background Jobs](./background-jobs.md) |
| Connect to a third-party API | [Adding Integrations](./adding-integrations.md) |

## Contributing to Guides

When you discover new patterns or best practices:
1. Update the relevant guide with your findings
2. Add examples from real code you've written
3. Include any gotchas or pitfalls you encountered

## Getting Help

- Check [CLAUDE.md](../CLAUDE.md) for development commands and architecture
- Review existing code in the relevant module for patterns
- Ask in the team chat if something is unclear
