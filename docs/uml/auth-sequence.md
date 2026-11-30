# Sequence diagram: login and access control

Login, session and role checks (FR9, NFR2, NFR3). Passwords are compared against the hash with `verifyPassword` from nuxt-auth-utils. The session lives in an encrypted cookie for 8 hours. There is no self-registration; the admin creates accounts.

Access is checked on two levels. The `auth.global.ts` middleware only redirects in the UI (no session → `/login`, wrong role → the role's home page). The real protection is `requireRole` in every panel endpoint: it loads the user from the database on each request, so a deactivated account loses access immediately, even with a valid cookie (FR7).

```mermaid
sequenceDiagram
    autonumber
    actor user as Użytkownik
    participant app as Nuxt (SSR i przeglądarka)
    participant api as API (Nitro)
    participant auth as AuthService
    participant db as PostgreSQL

    rect rgba(128, 128, 128, 0.08)
    Note over user, db: Logowanie
    user ->> app: e-mail i hasło na /login
    app ->> app: walidacja Zod (loginSchema)
    app ->> api: POST /api/auth/login
    api ->> auth: authenticate(email, password)
    auth ->> db: SELECT user WHERE email
    alt brak konta lub złe hasło
        auth -->> api: 401 (ten sam komunikat w obu przypadkach)
    else konto dezaktywowane
        auth -->> api: 403
    else dane poprawne, konto aktywne
        auth -->> api: dane użytkownika
        api ->> api: replaceUserSession, zaszyfrowane ciasteczko (8 h)
    end
    api -->> app: odpowiedź
    app -->> user: panel swojej roli albo adres z ?redirect
    end

    rect rgba(128, 128, 128, 0.08)
    Note over user, db: Wejście na stronę panelu
    user ->> app: GET /panel/...
    app ->> app: middleware auth.global.ts
    alt brak sesji
        app -->> user: przekierowanie na /login?redirect=...
    else rola spoza meta.roles strony
        app -->> user: przekierowanie na stronę startową roli
    else sesja i rola poprawne
        app ->> api: pobranie danych strony
    end
    end

    rect rgba(128, 128, 128, 0.08)
    Note over api, db: Każde żądanie do /api/panel
    api ->> api: requireUserSession
    alt brak sesji
        api -->> app: 401
    else sesja istnieje
        api ->> auth: findActiveUser(session.user.id)
        auth ->> db: SELECT user WHERE id
        alt konto usunięte lub dezaktywowane
            api ->> api: clearUserSession
            api -->> app: 401
        else rola spoza listy endpointu
            api -->> app: 403
        else konto aktywne, rola dozwolona
            api ->> api: handler → serwis
            api -->> app: dane
        end
    end
    end
```
