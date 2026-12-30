# API

Base address: `/api/v1`. Every answer has the same shape:

```json
{ "success": true, "message": "Comment received.", "data": {} }
```

Errors carry `success: false`, a `message`, sometimes a `code`, and `errors` per field for 422. Lists add `meta` with `current_page`, `last_page` and `total`. More in the [backend guide](../backend/README.md#6-api).

**Signing in.** The API uses a session cookie: call `GET /sanctum/csrf-cookie`, then `POST /login` with the `X-XSRF-TOKEN` header.

**Limits per minute.** 120 requests, 10 for sending comments and similar, 10 for AI tools. Above that: 429 with `Retry-After`. An AI tool answers 503 with `code: llm_unavailable` when it needs a language model and none is set.

## Public

| Method | Path | What it does |
|---|---|---|
| `POST` | `/ai/sentiment` | Analyse a sample text |
| `GET` | `/categories` | Categories |
| `GET` | `/comments` | Published comments. `consultation_id`, `sentiment`, `page` |
| `GET` | `/consultations` | List. `search`, `category`, `status`, `saved`, `sort`, `page` |
| `GET` | `/consultations/{consultation}` | One consultation with questions, documents, report and outcome |
| `GET` | `/consultations/{consultation}/plain-summary` | Simple explanation |
| `GET` | `/documents/{document}` | Download a document |
| `GET` | `/email/verify/{id}/{hash}` | Confirm the email address |
| `POST` | `/forgot-password` | Send a reset link |
| `GET` | `/health` | Service status |
| `GET` | `/live` | Latest published comments |
| `POST` | `/login` | Log in |
| `POST` | `/register` | Create an account |
| `POST` | `/reset-password` | Set a new password |
| `GET` | `/transparency` | Totals, topics, suggestions, outcomes |

## Signed in

| Method | Path | What it does |
|---|---|---|
| `DELETE` | `/account` | Delete the account |
| `PUT` | `/change-password` | Change password |
| `GET` | `/dashboard` | Basic account data |
| `GET` | `/dashboard/citizen` | Numbers, activity and recommendations for the dashboard |
| `POST` | `/email/verification-notification` | Send the link again |
| `GET` | `/email/verification-status` | Is the address confirmed? |
| `POST` | `/logout` | Log out |
| `GET` | `/me` | The signed-in user |
| `GET` | `/my/comments` | Your comments with their status |
| `GET` | `/my/contributions` | Your suggestions and questions |
| `GET` | `/my/data` | Download your data |
| `GET` | `/notifications` | Notifications |
| `POST` | `/notifications/read/{id?}` | Mark one or all as read |
| `PUT` | `/profile` | Update name, phone, district, stakeholder group |

## Verified email

| Method | Path | What it does |
|---|---|---|
| `POST` | `/comments` | Send a comment (needs `consent`) |
| `PUT` | `/comments/{comment}` | Edit your own |
| `DELETE` | `/comments/{comment}` | Delete your own |
| `POST` | `/comments/{comment}/replies` | Reply |
| `POST` | `/comments/{comment}/report` | Report |
| `POST` | `/comments/{comment}/translate` | Translate (needs an LLM) |
| `POST` | `/consultations/{consultation}/ask` | Ask the assistant |
| `POST` | `/consultations/{consultation}/responses` | Answer the questions |
| `POST` | `/consultations/{consultation}/save` | Save |
| `DELETE` | `/consultations/{consultation}/save` | Remove from saved |
| `POST` | `/consultations/{consultation}/suggestions` | Send a suggestion |
| `DELETE` | `/replies/{reply}` | Delete your own reply |

## Administrators

| Method | Path | What it does |
|---|---|---|
| `POST` | `/admin/ai-reports/{report}/review` | Approve or reject it |
| `GET` | `/admin/alerts` | Alerts |
| `POST` | `/admin/alerts/{alert}/acknowledge` | Mark as handled |
| `GET` | `/admin/analytics` | Main dashboard |
| `GET` | `/admin/analytics/compare` | Compare 2 to 4 consultations |
| `GET` | `/admin/analytics/details` | Trend, aspects, entities, groups, districts, engagement |
| `GET` | `/admin/audit-logs` | Audit log |
| `POST` | `/admin/categories` | Add a category |
| `PUT` | `/admin/categories/{category}` | Change a category |
| `GET` | `/admin/comments` | All comments with every filter |
| `GET` | `/admin/comments/export` | CSV or JSON of the filtered comments |
| `POST` | `/admin/comments/{comment}/ai-review` | Confirm or correct the AI labels |
| `POST` | `/admin/comments/{comment}/draft-reply` | Draft a reply |
| `POST` | `/admin/comments/{comment}/moderate` | Approve, reject, hide, restore, flag |
| `POST` | `/admin/comments/{comment}/reanalyze` | Analyse again |
| `GET` | `/admin/consultations` | All consultations |
| `POST` | `/admin/consultations` | Create a draft |
| `GET` | `/admin/consultations/{consultation}` | One, with allowed next stages |
| `PUT` | `/admin/consultations/{consultation}` | Update |
| `DELETE` | `/admin/consultations/{consultation}` | Delete a draft |
| `GET` | `/admin/consultations/{consultation}/ai-reports` | AI reports |
| `POST` | `/admin/consultations/{consultation}/ai-reports` | Write a new one |
| `POST` | `/admin/consultations/{consultation}/documents` | Upload a document |
| `GET` | `/admin/consultations/{consultation}/insights` | Agreement, concerns, suggestions, questions |
| `PUT` | `/admin/consultations/{consultation}/outcome` | Write the outcome |
| `POST` | `/admin/consultations/{consultation}/status` | Move to another stage |
| `GET` | `/admin/dashboard` | User numbers and work waiting |
| `DELETE` | `/admin/documents/{document}` | Remove a document |
| `GET` | `/admin/models` | Model scores and agreement with people |
| `POST` | `/admin/models/retrain` | Train again with corrections |
| `GET` | `/admin/questions` | Questions found in comments |
| `POST` | `/admin/questions/{question}/answer` | Answer |
| `GET` | `/admin/replies` | Replies |
| `POST` | `/admin/replies/{reply}/moderate` | Moderate a reply |
| `PATCH` | `/admin/reports/{report}` | Handle a report about a comment |
| `GET` | `/admin/suggestions` | Suggestions |
| `PATCH` | `/admin/suggestions/{suggestion}` | Accept or decline |
| `GET` | `/admin/system` | Services, queues, AI speed |
| `GET` | `/admin/topics` | Topics |
| `GET` | `/admin/users` | Users |
| `PATCH` | `/admin/users/{user}/role` | Change a role |
