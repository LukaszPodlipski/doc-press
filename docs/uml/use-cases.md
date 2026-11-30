# Use case diagram

Mermaid has no native use case diagram, so this one is drawn as a `flowchart`. Rectangles marked «aktor» are actors, rounded nodes are use cases, and the outer frame is the system boundary. Edges labelled «generalizacja» point from a role to the abstract actor "Użytkownik panelu" (panel user): the doctor, reviewer and admin inherit its use cases.

The backend checks the role on every panel action (FR9, NFR3). Only the admin creates accounts; there is no self-registration. The admin reviews articles the same way a reviewer does.

```mermaid
flowchart LR
    reader["«aktor»<br/>Czytelnik"]
    doctor["«aktor»<br/>Lekarz"]
    panel_user["«aktor»<br/>Użytkownik panelu"]
    reviewer["«aktor»<br/>Recenzent"]
    admin["«aktor»<br/>Admin"]

    subgraph system["doc-press"]
        direction TB

        subgraph public["Strona publiczna"]
            uc_read(["Czytaj opublikowany artykuł"])
            uc_filter(["Filtruj artykuły po kategorii i lekarzu"])
            uc_search(["Wyszukaj artykuł po słowie kluczowym"])
            uc_profile_view(["Przeglądaj profil lekarza z jego artykułami"])
        end

        subgraph writing["Pisanie artykułów"]
            uc_draft(["Twórz, edytuj i usuwaj własne szkice"])
            uc_submit(["Wyślij artykuł do recenzji"])
            uc_feedback(["Popraw odrzucony artykuł według komentarza"])
        end

        subgraph account["Konto"]
            uc_login(["Zaloguj się"])
            uc_own_profile(["Edytuj swój profil"])
        end

        subgraph reviewing["Recenzja"]
            uc_review(["Zatwierdź lub odrzuć artykuł z komentarzem"])
        end

        subgraph administration["Administracja"]
            uc_any_article(["Edytuj dowolny artykuł w każdym statusie"])
            uc_accounts(["Zakładaj i dezaktywuj konta lekarzy i recenzentów"])
            uc_doctor_data(["Edytuj tytuł, numer PWZ i specjalizacje lekarza"])
            uc_landing(["Edytuj stronę główną"])
        end
    end

    reader --- uc_read
    reader --- uc_filter
    reader --- uc_search
    reader --- uc_profile_view

    doctor --- uc_draft
    doctor --- uc_submit
    doctor --- uc_feedback

    doctor -->|«generalizacja»| panel_user
    reviewer -->|«generalizacja»| panel_user
    admin -->|«generalizacja»| panel_user
    panel_user --- uc_login
    panel_user --- uc_own_profile

    reviewer --- uc_review
    admin --- uc_review

    admin --- uc_any_article
    admin --- uc_accounts
    admin --- uc_doctor_data
    admin --- uc_landing
```
