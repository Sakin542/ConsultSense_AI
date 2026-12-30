# ConsultSense AI — Database Schema

MySQL 8.4 (Docker, `127.0.0.1:3307`), `utf8mb4_unicode_ci`, managed by Laravel migrations in `backend/database/migrations`.

- 19 Eloquent models.
- 28 tables, including Laravel's sessions, cache, jobs and tokens tables.
- 31 foreign keys and 8 `CHECK` constraints.

## 1. Overview

```text
Identity        users ── roles
Consultations   consultation_categories ── consultations ── consultation_questions
Feedback        comments ── comment_replies
AI processing   ai_analyses ── sentiment_results / emotion_results
Tagging         topics ⟷ comments (comment_topic)   keywords ⟷ comments (comment_keyword)
Outcomes        suggestions
Trust & safety  moderations, reports, audit_logs
Messaging       notifications (Laravel database notifications)
```

Design principles:

- **Normalised.** Statuses and labels are short strings backed by PHP enums (`app/Enums`), not MySQL `ENUM`s, so new values need no table rebuild.
- **History is never lost.**
  - Consultations, comments and replies are soft-deleted.
  - Foreign keys from AI results, moderations and reports use `RESTRICT`, so moderated or analysed content can't be hard-deleted.
  - Audit logs are immutable.
- **The database enforces integrity, not only the application.** It rejects:
  - foreign keys that point nowhere;
  - duplicate tags;
  - confidence scores outside 0–1;
  - an end date before the start date;
  - moderations and reports that don't target exactly one piece of content.
- **Privacy.** `comments.user_id` always stores the real author, for moderation and abuse handling. `is_anonymous` only controls public display: API resources must hide the author when it's true.

## 2. Entity relationship diagram

```mermaid
erDiagram
    roles ||--o{ users : "has"
    users ||--o{ consultations : "creates"
    consultation_categories ||--o{ consultations : "groups"
    consultations ||--o{ consultation_questions : "asks"
    consultations ||--o{ comments : "receives"
    users ||--o{ comments : "writes"
    comments ||--o{ comments : "follow-up"
    comments ||--o{ comment_replies : "discussed in"
    comment_replies ||--o{ comment_replies : "threaded"
    users ||--o{ comment_replies : "writes"
    comments ||--o{ ai_analyses : "processed by"
    ai_analyses ||--o{ sentiment_results : "produces"
    ai_analyses ||--o{ emotion_results : "produces"
    comments ||--o{ sentiment_results : "has"
    comments ||--o{ emotion_results : "has"
    comments ||--o{ comment_topic : ""
    topics ||--o{ comment_topic : ""
    comments ||--o{ comment_keyword : ""
    keywords ||--o{ comment_keyword : ""
    consultations ||--o{ suggestions : "collects"
    comments |o--o{ suggestions : "source of"
    users |o--o{ suggestions : "submits"
    comments |o--o{ moderations : "target"
    comment_replies |o--o{ moderations : "target"
    users |o--o{ moderations : "moderates"
    users ||--o{ reports : "submits"
    users |o--o{ reports : "reviews"
    consultations |o--o{ reports : "target"
    comments |o--o{ reports : "target"
    comment_replies |o--o{ reports : "target"
    users ||--o{ notifications : "receives"
    users |o--o{ audit_logs : "performs"

    users { bigint id PK
        bigint role_id FK
        string email UK
        string status
        timestamp email_verified_at }
    consultations { bigint id PK
        bigint consultation_category_id FK
        bigint created_by FK
        string slug UK
        string status
        string visibility
        datetime start_date
        datetime end_date }
    comments { bigint id PK
        bigint consultation_id FK
        bigint user_id FK
        bigint parent_comment_id FK
        text content
        string status
        bool is_anonymous }
    ai_analyses { bigint id PK
        bigint comment_id FK
        string analysis_type
        string status
        char input_hash
        json result_metadata }
    moderations { bigint id PK
        bigint comment_id FK
        bigint comment_reply_id FK
        bigint moderator_id FK
        string action
        string moderation_source
        string status }
    reports { bigint id PK
        bigint user_id FK
        bigint consultation_id FK
        bigint comment_id FK
        bigint comment_reply_id FK
        string status }
```

## 3. Models and tables

PK = primary key, FK = foreign key, UK = unique. "On delete" is what happens to the child row when the parent row is hard-deleted.

### A. Authentication and users

| Model | Table | Key columns | Notes |
| --- | --- | --- | --- |
| `User` | `users` | `role_id` FK → roles (restrict), `email` UK, `phone`, `profile_image`, `status` (`active` / `suspended` / `deactivated`, indexed), `last_login_at` | From STEP 04, extended. Only `active` users can log in. `password` and `remember_token` are hidden; `role_id`, `status` and verification are never mass-assignable. |
| `Role` | `roles` | `name` UK (the slug: `admin`, `user`), `label`, `description` | From STEP 04, unchanged. One role per user (`users.role_id`). Permissions live in `App\Enums\UserRole::permissions()`. To add Moderator/Analyst, add an enum case and insert a row in a new migration. |

### B. Consultations

| Model | Table | Key columns | On delete |
| --- | --- | --- | --- |
| `ConsultationCategory` | `consultation_categories` | `name` UK, `slug` UK, `status` (`active` / `inactive`) | — |
| `Consultation` | `consultations` | `slug` UK, `consultation_category_id` FK, `created_by` FK → users, `start_date`, `end_date`, `status` (`draft` / `published` / `closed` / `archived`), `visibility` (`public` / `registered` / `private`), soft deletes | category: restrict, creator: restrict |
| `ConsultationQuestion` | `consultation_questions` | `consultation_id` FK, `question_type` (`text` / `textarea` / `single_choice` / `multiple_choice` / `rating` / `yes_no`), `options` JSON, `is_required`, `display_order`, `status` | consultation: **cascade** |

`CHECK consultations_dates_check`: `end_date >= start_date` (when both are set).

### C. Feedback and discussion

| Model | Table | Key columns | On delete |
| --- | --- | --- | --- |
| `Comment` | `comments` | `consultation_id` FK, `user_id` FK, `parent_comment_id` FK (self), `content`, `language` (`en`, `bn`…), `status` (`pending` / `approved` / `rejected` / `hidden`), `is_anonymous`, `submitted_at`, soft deletes | consultation & user: restrict, parent: set null |
| `CommentReply` | `comment_replies` | `comment_id` FK, `user_id` FK, `parent_reply_id` FK (self), `content`, `status`, soft deletes | comment & user: restrict, parent: set null |

Conversation threads use `comment_replies`, threaded through `parent_reply_id`. `comments.parent_comment_id` links follow-up submissions, such as a citizen amending their feedback.

### D. AI sentiment and emotion

| Model | Table | Key columns | On delete |
| --- | --- | --- | --- |
| `AIAnalysis` | `ai_analyses` | `comment_id` FK, `analysis_type` (`sentiment` / `emotion` / `topic_extraction` / `keyword_extraction` / `suggestion_detection` / `full_analysis`), `status` (`pending` / `processing` / `completed` / `failed`), `model_name`, `model_version`, `language`, `input_hash` (SHA-256, indexed), `request_metadata` JSON, `result_metadata` JSON, `error_message`, `started_at`, `completed_at`, `processing_time_ms` | comment: restrict |
| `SentimentResult` | `sentiment_results` | `comment_id` FK, `ai_analysis_id` FK, `sentiment_label` (`positive` / `negative` / `neutral`), `confidence_score` DECIMAL(5,4), `model_name`, `analyzed_at` | comment: restrict, analysis: set null |
| `EmotionResult` | `emotion_results` | same shape; `emotion_label` (`satisfaction` / `frustration` / `concern` / `anger` / `hope` / `sadness`); several per comment; unique (`ai_analysis_id`, `emotion_label`) | comment: restrict, analysis: set null |

`CHECK`: `confidence_score` between 0 and 1 on both result tables.

### E. Topics and keywords

| Model | Table | Key columns | On delete |
| --- | --- | --- | --- |
| `Topic` | `topics` | `name`, `slug` UK, `description`, `source` (`ai` / `manual`) | — |
| `Keyword` | `keywords` | `keyword`, `normalized_keyword` (set automatically: lower-case, trimmed), `language`, `source`; unique (`normalized_keyword`, `language`) | — |
| `CommentTopic` (pivot) | `comment_topic` | `comment_id` FK, `topic_id` FK, `confidence_score`, `source`; unique (`comment_id`, `topic_id`) | both: cascade |
| `CommentKeyword` (pivot) | `comment_keyword` | `comment_id` FK, `keyword_id` FK, `relevance_score`, `source`; unique (`comment_id`, `keyword_id`) | both: cascade |

Pivot scores are checked (`NULL` or 0–1). Use them as `$comment->topics` / `$topic->comments`, with scores in `->pivot`.

### F. Suggestions

| Model | Table | Key columns | On delete |
| --- | --- | --- | --- |
| `Suggestion` | `suggestions` | `consultation_id` FK, `comment_id` FK (nullable), `user_id` FK (nullable), `title`, `content`, `source` (`citizen` / `ai_detected` / `admin`), `status` (`pending` / `reviewed` / `accepted` / `rejected`), `confidence_score` (0–1) | consultation: restrict, comment & user: set null |

AI-detected suggestions have no `user_id`. Check `isAiDetected()` before display, so they're never presented as something a citizen wrote.

### G. Moderation and notifications

| Model | Table | Key columns | On delete |
| --- | --- | --- | --- |
| `Moderation` | `moderations` | `comment_id` FK or `comment_reply_id` FK (exactly one), `moderator_id` FK → users, `action` (`approve` / `reject` / `hide` / `restore` / `flag`), `reason`, `moderation_source` (`ai` / `human`), `status` (`pending_review` / `confirmed` / `dismissed`), `reviewed_at` | targets: **restrict**, moderator: set null |
| `Notification` | `notifications` | Laravel's standard table: `id` UUID, `type`, `notifiable_type` / `notifiable_id`, `data` JSON (`title`, `message`, …), `read_at` | — |

`Notification` extends Laravel's `DatabaseNotification`, and `User::notifications()` returns it. That means `$user->notify(new SomethingHappened)` with the `database` channel stores these rows, with no duplicate table. `title` and `message` come from `data`, and `read()` / `unread()` / `markAsRead()` are inherited.

### H. Audit and reports

| Model | Table | Key columns | On delete |
| --- | --- | --- | --- |
| `AuditLog` | `audit_logs` | `user_id` FK (nullable), `action` (e.g. `consultation.published`), `entity_type` / `entity_id` (polymorphic, indexed), `description`, `old_values` JSON, `new_values` JSON, `ip_address`, `user_agent` | user: set null |
| `Report` | `reports` | `user_id` FK (reporter), exactly one of `consultation_id` / `comment_id` / `comment_reply_id`, `reason` (`spam` / `abusive` / `hate_speech` / `misinformation` / `off_topic` / `personal_information` / `other`), `description`, `status` (`pending` / `under_review` / `resolved` / `dismissed`), `reviewed_by` FK, `reviewed_at`, `resolution_note` | reporter & targets: restrict, reviewer: set null |

Write audit entries with `App\Services\AuditLogger::log()`. It records the user, IP address and user agent, and strips `password`, `token`, `remember_token`, `api_key` and `secret` at any depth. `AuditLog` throws if anyone tries to update or delete an entry.

### I. Participation and AI additions

| Table | Holds |
| --- | --- |
| consultation_documents | Uploaded files, on the private disk |
| saved_consultations | What each user follows |
| question_responses | One answer per user and question |
| comment_insights | The current AI result of a comment, one row each, for filters and dashboards |
| ai_feedback | Every human check: the predicted and the corrected label. Training data |
| citizen_questions | Questions found in comments, with the official answer |
| ai_reports | Report drafts and approved reports |
| ai_alerts | Alerts. `fingerprint` is unique, so the same event is raised once |
| consultation_outcomes | The decision and, as JSON, each policy change with its reason |

New columns: `consultations.organization`, `summary`, `policy_text`, `image`; `users.stakeholder_type`, `district`; `comments.consented_at`; `comment_replies.is_official`.

## 4. Workflows

### AI analysis data flow

```mermaid
sequenceDiagram
    participant API as Laravel API
    participant Q as Redis queue
    participant AI as FastAPI service (STEP 08)
    participant DB as MySQL
    API->>DB: comment saved (status=pending)
    API->>DB: ai_analyses row (pending, input_hash)
    API->>Q: dispatch analysis job
    Q->>AI: job picked up (Horizon worker)
    AI-->>API: labels + confidences + model/version
    API->>DB: ai_analyses → completed (timings, result_metadata)
    API->>DB: sentiment_results / emotion_results rows (new rows, history kept)
    API->>DB: topics / keywords attached via pivots
    API->>DB: suggestions (source=ai_detected), moderations (source=ai, pending_review)
```

- **Before dispatching**, look up an existing `completed` analysis with the same `input_hash` to skip duplicate work. Build the hash with `AIAnalysis::hashInput($text, $type, $model)`.
- **Failures** set `status=failed` and `error_message`; retries create a new row.
- **Never** store API keys or credentials in `request_metadata`.

### Moderation workflow

1. **AI flag:** a `moderations` row with `moderation_source=ai`, `action=flag`, `status=pending_review` and no moderator. The comment's visibility doesn't change.
2. **Human review:** a moderator records a decision, a new row with `moderation_source=human`, `status=confirmed`, `moderator_id` and `reviewed_at`. The AI row becomes `dismissed` or `confirmed`.
3. **Status update:** only a confirmed human decision changes `comments.status` / `comment_replies.status`.
4. **Audit:** each step writes an audit entry (`moderation.*`).

### Report workflow

1. **Submitted:** a user reports one target, creating a row with `status=pending`.
2. **Under review:** a moderator sets `under_review`, then `resolved` or `dismissed`, filling `reviewed_by`, `reviewed_at` and `resolution_note`. The reporter's original text is never edited.
3. **Action taken:** if action is needed, a `moderations` row records it.

## 5. Indexes and constraints

| Table | Indexes / unique keys |
| --- | --- |
| users | `email` UK, `status` |
| consultations | `slug` UK, (`status`, `visibility`, `start_date`), (`consultation_category_id`, `status`), `end_date` |
| consultation_questions | (`consultation_id`, `status`, `display_order`) |
| comments | (`consultation_id`, `status`, `submitted_at`): paginated lists; (`user_id`, `created_at`) |
| comment_replies | (`comment_id`, `status`, `created_at`), `user_id` |
| ai_analyses | (`comment_id`, `analysis_type`, `status`), (`status`, `created_at`), `input_hash` |
| sentiment_results | (`comment_id`, `analyzed_at`), `sentiment_label` |
| emotion_results | (`comment_id`, `analyzed_at`), (`ai_analysis_id`, `emotion_label`) UK, `emotion_label` |
| topics / keywords | `slug` UK / (`normalized_keyword`, `language`) UK, `source` |
| comment_topic / comment_keyword | (`comment_id`, `topic_id` / `keyword_id`) UK, `topic_id` / `keyword_id` |
| suggestions | (`consultation_id`, `status`), (`source`, `status`) |
| moderations | (`status`, `moderation_source`) plus FK indexes |
| notifications | (`notifiable_type`, `notifiable_id`, `read_at`) |
| audit_logs | (`entity_type`, `entity_id`), (`user_id`, `created_at`), (`action`, `created_at`) |
| reports | (`status`, `created_at`) plus FK indexes |

`CHECK` constraints (MySQL 8.0.16+):

- `consultations_dates_check`
- `sentiment_results_confidence_check`, `emotion_results_confidence_check`
- `comment_topic_score_check`, `comment_keyword_score_check`
- `suggestions_confidence_check`
- `moderations_single_target_check`: exactly one of comment / reply
- `reports_single_target_check`: exactly one of consultation / comment / reply

The single-target rules are also enforced in PHP (`App\Models\Concerns\HasSingleTarget`), for a clearer error before the query runs.

**Avoiding N+1 queries:**

- `User` always eager-loads `role`.
- Load relations explicitly, e.g. `->with(['user', 'latestSentiment', 'topics'])`.
- Outside production, lazy loading throws an exception (`Model::shouldBeStrict()`).

## 6. Commands

```bash
cd backend
php artisan migrate                  # apply migrations (safe: never drops data)
php artisan migrate:status
php artisan db:seed                  # roles + categories; demo content outside production (re-runnable)
php artisan db:seed --class=ConsultationCategorySeeder
php artisan app:create-admin admin@example.org --name="Platform Admin"
./vendor/bin/pest tests/Feature/Database   # schema, constraints, relationships, casts, seeders
./vendor/bin/pest                          # whole suite (uses consultsense_ai_testing)
```

Never run `migrate:fresh` or `db:wipe` against a database with real data. Both are blocked when `APP_ENV=production`.

## 7. Seed data

| Seeder | Content | Runs |
| --- | --- | --- |
| `RoleSeeder` | `admin`, `user` roles (synced with `UserRole`) | always |
| `ConsultationCategorySeeder` | Environment, Education, Healthcare, Transportation, Urban Development, Public Safety, Waste Management | always |
| `DemoDataSeeder` | 5 fake citizens (`@example.com`, random passwords), 6 consultations (one draft) with 3 questions each, 10 comments (one in Bangla, one anonymous) with completed AI analyses, sentiment and emotion results, topics, keywords, citizen and AI suggestions, one AI moderation flag, one report, notifications and audit entries | not in production |

All seeders can be re-run without duplicating anything. The demo seeder reuses the first existing admin as consultation creator and never modifies admin accounts.
