# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Overview

Flint is a full-stack TypeScript application for team performance management and feedback. It uses:
- **Backend**: NestJS framework with TypeORM and PostgreSQL
- **Frontend**: React (via Parcel) with TypeScript
- **Infrastructure**: Redis for job queues (Bull), WebSockets via Socket.io
- **Integrations**: Slack, GitHub, Jira, Google OAuth, Microsoft OAuth, OpenAI

## Project Structure

The monorepo uses TypeScript path aliases configured in `tsconfig.json`:

- `backend/` - NestJS server application (~78k lines)
  - Organized into feature modules (e.g., `goals/`, `feedback/`, `reflections/`)
  - Each module typically contains: `*.entity.ts`, `*.service.ts`, `*.controller.ts`, `*.module.ts`
  - `migrations/` - TypeORM migrations (417+ files)
  - `main.ts` - Main API server entry point
  - `main-bedrock.ts` - Background job processor (Bedrock) entry point
- `web/` - React frontend application
  - Feature-based organization (e.g., `goals/`, `feedback/`, `1on1s/`)
  - `app/` - Core application setup and routing
  - Entry point: `web/index.html` → `web/index.tsx`
- `shared/` - Shared types and utilities used by both backend and frontend
- `client/` - Auto-generated API client TypeScript functions
- `client-gen/` - Code generator that creates `client/` from backend controllers
- `e2e/` - Playwright end-to-end tests

## Development Commands

### Initial Setup
```bash
# Install dependencies
npm install

# macOS: Install canvas dependencies (required)
brew install pkg-config cairo pango libpng jpeg giflib librsvg pixman

# Start Postgres
docker compose up -d db

# Initialize database schema
npm run db:init

# Start Redis
docker compose up -d redis

# Optional: Start BullBoard for queue monitoring
docker compose up -d bullboard
```

### Running the Application
```bash
# Build and watch frontend (serves to web_dist/)
npm run web

# Start backend API server (port 8080)
npm run backend

# Start Bedrock background worker
npm run bedrock

# Run both frontend and backend together
npm start
```

Access at: http://localhost:8080

Default credentials (created on first run): `admin` / `admin`

### Building for Production
```bash
# Full production build
npm run build

# Clean build artifacts
npm run build:clean
```

### Testing

#### Backend Unit Tests
```bash
# Initialize test database (first time)
npm run db:init:test

# Run backend in test mode
npm run backend:testing

# Run API tests (in separate terminal)
npm run backend:test

# Watch mode
npm run backend:test:watch
```

Backend tests use Jest and are named `*.test.ts`. The test database is `flint_testing`.

#### E2E Tests
```bash
# Install Playwright
npx playwright install chromium

# Run backend for E2E (uses flint_testing DB)
npm run backend:e2e

# Run tests
npx playwright test

# View results
npx playwright show-report
```

### Code Quality
```bash
# Lint all code
npm run lint

# Lint only changed files on current branch
npm run lint-branch

# Auto-fix linting issues
npm run lint:fix
npm run lint-branch:fix

# Format code
npm run format

# Type check
npm run typecheck
```

### Database Management
```bash
# Sync schema (development only)
npm run db:init

# Create new migration
npm run migration:create --name=MigrationName

# Generate migration from entity changes
npm run migration:generate --name=MigrationName

# Run migrations
npm run migration:run

# Revert last migration
npm run migration:revert

# Skip pending migrations (mark as run without executing)
npm run migration:skip
```

### Client Code Generation
```bash
# Regenerate TypeScript client from backend controllers
npm run client-gen
```

This scans `backend/**/*.controller.ts` files and generates corresponding client functions in `client/`.

## Architecture Overview

### Backend Architecture

The backend follows NestJS module architecture:

1. **Module Organization**: Each feature is a self-contained module (imported in `app.module.ts`)
   - Example: `goals/` contains `goal.entity.ts`, `goal-list.entity.ts`, `goals.service.ts`, `goals.controller.ts`, `goals.module.ts`

2. **Two Entry Points**:
   - `main.ts` - Full API server with HTTP, WebSockets, session handling, static file serving
   - `main-bedrock.ts` - Minimal application context for background jobs (imports `bedrock-app.module.ts`)
   - **Important**: `BedrockAppModule` intentionally does NOT import `SchedulerModule` to avoid removing scheduled jobs

3. **Key Patterns**:
   - **Entities**: TypeORM entities with decorators (`@Entity()`, `@Column()`, etc.)
   - **Services**: Business logic, injectable via `@Injectable()`
   - **Controllers**: REST endpoints with decorators (`@Controller()`, `@Get()`, `@Post()`, etc.)
   - **Guards**: `RolesGuard` for authorization, `@Roles()` decorator for access control
   - **Current User**: Use `@CurrentUser()` decorator to inject session user
   - **Tokens**: Most entities use string tokens as primary keys (e.g., `UserToken`, `OrganizationToken`)

4. **Database**:
   - PostgreSQL with TypeORM
   - Entities are in `**/*.entity.ts` files
   - Migrations in `backend/migrations/` (auto-run in production/staging)
   - Configuration in `backend/typeorm.config.ts` and `backend/config.ts`

5. **Job Queues**: Bull (Redis-backed) for async processing
   - Job definitions use `@InjectQueue()` decorator
   - Processors use `@Processor()` and `@Process()` decorators

6. **Configuration**:
   - Environment variables loaded from `.env` and `.env.local`
   - `backend/config.ts` manages config
   - Testing mode uses `{database}_testing` database

### Frontend Architecture

1. **React + TypeScript**: Function components with hooks
2. **Routing**: React Router v6 (`react-router-dom`)
3. **Styling**: Styled Components + Ant Design components
4. **API Communication**: Generated client functions from `client/` directory
5. **State Management**:
   - `swr` for data fetching
   - React Context for auth (`useAuth` hook)
6. **Build Tool**: Parcel for bundling and hot reload

### Shared Code

The `shared/` directory contains:
- Type definitions (interfaces starting with `I`, e.g., `IUser`, `IGoal`)
- Token types (branded strings, e.g., `UserToken`, `GoalToken`)
- Utility functions used by both frontend and backend
- Constants and enums

## Development Patterns

### Adding a New Feature

1. **Backend**:
   - Create module directory in `backend/` (e.g., `backend/new-feature/`)
   - Add entity (`new-feature.entity.ts`)
   - Add service (`new-feature.service.ts`)
   - Add controller (`new-feature.controller.ts`)
   - Add module (`new-feature.module.ts`)
   - Import module in `app.module.ts`
   - Generate migration: `npm run migration:generate --name=AddNewFeature`

2. **Frontend**:
   - Create directory in `web/` (e.g., `web/new-feature/`)
   - Add components, hooks, and types
   - Add route in `web/app/AppRoutes.tsx`

3. **Client Generation**:
   - Run `npm run client-gen` to generate API client from controller
   - Import generated client in frontend: `import { NewFeatureClient } from '@client/NewFeatureClient'`

4. **Shared Types**:
   - Add types to `shared/` if needed by both frontend and backend

### Testing a Single Test File

```bash
# Backend unit test
npm run backend:test -- path/to/file.test.ts

# E2E test
npx playwright test path/to/file.spec.ts
```

### Database Migrations

- **Development**: Use `npm run db:init` to sync schema directly
- **Production**: Always use migrations
- After entity changes, generate migration: `npm run migration:generate --name=DescriptiveName`
- Migrations auto-run on app start in production/staging

### Working with Slack/GitHub in Development

Both require ngrok or similar for OAuth callbacks:

**Slack Setup**:
1. Run `ngrok http 8080`
2. Configure Slack app redirect URL: `https://{ngrok-url}/api/slack/oauth/callback`
3. Set `SLACK_REDIRECT_URL` in `.env.local`
4. Restart backend

**GitHub Setup**:
1. Create GitHub App at https://github.com/organizations/flinteng/settings/apps
2. Configure ngrok: `https://{ngrok-url}/api/github/webhook`
3. Set post-install URL: `http://localhost:8080/api/github/install/new`
4. Enable "Pull requests" read access and subscribe to PR events

## Environment Variables

Create `.env.local` with:
```
GOOGLE_CLIENT_ID=...
GOOGLE_CLIENT_SECRET=...
SLACK_CLIENT_ID=...
SLACK_CLIENT_SECRET=...
SLACK_REDIRECT_URI=...
OPENAI_API_KEY=...
GITHUB_CLIENT_SECRET=...
SENDGRID_API_KEY=...
FLINT_INTERNAL_ORGANIZATION_TOKEN=...
```

Database config (`.env`):
```
POSTGRES_HOST=localhost
POSTGRES_USERNAME=postgres
POSTGRES_PASSWORD=postgres
POSTGRES_DATABASE=flint
REDIS_HOST=localhost
```

## Common Debugging

- **Postgres**: Access at `localhost:5432`, or use pgAdmin at `http://localhost:5050`
- **Redis/Bull queues**: BullBoard at `http://localhost:3000`
- **Backend logs**: Check console output from `npm run backend`
- **Type errors**: Run `npm run typecheck` to see all TypeScript errors
- **Test database**: Ensure `npm run db:init:test` was run if tests fail with DB errors

## Notes

- The backend serves the frontend from `web_dist/` in production
- Session management uses `express-session` with PostgreSQL storage
- WebSockets use Redis adapter for multi-server support
- Error reporting via Bugsnag (configured in `backend/errors/errors.ts`)
- Observability via Honeycomb (OpenTelemetry in `honeycomb.js`)
