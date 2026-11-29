# list recipes
default:
    @just --list

# services in Docker, app with hot reload at :3000
dev:
    docker compose up -d postgres rustfs
    pnpm db:migrate
    pnpm dev

# whole stack in Docker, as for grading (NFR8)
up:
    docker compose up --build

# stop the containers
down:
    docker compose down

# drop the data and start the whole stack again
reset:
    docker compose down -v
    docker compose up --build

# replace the database contents with demo data
seed:
    pnpm db:seed --reset

# lint, typecheck and unit/integration tests
check:
    pnpm lint
    pnpm typecheck
    pnpm test

# E2E tests against the running dev server; demo data is restored afterwards
e2e *args:
    #!/usr/bin/env bash
    set -uo pipefail
    BASE_URL=http://localhost:3000 pnpm exec playwright test {{args}}
    status=$?
    pnpm db:seed --reset
    exit $status
