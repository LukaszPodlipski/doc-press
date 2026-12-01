# doc-press

A medical blog where only verified doctors write the content, and every article is reviewed before it is published. Lab project for the Content Management Systems course.

## Stack

Nuxt 4 (SSR) · Nitro · PostgreSQL + Drizzle ORM · Zod · nuxt-auth-utils · Nuxt UI v4 + Tailwind v4 · Tiptap · Pinia · RustFS (S3) + @nuxt/image · Vitest + Playwright · ESLint + Prettier + Husky · Docker Compose · GitHub Actions

## Getting started

Requirements: Node.js 24 (`.nvmrc`), pnpm 10, Docker.

**The whole system with one command:**

```bash
docker compose up --build
```

App: http://localhost:3000, RustFS console: http://localhost:9001 (login `docpress` / `docpress-secret`).

On first start the `seed` service fills the empty database with demo data. Demo accounts (password `Demo1234!`):

| Role     | Email                  |
| -------- | ---------------------- |
| admin    | `admin@demo.local`     |
| doctor   | `lekarz@demo.local`    |
| reviewer | `recenzent@demo.local` |

To start again from scratch: `docker compose down -v && docker compose up --build`.

**Development mode:**

```bash
cp .env.example .env
pnpm install
docker compose up -d postgres rustfs
pnpm db:migrate
pnpm db:seed
pnpm dev
```

**Optional: [just](https://github.com/casey/just)** (`brew install just`) wraps the common sequences:

| Recipe          | Description                                                       |
| --------------- | ----------------------------------------------------------------- |
| `just dev`      | Postgres and RustFS in Docker, migrations, dev server with reload |
| `just up`       | the whole stack in Docker (`docker compose up --build`)           |
| `just down`     | stop the containers                                               |
| `just reset`    | drop the data and start the whole stack again                     |
| `just seed`     | replace the database contents with demo data                      |
| `just check`    | lint, typecheck and Vitest                                        |
| `just e2e [..]` | Playwright against :3000, then restore the demo data              |

**Production:** one EC2 instance with the same stack behind Caddy, see [docs/deploy-aws.md](docs/deploy-aws.md).

## Commands

| Command                       | Description                              |
| ----------------------------- | ---------------------------------------- |
| `pnpm dev`                    | development server                       |
| `pnpm build`                  | production build                         |
| `pnpm lint` / `pnpm lint:fix` | ESLint + Prettier                        |
| `pnpm typecheck`              | type checking                            |
| `pnpm test`                   | unit and integration tests (Vitest)      |
| `pnpm test:e2e`               | E2E tests (Playwright)                   |
| `pnpm db:generate`            | new migration from `server/db/schema.ts` |
| `pnpm db:migrate`             | apply migrations                         |
| `pnpm db:seed [--reset]`      | demo data (dev and test only)            |
| `pnpm db:studio`              | browse the database (Drizzle Studio)     |

## Structure

```
app/        pages, components, layouts, Pinia stores
server/
  api/      endpoints (thin handlers)
  services/ domain logic
  db/       Drizzle schema, client, migrations
  routes/   /media/... — files from S3
  utils/    server utilities (S3, authorization)
shared/     Zod schemas, types and utilities shared by client and server
tests/      unit/, server/, nuxt/ (Vitest), e2e/ (Playwright)
docs/       UML and ERD diagrams (Mermaid), deployment guide
deploy/     production config: Caddyfile, .env template, EC2 user data
```
