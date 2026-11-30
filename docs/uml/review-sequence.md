# Sequence diagram: article review

From submitting an article for review (FR2) to the reviewer's decision (FR3, FR4). The handler in `server/api` checks the role and validates input; `article-workflow.service.ts` runs the whole transition in one transaction (NFR6). The article row is locked (`SELECT … FOR UPDATE`), so two concurrent decisions cannot overwrite each other: the second one gets 409.

Every decision is a new row in `reviews`. Approval sets `published_at`; a rejection requires a non-empty comment, which the doctor then sees on the rejected article.

```mermaid
sequenceDiagram
    autonumber
    actor doctor as Lekarz
    actor reviewer as Recenzent
    participant panel as Panel (Nuxt)
    participant api as API (Nitro)
    participant workflow as ArticleWorkflowService
    participant db as PostgreSQL

    rect rgba(128, 128, 128, 0.08)
    Note over doctor, db: Wysłanie do recenzji
    doctor ->> panel: „Wyślij do recenzji”
    panel ->> api: POST /api/panel/articles/:id/submit
    api ->> api: requireRole(['doctor'])
    api ->> workflow: submitForReview(user, id)
    workflow ->> db: BEGIN, SELECT article FOR UPDATE
    workflow ->> workflow: autor = user? status draft lub rejected?
    alt cudzy artykuł
        workflow -->> api: 403
    else zły status
        workflow -->> api: 409
    else autor i status poprawne
        workflow ->> db: UPDATE articles SET status = 'in_review', COMMIT
        workflow -->> api: artykuł
    end
    api -->> panel: odpowiedź
    panel -->> doctor: toast, odświeżona lista
    end

    rect rgba(128, 128, 128, 0.08)
    Note over reviewer, db: Decyzja recenzenta
    reviewer ->> panel: otwiera artykuł z kolejki
    panel ->> api: GET /api/panel/reviews/:id
    api -->> panel: artykuł in_review z historią odrzuceń
    reviewer ->> panel: „Zatwierdź” lub „Odrzuć” z komentarzem
    panel ->> api: POST /api/panel/reviews/:id/decision
    api ->> api: requireRole(['reviewer', 'admin']), walidacja Zod
    alt odrzucenie bez komentarza
        api -->> panel: 422
    else komentarz poprawny
        api ->> workflow: reviewArticle(user, id, decision)
        workflow ->> db: BEGIN, SELECT article FOR UPDATE
        alt status inny niż in_review
            workflow -->> api: 409, artykuł już oceniony
        else approved
            workflow ->> db: UPDATE articles SET status = 'published', published_at = now()
            workflow ->> db: INSERT INTO reviews (decision = 'approved')
            workflow ->> db: COMMIT
            workflow -->> api: artykuł i recenzja
        else rejected
            workflow ->> db: UPDATE articles SET status = 'rejected'
            workflow ->> db: INSERT INTO reviews (decision = 'rejected', comment)
            workflow ->> db: COMMIT
            workflow -->> api: artykuł i recenzja
        end
        api -->> panel: odpowiedź
    end
    panel -->> reviewer: toast, powrót do kolejki
    end
```
