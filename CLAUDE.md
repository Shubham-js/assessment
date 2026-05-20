# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Stack

| Layer    | Technology                        |
|----------|-----------------------------------|
| Frontend | Next.js 14 (App Router, TypeScript) |
| Backend  | NestJS 10 + TypeScript            |
| Database | PostgreSQL 16 via Prisma ORM      |
| Infra    | Docker Compose                    |

## Infrastructure

**Start all services:**
```
docker compose -f docker-compose.YML up -d
```

**Start only the database (for local dev without Docker for app code):**
```
docker compose -f docker-compose.YML up -d postgres
```

**Stop everything:**
```
docker compose -f docker-compose.YML down
```

### Database connection

| Setting  | Value           |
|----------|-----------------|
| Host     | localhost:5432  |
| User     | postgres        |
| Password | postgres        |
| Database | assessment_db   |

Copy `.env.example` to `.env` in `backend/` before running locally.

## Local Development (without Docker for app code)

### Backend
```bash
cd backend
npm install
npm run prisma:generate   # generate Prisma client after schema changes
npm run prisma:migrate    # apply migrations
npm run start:dev         # watch mode on port 3001
```

Run a single test:
```bash
npm run test -- --testPathPattern=<filename>
```

### Frontend
```bash
cd frontend
npm install
npm run dev               # dev server on port 3000
```

## Architecture

```
/
├── frontend/             # Next.js App Router
│   └── src/app/          # Route segments (page.tsx, layout.tsx per route)
├── backend/              # NestJS
│   ├── src/
│   │   ├── main.ts       # Bootstrap — global prefix /api, CORS enabled
│   │   └── app.module.ts # Root module; add feature modules here
│   └── prisma/
│       └── schema.prisma # Single source of truth for DB schema
└── docker-compose.YML    # postgres → backend → frontend (dependency order)
```

### Key conventions
- Backend API is prefixed `/api` (set in `main.ts`).
- NestJS feature modules live under `backend/src/<feature>/` and are imported into `AppModule`.
- Prisma migrations are run inside the backend container before the server starts; in local dev use `npm run prisma:migrate`.
- `DATABASE_URL` in Docker Compose uses the internal hostname `postgres`; locally it uses `localhost`.
