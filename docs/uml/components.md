# Component and deployment diagram

One Nuxt app rendered on the server (NFR1): the public pages and the `/panel` (with `noindex`). The backend is Nitro server routes in the same process; there is no separate API. The whole environment starts with one command, `docker compose up --build` (NFR8).

Files (profile photos) are stored in a private RustFS bucket, which is S3-compatible. The app talks to it only through the S3 API, and the browser gets files through the app's `/media/...` route, never directly from RustFS. RustFS replaced MinIO from the documentation because MinIO no longer publishes community Docker images.

Left off the diagram to keep it readable: Nitro plugins (`server/plugins`) apply database migrations and create the bucket on container start, and check on every session read that the account is still active. The `shared/` directory (Zod schemas, the workflow transition table) is used by both the pages and the server. The `seed` container also uploads demo photos to RustFS.

```mermaid
flowchart TB
    browser["Przeglądarka<br/>czytelnik, lekarz, recenzent, admin"]

    subgraph compose["Docker Compose"]
        direction TB

        subgraph app["Kontener app (Node, port 3000)"]
            direction TB

            subgraph nuxt["Nuxt 4 (SSR)"]
                public_pages["Strony publiczne<br/>/, /articles, /doctors"]
                panel_pages["Panel /panel/**<br/>Nuxt UI, edytor Tiptap"]
                middleware["Middleware auth.global.ts"]
            end

            subgraph nitro["Nitro (server/)"]
                api_public["server/api<br/>articles, doctors, categories, landing"]
                api_panel["server/api/panel<br/>requireRole + walidacja Zod"]
                api_auth["server/api/auth/login"]
                media_route["server/routes/media/[...key]"]
                services["server/services<br/>logika domeny i workflow"]
                db_layer["server/db<br/>Drizzle ORM"]
                s3_client["server/utils/s3.ts<br/>@aws-sdk/client-s3"]
            end
        end

        seed["Kontener seed<br/>dane demo przy pierwszym starcie"]
        postgres[("Kontener postgres<br/>PostgreSQL 17")]
        rustfs[("Kontener rustfs<br/>S3, bucket media")]
    end

    browser -->|HTTP, ciasteczko sesji| nuxt
    browser -->|GET /media/...| media_route

    panel_pages --> middleware
    public_pages -->|useFetch| api_public
    panel_pages -->|useFetch, $fetch| api_panel
    panel_pages --> api_auth

    api_public --> services
    api_panel --> services
    api_auth --> services
    services --> db_layer
    services --> s3_client
    media_route --> s3_client

    db_layer -->|SQL| postgres
    s3_client -->|API S3| rustfs
    seed -.->|pnpm db:seed --if-empty| postgres

```
