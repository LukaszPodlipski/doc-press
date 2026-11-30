# Article state diagram

The article lifecycle from draft to publication. All transitions are defined in one place (`shared/utils/article-workflow.ts`) and executed in `article-workflow.service.ts`, so the backend enforces them regardless of the UI (NFR4).

Only the author submits an article, and a doctor has no reviewer permissions, so nobody approves their own text. A rejected article never goes back to `draft`: the doctor revises it as `rejected` and resubmits. Every reviewer decision is a new row in `reviews`; history is never overwritten. A published article cannot go back to review. The admin can edit its content (FR15), but the edit changes neither its status nor its slug.

```mermaid
stateDiagram-v2
    direction LR

    [*] --> draft: lekarz tworzy artykuł

    draft --> draft: lekarz edytuje
    draft --> [*]: lekarz usuwa szkic
    draft --> in_review: submit, lekarz-autor

    in_review --> published: approve, recenzent lub admin
    in_review --> rejected: reject z niepustym komentarzem, recenzent lub admin

    rejected --> rejected: lekarz poprawia według komentarza
    rejected --> in_review: submit, lekarz-autor

    published --> published: admin edytuje treść, status i slug bez zmian
```
