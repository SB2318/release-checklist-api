# Release Checklist API (Practice)

A GraphQL-powered backend for managing software releases and tracking release checklist progress.

The application allows developers to create releases, manage predefined checklist steps, update release information, and monitor release progress through automatically calculated statuses.

## Overview

A release consists of:

- Name (required)
- Release date and time (required)
- Additional information (optional)
- Checklist completion states
- Automatically calculated release status

### Release Status

The release status is derived from the completed checklist steps.

| Condition | Status |
|---|---|
| No completed steps | `planned` |
| At least one but not all steps completed | `ongoing` |
| All steps completed | `done` |

Users cannot manually modify the release status.

## Technology Stack

- Runtime: Node.js
- Language: TypeScript
- Framework: Express
- API: GraphQL with Apollo Server
- Database: PostgreSQL
- Database driver: node-postgres (`pg`)
- Validation: Zod
- Testing: Vitest and Supertest
- Containerization: Docker and Docker Compose

## Project Structure

```text
backend/
├── src/
│   ├── config/
│   ├── db/
│   ├── graphql/
│   ├── modules/
│   │   └── releases/
│   ├── shared/
│   ├── app.ts
│   └── server.ts
├── tests/
│   ├── unit/
│   └── integration/
├── Dockerfile
├── docker-compose.yaml
├── .env.example
└── package.json
```

## API

The application exposes a GraphQL API.

**Endpoint:** `POST /graphql`

### Queries

| Operation | Description |
|---|---|
| `releases` | Retrieve all releases |
| `release(id)` | Retrieve a specific release |

### Mutations

| Operation | Description |
|---|---|
| `createRelease` | Create a new release |
| `updateRelease` | Update additional information |
| `toggleStep` | Toggle a checklist step |
| `deleteRelease` | Delete a release |

### Health Check

`GET /health`

Returns the API health status.

## Database Schema

### releases

| Column | Type | Description |
|---|---|---|
| id | UUID | Primary key |
| name | VARCHAR(255) | Release name |
| release_date | TIMESTAMPTZ | Scheduled release date |
| additional_info | TEXT | Optional information |
| completed_steps | TEXT[] | IDs of completed checklist steps |
| created_at | TIMESTAMPTZ | Creation timestamp |
| updated_at | TIMESTAMPTZ | Last update timestamp |

Checklist definitions are maintained in application code and shared across all releases.

## Getting Started

### Prerequisites

- Node.js
- npm
- Docker and Docker Compose

### Local Setup

Clone the repository and navigate to the backend directory.

```bash
cd backend
npm install
```

Create your environment file:

```bash
cp .env.example .env
```

Configure the required environment variables.

### Environment Variables

```env
NODE_ENV=development
PORT=4000
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/release_checklist
DB_POOL_MAX=10
```

### Run with Docker

```bash
docker compose up --build
```

### Run Locally

```bash
npm run dev
```

The GraphQL API will be available at:

`http://localhost:4000/graphql`

Health check:

`http://localhost:4000/health`

## Testing

Run automated tests:

```bash
npm test
```

Run tests with coverage:

```bash
npm run test:coverage
```

Tests cover release status calculation, business logic, GraphQL operations and database interactions.

## Performance Testing

Load testing is performed using k6.

The performance evaluation compares the initial implementation with the optimized implementation under identical test conditions.

Metrics include:

- Concurrent virtual users
- Requests per second
- p95 response latency
- HTTP and GraphQL error rates
- Failed and dropped iterations

Actual benchmark results and optimization decisions will be documented after running the experiments.

## Design Decisions

1. **GraphQL:** Required by the assignment and provides a typed API through a single endpoint.
2. **PostgreSQL:** Provides persistent and reliable storage.
3. **Single-table model:** Checklist definitions are shared and do not need separate database records.
4. **Derived status:** Avoids inconsistent status values by calculating them from completed steps.
5. **Repository pattern:** Separates SQL operations from business logic.
6. **Connection pooling:** Reuses PostgreSQL connections and avoids opening a new connection for every request.
7. **Docker:** Makes local development and backend execution reproducible.
8. **No authentication:** The assignment explicitly specifies a single-user application without user management.
9. **No unnecessary LLM integration:** Release management does not require an LLM. Performance improvements will focus on application and database engineering.

## Deployment

The backend will be deployed as a Docker-based Node.js service.

The PostgreSQL database will be hosted separately.

Production URLs and deployment instructions will be added after deployment.
