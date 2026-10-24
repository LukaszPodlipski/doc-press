# doc-press

Blog medyczny, na którym treści piszą wyłącznie zweryfikowani lekarze, a każdy artykuł przed publikacją przechodzi recenzję. Projekt na laboratoria z Systemów zarządzania treścią.

## Stack

Nuxt 4 (SSR + panel SPA) · Nitro · PostgreSQL + Drizzle ORM · Zod · nuxt-auth-utils · Nuxt UI v4 + Tailwind v4 · Tiptap · Pinia · RustFS (S3) + @nuxt/image · Vitest + Playwright · ESLint + Prettier + Husky · Docker Compose · GitHub Actions

## Uruchomienie

Wymagania: Node.js 24 (`.nvmrc`), pnpm 10, Docker.

**Cały system jedną komendą:**

```bash
docker compose up --build
```

Aplikacja: http://localhost:3000, konsola RustFS: http://localhost:9001 (login `docpress` / `docpress-secret`).

**Tryb deweloperski:**

```bash
cp .env.example .env
pnpm install
docker compose up -d postgres rustfs
pnpm db:migrate
pnpm dev
```

## Komendy

| Komenda                       | Opis                                      |
| ----------------------------- | ----------------------------------------- |
| `pnpm dev`                    | serwer deweloperski                       |
| `pnpm build`                  | build produkcyjny                         |
| `pnpm lint` / `pnpm lint:fix` | ESLint + Prettier                         |
| `pnpm typecheck`              | sprawdzanie typów                         |
| `pnpm test`                   | testy jednostkowe i integracyjne (Vitest) |
| `pnpm test:e2e`               | testy E2E (Playwright)                    |
| `pnpm db:generate`            | nowa migracja z `server/db/schema.ts`     |
| `pnpm db:migrate`             | zastosowanie migracji                     |
| `pnpm db:studio`              | podgląd bazy (Drizzle Studio)             |

## Struktura

```
app/        strony, komponenty, layouty, store'y Pinia
server/
  api/      endpointy (cienkie handlery)
  services/ logika domenowa
  db/       schemat Drizzle, klient, migracje
  routes/   /media/... — pliki z S3
  utils/    narzędzia serwera (S3, autoryzacja)
shared/     schematy Zod, typy i narzędzia wspólne dla klienta i serwera
tests/      unit/, server/, nuxt/ (Vitest), e2e/ (Playwright)
docs/       diagramy UML i ERD (Mermaid)
```
