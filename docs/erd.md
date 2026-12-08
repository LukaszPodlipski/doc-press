# Diagram ERD

```mermaid
erDiagram
    USERS ||--o| DOCTOR_PROFILES : "ma profil"
    DOCTOR_PROFILES ||--o{ DOCTOR_PROFILE_SPECIALIZATIONS : "ma specjalizacje"
    DOCTOR_SPECIALIZATIONS ||--o{ DOCTOR_PROFILE_SPECIALIZATIONS : "przypisana"
    DOCTOR_PROFILES ||--o{ ARTICLES : "pisze"
    ARTICLE_CATEGORIES ||--o{ ARTICLES : "zawiera"
    ARTICLES ||--o{ ARTICLE_TAG_LINKS : "oznaczony"
    ARTICLE_TAGS ||--o{ ARTICLE_TAG_LINKS : "przypisany"
    ARTICLES ||--o{ REVIEWS : "ma historię"
    USERS ||--o{ REVIEWS : "recenzuje"

    USERS {
        uuid id PK
        text email UK
        text password_hash
        text first_name
        text last_name
        enum role "admin / doctor / reviewer"
        text avatar_url "nullable"
        boolean is_active
        timestamptz created_at
        timestamptz deleted_at "nullable"
    }
    DOCTOR_PROFILES {
        uuid id PK
        uuid user_id FK,UK
        text title "nullable"
        text pwz_number UK
        text bio "nullable"
    }
    DOCTOR_SPECIALIZATIONS {
        uuid id PK
        text name UK
        text slug UK
    }
    DOCTOR_PROFILE_SPECIALIZATIONS {
        uuid doctor_profile_id PK,FK
        uuid specialization_id PK,FK
    }
    ARTICLE_CATEGORIES {
        uuid id PK
        text name
        text slug UK
    }
    ARTICLE_TAGS {
        uuid id PK
        text name
        text slug UK
    }
    ARTICLES {
        uuid id PK
        uuid doctor_id FK
        uuid category_id FK
        text title
        text slug UK
        jsonb content "Tiptap JSON"
        enum status "draft / in_review / rejected / published"
        timestamptz created_at
        timestamptz updated_at
        timestamptz published_at "nullable"
    }
    ARTICLE_TAG_LINKS {
        uuid article_id PK,FK
        uuid tag_id PK,FK
    }
    REVIEWS {
        uuid id PK
        uuid article_id FK
        uuid reviewer_id FK
        enum decision "approved / rejected"
        text comment "wymagany przy rejected"
        timestamptz created_at
    }
    LANDING_PAGE {
        uuid id PK
        text banner_url "nullable"
        text title
        text description
        timestamptz updated_at
    }
```
