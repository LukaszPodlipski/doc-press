# Class diagram

Two diagrams: the domain model and the service layer. Entities show only domain fields; the full column list with types, keys and timestamps is in the [ERD](../erd.md). Class and field names follow the Drizzle schema (`server/db/schema.ts`): camelCase in code, snake_case in the database.

## Domain model

A doctor profile (`DoctorProfile`) exists only for accounts with the `doctor` role; the admin and reviewers have none. An article belongs to the doctor profile, not directly to the account. A review points to the reviewer's account, because the admin can review too. The home page (`LandingPage`) always has exactly one row.

```mermaid
classDiagram
    direction LR

    class User {
        email
        passwordHash
        firstName
        lastName
        role: Role
        avatarUrl
        isActive
    }
    class DoctorProfile {
        title
        pwzNumber
        bio
    }
    class DoctorSpecialization {
        name
        slug
    }
    class Article {
        title
        slug
        content: jsonb
        status: ArticleStatus
        publishedAt
    }
    class ArticleCategory {
        name
        slug
    }
    class ArticleTag {
        name
        slug
    }
    class Review {
        decision: ReviewDecision
        comment
        createdAt
    }
    class LandingPage {
        bannerUrl
        title
        description
    }

    class Role {
        <<enumeration>>
        admin
        doctor
        reviewer
    }
    class ArticleStatus {
        <<enumeration>>
        draft
        in_review
        rejected
        published
    }
    class ReviewDecision {
        <<enumeration>>
        approved
        rejected
    }

    User "1" -- "0..1" DoctorProfile : ma profil
    DoctorProfile "*" -- "*" DoctorSpecialization : specjalizacje
    DoctorProfile "1" -- "*" Article : pisze
    ArticleCategory "1" -- "*" Article : zawiera
    Article "*" -- "*" ArticleTag : tagi
    Article "1" *-- "*" Review : historia decyzji
    User "1" -- "*" Review : recenzuje

    User ..> Role
    Article ..> ArticleStatus
    Review ..> ReviewDecision
```

## Services

Handlers in `server/api` are thin: they check the role (`requireRole`), validate input with a Zod schema and call a service (NFR6). Services hold the domain logic and are the only layer that uses Drizzle. Status transitions live only in `ArticleWorkflowService`; the transition table in `shared/utils/article-workflow.ts` is shared with the UI, which uses it to show the available actions.

```mermaid
classDiagram
    direction TB

    class ArticleWorkflow {
        <<shared/utils>>
        canPerform(role, action)
        nextStatus(status, action)
        availableActions(role, status)
        isEditable(status)
    }
    class ArticleWorkflowService {
        <<service>>
        submitForReview(actor, articleId)
        reviewArticle(actor, articleId, decision)
    }
    class ArticleService {
        <<service>>
        listOwnArticles(actor)
        listAllArticles()
        getOwnArticle(actor, id)
        createDraft(actor, input)
        updateDraft(actor, id, input)
        updateAnyArticle(id, input)
        deleteDraft(actor, id)
        lockArticle(tx, id)
        lockOwnArticle(tx, actor, id)
    }
    class ReviewService {
        <<service>>
        listReviewQueue()
        listOwnReviews(reviewerId)
        getArticleForReview(id)
    }
    class AuthService {
        <<service>>
        authenticate(credentials)
        findActiveUser(id)
    }
    class UserService {
        <<service>>
        listUsers()
        createUser(input)
        setUserActive(actor, id, isActive)
        listSpecializations()
    }
    class ProfileService {
        <<service>>
        getUserProfile(userId)
        updateOwnProfile(user, input)
        updateUserProfile(userId, input)
        replaceAvatar(userId, file)
        removeAvatar(userId)
    }
    class DoctorProfileService {
        <<service>>
        updateDoctorProfile(userId, input)
    }
    class MediaService {
        <<service>>
        storeAvatar(file)
        deleteMedia(url)
    }
    class PublicService {
        <<service>>
        listPublishedArticles(query)
        getPublishedArticle(slug)
        listPublicCategories()
        listPublicDoctors()
        getPublicDoctor(id)
    }
    class LandingService {
        <<service>>
        getLandingPage()
        updateLandingPage(input)
    }
    class TaxonomyService {
        <<service>>
        listTaxonomy()
    }
    class requireRole {
        <<server/utils>>
        requireRole(event, roles)
    }

    ArticleWorkflowService ..> ArticleWorkflow : przejścia statusów
    ArticleWorkflowService ..> ArticleService : blokada artykułu
    ReviewService ..> ArticleService : szczegóły artykułu
    ProfileService ..> DoctorProfileService : dane lekarza
    ProfileService ..> MediaService : zdjęcia
    requireRole ..> AuthService : aktywne konto
```
