# ConsultSense AI — Backend (Laravel REST API)

The REST API behind the ConsultSense AI React frontend. It serves JSON under a versioned prefix (`/api/v1`), uses MySQL for storage, authenticates the React app with Laravel Sanctum (cookie sessions, Admin/User roles), and sends comments to the Python AI service through a queue. All endpoints: [docs/api.md](../docs/api.md).

| | |
| --- | --- |
| Framework | Laravel 12 |
| Language | PHP 8.2+ |
| Database | MySQL 8 / MariaDB 10.4+ (`utf8mb4`) |
| Auth | Laravel Sanctum 4 |
| Tests | Pest 3 (on PHPUnit 11) |
| Logs | Laravel Pail (`composer logs`) |
| AI tooling | Laravel Boost (guidelines, skills, MCP server) |

---

## 1. Requirements

- **PHP 8.2 or newer** with the `pdo_mysql`, `mbstring`, `openssl`, `fileinfo`, `curl` and `ctype` extensions (`php -m` lists them). XAMPP 8.2 ships all of them.
- **Composer 2**
- **MySQL 8+ or MariaDB 10.4+** (XAMPP's MariaDB works)
- Node.js is **not** needed for the backend. The React app in `../frontend` has its own toolchain.

## 2. Installation

```bash
cd backend
composer install
cp .env.example .env          # Windows PowerShell: Copy-Item .env.example .env
php artisan key:generate
```

Edit `.env` and set your database credentials (see section 4). Then create the databases and run the migrations.

## 3. MySQL setup

**Recommended: Docker.** From the repository root, `cp .env.example .env && docker compose up -d` starts MySQL 8.4 on `127.0.0.1:3307`, phpMyAdmin on http://127.0.0.1:8080/ (`root` / `root123`) and Redis. It also creates both databases. Full guide: [docs/docker-setup.md](../docs/docker-setup.md). Schema reference: [docs/database-schema.md](docs/database-schema.md).

Without Docker (e.g. XAMPP), create one database for development and a separate one for the automated tests, then set `DB_PORT` and `DB_PASSWORD` to match:

```sql
CREATE DATABASE consultsense_ai         CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE DATABASE consultsense_ai_testing CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

With XAMPP you can run that from the command line (start MySQL in the XAMPP Control Panel first):

```bash
C:\xampp\mysql\bin\mysql.exe -u root -e "CREATE DATABASE consultsense_ai CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci; CREATE DATABASE consultsense_ai_testing CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"
```

`utf8mb4` is required so Bangla text and emoji in citizen feedback are stored intact.

In production, create a dedicated MySQL user with privileges on the application database only. Don't use `root`.

### Migrations

```bash
php artisan migrate            # apply pending migrations
php artisan migrate:status     # show what has run
php artisan migrate:rollback   # undo the last batch (development only)
```

Only Laravel's framework tables (users, cache, jobs, sessions, Sanctum tokens) exist at this stage. The business schema arrives in STEP 05. Destructive commands (`migrate:fresh`, `db:wipe`, …) are blocked when `APP_ENV=production`.

## 4. Environment variables

`.env` holds credentials and is git-ignored. Never commit it. `.env.example` is the safe template.

| Variable | Default | Purpose |
| --- | --- | --- |
| `APP_NAME` | `"ConsultSense AI"` | Application name |
| `APP_ENV` | `local` | `local`, `testing`, `staging` or `production` |
| `APP_DEBUG` | `true` | **Must be `false` in production.** Adds debug details to 5xx responses locally |
| `APP_URL` | `http://localhost:8000` | Public URL of the API |
| `APP_TIMEZONE` | `UTC` | Storage timezone. Keep UTC and convert for display (Asia/Dhaka) |
| `APP_LOCALE` | `en` | Default language for messages |
| `LOG_STACK` / `LOG_DAILY_DAYS` | `daily` / `14` | Daily log files in `storage/logs`, kept 14 days |
| `LOG_LEVEL` | `debug` | Use `warning` or `error` in production |
| `DB_CONNECTION` | `mysql` | Database driver |
| `DB_HOST` / `DB_PORT` | `127.0.0.1` / `3307` | Docker MySQL as seen from the host (inside Docker: `mysql` / `3306`, set by Compose) |
| `DB_DATABASE` | `consultsense_ai` | Development database |
| `DB_USERNAME` / `DB_PASSWORD` | `root` / `root123` | Local Docker credentials. Never use in production |
| `DB_CHARSET` / `DB_COLLATION` | `utf8mb4` / `utf8mb4_unicode_ci` | Full Unicode support |
| `DB_TIMEOUT` | `5` | Seconds before a connection attempt fails |
| `API_VERSION` | `v1` | Version reported by `/health` |
| `API_RATE_LIMIT` | `120` | Requests per minute per user (or IP for guests) |
| `FRONTEND_URL` | `http://localhost:5173` | React app URL |
| `CORS_ALLOWED_ORIGINS` | `http://localhost:5173,http://localhost:5174` | Comma-separated exact origins allowed to call the API. `*` is ignored |
| `SANCTUM_STATEFUL_DOMAINS` | `localhost:5173,localhost:5174,…` | `host:port` of every frontend allowed to log in with cookies |
| `SESSION_DRIVER` | `database` | Sessions back the cookie login. `database` also lets the API sign out other devices |
| `SESSION_LIFETIME` | `120` | Minutes of inactivity before the session expires |
| `SESSION_ENCRYPT` | `true` | Encrypt session payloads at rest |
| `SESSION_DOMAIN` | `null` | Cookie domain. `null` locally; the shared parent domain in production (see section 6.1) |
| `SESSION_SECURE_COOKIE` | `false` | **`true` in production** (cookies only over HTTPS) |
| `SESSION_SAME_SITE` | `lax` | Blocks cross-site cookie sending while allowing the SPA |
| `MAIL_MAILER` | `log` | `log` writes verification / reset emails to `storage/logs`. Use `smtp` in production |
| `MAIL_FROM_ADDRESS` | `no-reply@consultsense.test` | Sender of auth emails |
| `REDIS_CLIENT` / `REDIS_HOST` / `REDIS_PORT` | `predis` / `127.0.0.1` / `6379` | Redis in Docker (inside Docker: `redis`). `predis` needs no PHP extension |
| `QUEUE_CONNECTION` | `redis` | Queued jobs go to Redis; processed by Horizon (Docker) or `php artisan queue:work` |

**Production checklist:** `APP_ENV=production`, `APP_DEBUG=false`, `LOG_LEVEL=warning`, real HTTPS origins in `CORS_ALLOWED_ORIGINS` and `SANCTUM_STATEFUL_DOMAINS`, `SESSION_SECURE_COOKIE=true`, `SESSION_DOMAIN` set, a real SMTP mailer, a non-root DB user, then `php artisan config:cache && php artisan route:cache`.

## 5. Running the server

```bash
php artisan serve              # http://localhost:8000
composer dev                   # API server + queue worker together
composer logs                  # live log tail with Laravel Pail (see note)
```

> **Pail on Windows:** Pail needs PHP's `pcntl` extension, which doesn't exist on native Windows. Run `composer logs` from WSL, macOS or Linux. On Windows, tail the log with PowerShell instead:
> `Get-Content storage\logs\laravel-*.log -Wait -Tail 50`

### Connecting the React frontend

The frontend already reads its API URL from `frontend/.env`:

```env
VITE_API_URL=http://localhost:8000/api/v1
```

Its Axios client (`frontend/src/api/client.js`) sends `Accept: application/json`, sends cookies (`withCredentials`) and copies the `XSRF-TOKEN` cookie into the `X-XSRF-TOKEN` header (`withXSRFToken`). Open the app at **`http://localhost:5173`**, not `127.0.0.1`, so the cookies match. Every API response, including errors, uses the envelope below, so `error.response.data.message` is always available.

## 6. API

**Base URL:** `http://localhost:8000/api/v1`

### Response format

Success:

```json
{ "success": true, "message": "Request completed successfully.", "data": {} }
```

Failure:

```json
{ "success": false, "message": "Request could not be completed.", "data": null }
```

Validation failure (HTTP 422):

```json
{ "success": false, "message": "Validation failed.", "errors": { "email": ["The email field is required."] } }
```

| Status | When | Message |
| --- | --- | --- |
| 400 | Malformed request | Bad request. |
| 401 | Not authenticated | Unauthenticated. |
| 403 | Not allowed | This action is unauthorized. (or the message passed to `abort(403, '…')`) |
| 404 | Unknown route or missing record | The requested resource was not found. |
| 405 | Wrong HTTP method | This HTTP method is not allowed for the requested endpoint. |
| 422 | Validation failed | Validation failed. + `errors` |
| 429 | Rate limit exceeded | Too many requests… (+ `Retry-After` header) |
| 500 | Unexpected error | An unexpected error occurred. |
| 503 | Database / dependency down, maintenance | The service is temporarily unavailable… |

Stack traces and exception messages are never returned when `APP_DEBUG=false` or `APP_ENV=production`. Full details go to `storage/logs`.

### `GET /api/v1/health`

Reports whether the API and its dependencies are reachable. No authentication required.

```bash
curl http://localhost:8000/api/v1/health
```

`200 OK`

```json
{
  "success": true,
  "message": "API is working successfully.",
  "data": {
    "status": "healthy",
    "api_version": "v1",
    "services": { "database": "up" },
    "timestamp": "2026-12-22T02:25:46+00:00"
  }
}
```

If MySQL is unreachable the endpoint returns `503` with `"status": "degraded"` and `"database": "down"`. Hosts, credentials and error text are never included. Laravel's own liveness probe is also available at `GET /up`.

## 6.1 Authentication (Laravel Sanctum SPA)

The React app authenticates with **Sanctum's cookie-based SPA flow**: Laravel issues an httpOnly session cookie and checks a CSRF token on every write. No token is ever stored in `localStorage`. (Personal access tokens stay available for future mobile or machine clients but no endpoint issues them yet.)

```text
React (localhost:5173)                         Laravel API (localhost:8000)
  1. GET  /sanctum/csrf-cookie       ───────►  sets XSRF-TOKEN cookie (readable) + session cookie (httpOnly)
  2. POST /api/v1/login              ───────►  checks X-XSRF-TOKEN, verifies password,
     header X-XSRF-TOKEN (from cookie)          regenerates the session ID, returns the user
  3. GET  /api/v1/me (cookies sent)  ───────►  `auth:sanctum` resolves the user from the session
  4. POST /api/v1/logout             ───────►  logs out, invalidates the session, rotates the CSRF token
```

How it's wired:

- `bootstrap/app.php` calls `$middleware->statefulApi()`. Requests whose `Origin`/`Referer` matches `SANCTUM_STATEFUL_DOMAINS` get cookies, a session and CSRF validation. CSRF protection is **never** disabled.
- `config/cors.php` allows those exact origins with `supports_credentials: true` and the `X-XSRF-TOKEN` header.
- Login and register only work from a trusted frontend origin (`frontend` middleware). Other clients get a clear `400` rather than a server error.
- The frontend client (`frontend/src/api/client.js`) uses `withCredentials: true` and `withXSRFToken: true`. It calls `ensureCsrfCookie()` before writes and retries once on `419`.

**Local development:** open the app at `http://localhost:5173` and keep `VITE_API_URL=http://localhost:8000/api/v1`. Cookies ignore ports, so both share the `localhost` cookie jar. Mixing `localhost` and `127.0.0.1` breaks login.

**Production:** serve frontend and API on subdomains of one site, e.g. `app.consultsense.gov.bd` and `api.consultsense.gov.bd`:

```env
APP_URL=https://api.consultsense.gov.bd
FRONTEND_URL=https://app.consultsense.gov.bd
CORS_ALLOWED_ORIGINS=https://app.consultsense.gov.bd
SANCTUM_STATEFUL_DOMAINS=app.consultsense.gov.bd
SESSION_DOMAIN=.consultsense.gov.bd
SESSION_SECURE_COOKIE=true
```

### Endpoints

| Method | Path | Access | Purpose |
| --- | --- | --- | --- |
| POST | `/register` | guest, trusted origin | Create a citizen account and log in. Sends the verification email |
| POST | `/login` | guest, trusted origin | Log in (`email`, `password`, optional `remember`) |
| POST | `/forgot-password` | guest | Email a reset link (same answer whether or not the account exists) |
| POST | `/reset-password` | guest | Set a new password with the emailed `token` |
| GET | `/email/verify/{id}/{hash}` | signed link | Confirm the email address (works without being logged in) |
| POST | `/logout` | signed in | End the session |
| GET | `/me` | signed in | Current user |
| PUT | `/profile` | signed in | Update own `name`, `email`, `phone` |
| PUT | `/change-password` | signed in | `current_password`, `password`, `password_confirmation`. Signs out other devices |
| GET | `/dashboard` | signed in | Tells the frontend which dashboard (`citizen` / `admin`) to show |
| GET | `/email/verification-status` | signed in | `{ verified, email_verified_at }` |
| POST | `/email/verification-notification` | signed in | Resend the verification email |
| GET | `/admin/dashboard` | verified admin | Account statistics |
| GET | `/admin/users` | verified admin | Paginated users. `search`, `role`, `verified`, `page`, `per_page` |
| PATCH | `/admin/users/{user}/role` | verified admin, not self | Change another user's `role` (`admin` / `user`) |

Register request and response:

```json
POST /api/v1/register
{ "name": "Example User", "email": "user@example.com", "phone": "+8801712345678",
  "password": "StrongPassword123!", "password_confirmation": "StrongPassword123!" }

201 Created
{ "success": true, "message": "Registration successful. Please check your email to verify your account.",
  "data": { "user": { "id": 2, "name": "Example User", "email": "user@example.com", "phone": "+8801712345678",
    "role": "user", "role_label": "Citizen", "permissions": ["access-citizen-dashboard", "..."],
    "email_verified": false, "email_verified_at": null, "last_login_at": null, "created_at": "..." } } }
```

Errors: `401 {"success":false,"message":"Invalid credentials."}` for a bad login (same for unknown email), `422` with `errors` for validation, `403 "You are not authorized to perform this action."` for a missing permission, `403 "Your email address is not verified."` for unverified users on verified-only routes, `429` with `Retry-After` when rate-limited, and `419` when the CSRF token is missing or expired.

**Passwords** need at least 8 characters with upper- and lower-case letters, a number and a symbol (`Password::defaults()` in `AppServiceProvider`). In production they're also checked against known breaches (Have I Been Pwned range API). Passwords are hashed with bcrypt (`hashed` cast) and never returned.

### Roles and permissions (RBAC)

| Role (`roles.name`) | Label | Permissions |
| --- | --- | --- |
| `admin` | Administrator | Everything below, plus `access-admin-dashboard`, `manage-users`, `manage-consultations`, `manage-categories`, `manage-questions`, `moderate-comments`, `view-ai-analysis`, `view-analytics`, `generate-reports`, `manage-settings` |
| `user` | Citizen | `access-citizen-dashboard`, `view-consultations`, `participate-in-consultations`, `submit-comments`, `submit-suggestions`, `view-own-history`, `manage-own-profile`, `view-own-notifications` |

- The matrix lives in code: `App\Enums\UserRole::permissions()`. Each `App\Enums\Permission` is registered as a Gate, so routes use `can:manage-users` and code uses `$user->can('manage-users')` or `$user->hasPermission(Permission::ManageUsers)`.
- `role:admin` middleware (`EnsureUserHasRole`) fences whole route groups. `UserPolicy` holds record-level rules (an admin can't change their own role).
- **Privilege escalation is blocked:** `role_id` isn't mass assignable, public registration always assigns `user`, and any `role`, `role_id`, `is_admin` or other unexpected field in register/profile requests is rejected with `422`.
- Admin routes also require a verified email.
- **Create the first admin** (admins can't sign up through the API):

  ```bash
  php artisan app:create-admin admin@example.org --name="Platform Admin"   # prompts for the password
  php artisan app:create-admin existing@example.org                         # promotes an existing user
  ```

To add a role later: add a case to `UserRole` with its permissions, insert the row in a new migration, and add a test row to `tests/Unit/PermissionMatrixTest.php`.

### Email verification

- Registration fires `Registered`, which emails a link to the **React app**: `FRONTEND_URL/verify-email/{id}/{hash}?expires=…&signature=…`. The React page calls `GET /api/v1/email/verify/{id}/{hash}?expires=…&signature=…`.
- The signature is a Laravel **relative** signed URL (valid behind proxies) and expires after 60 minutes. Tampered, mismatched or expired links return `403 "This link is invalid or has expired."`
- **Policy:** unverified users can log in, see their dashboard and profile, and resend the email (6/min). Routes that need a verified address use the `verified` middleware: admin routes now, and participation routes in later steps.

### Password reset

- `POST /forgot-password` uses Laravel's password broker. It always answers *"If an account exists for that email address, a password reset link has been sent."* and is rate-limited (5/min per IP, 10/hour per email).
- The emailed link opens `FRONTEND_URL/reset-password?token=…&email=…`. Tokens expire after 60 minutes (`config/auth.php`) and work once.
- A successful reset rotates the remember token and deletes every session and API token of that user.

### Rate limits

| Limiter | Limit | Applies to |
| --- | --- | --- |
| `api` | `API_RATE_LIMIT`/min per user or IP | every `/api` route |
| `login` | 10/min per IP **plus** a 5-failure lockout per email + IP | `POST /login` |
| `register` | 5/min per IP | `POST /register` |
| `password-reset` | 5/min per IP and 10/hour per email | forgot / reset password |
| `verification` | 6/min per user or IP | verify link, resend |

### Development email

`MAIL_MAILER=log` writes every email to `storage/logs/laravel-YYYY-MM-DD.log`. Search it for `verify-email/` or `reset-password?token=` and open the link (decode `=3D` to `=` if the body is quoted-printable). For a real inbox UI, run [Mailpit](https://mailpit.axllent.org/) and set:

```env
MAIL_MAILER=smtp
MAIL_HOST=127.0.0.1
MAIL_PORT=1025
```

Then open `http://localhost:8025`.

### Database

| Table | Purpose |
| --- | --- |
| `roles` | `id`, `name` (unique slug), `label`, `description`. Seeded with `admin` and `user` by its migration |
| `users` | adds `phone` (nullable), `role_id` (FK → `roles.id`, restrict on delete, required) and `last_login_at` |
| `sessions` | session storage (`SESSION_DRIVER=database`), indexed by `user_id` |
| `password_reset_tokens` | hashed reset tokens (Laravel default) |
| `personal_access_tokens` | Sanctum tokens, unused by the SPA, kept for future clients |

The users migration adds `role_id` as nullable, backfills existing users with `user`, then makes it required and adds the foreign key, so existing rows survive. STEP 05 can extend `roles` (e.g. a permissions table) but must keep `roles.name` as the slug.

## 6.2 Consultations, comments and AI

| Class in `app/Services` | Does |
| --- | --- |
| `ConsultationLifecycle` | Allowed stages, notifications |
| `ModerationService` | Approving, rejecting, hiding, history |
| `AiClient`, `CommentAnalyzer` | Calls the AI service, stores the result |
| `ConsultationInsights`, `AnalyticsService` | Aggregated numbers |
| `AnomalyDetector` | Alerts |

| Command | Runs |
| --- | --- |
| `consultations:tick` | every 15 minutes: closes and announces consultations |
| `ai:detect-anomalies` | hourly |
| `ai:analyze-missing` | hourly: comments without a result. `--all` analyses everything again |
| `reports:weekly` | Mondays: last week's comments as CSV on the private disk |
| `privacy:prune` | daily: audit entries and read notifications older than `RETENTION_DAYS` (730) |

They need `php artisan schedule:work`, and the jobs need a worker for the queues `ai` and `default`. Settings: `COMMENTS_AUTO_APPROVE` (false), `ANALYTICS_MIN_GROUP` (5), `RETENTION_DAYS`.

## 7. Project structure

```text
backend/
├── app/
│   ├── Console/Commands/CreateAdminUser.php   # php artisan app:create-admin
│   ├── Enums/                                 # UserRole (role → permissions), Permission
│   ├── Exceptions/ApiExceptionRenderer.php    # every API exception → JSON envelope
│   ├── Http/
│   │   ├── Controllers/Api/V1/                # Health, Profile, Password, Dashboard
│   │   │   ├── Auth/                          # Register, Login, Logout, password reset, email verification
│   │   │   └── Admin/                         # admin dashboard, users, user roles
│   │   ├── Middleware/                        # ForceJsonResponse, SecurityHeaders, EnsureUserHasRole, EnsureRequestFromFrontend
│   │   ├── Requests/Api/ApiFormRequest.php    # base class: rejects unknown fields
│   │   ├── Requests/Api/V1/                   # Form Requests per endpoint
│   │   └── Resources/Api/V1/UserResource.php  # safe user shape (no password/tokens)
│   ├── Models/                                # User, Role
│   ├── Policies/UserPolicy.php                # user management rules
│   ├── Providers/AppServiceProvider.php       # rate limiters, gates, password rules, email links
│   ├── Services/                              # HealthCheckService, Auth/SessionService
│   └── Support/ApiResponse.php                # success / error / validation responses
├── bootstrap/app.php                          # routing, middleware, exception wiring
├── config/
│   ├── api.php                                # version, rate limit, frontend URL
│   └── cors.php                               # allowed origins from CORS_ALLOWED_ORIGINS
├── routes/
│   ├── api.php                                # mounts /api/v1 → routes/api/v1.php
│   └── api/v1.php                             # v1 endpoints, one group per module
└── tests/
    ├── Feature/Api/                           # health, CORS, DB, errors, validation
    ├── Feature/Auth/                          # registration, login, logout, profile, reset, verification, RBAC
    ├── Fixtures/                              # test-only request classes
    └── Unit/                                  # response envelope, permission matrix
```

### Adding a module

1. Controller: `app/Http/Controllers/Api/V1/ConsultationController.php`
2. Requests: `app/Http/Requests/Api/V1/StoreConsultationRequest.php`, extending `ApiFormRequest`. Fields without a rule are rejected automatically. Set `protected bool $allowUnknownFields = true;` to opt out.
3. Resource: `app/Http/Resources/Api/V1/ConsultationResource.php`, so hidden/sensitive columns never reach the client
4. Routes: add a group in `routes/api/v1.php`
5. Return data with `ApiResponse::success(...)` / `ApiResponse::created(...)`
6. Tests in `tests/Feature/Api/`

A future `v2` gets its own `routes/api/v2.php` and `Controllers/Api/V2` folder without touching v1.

## 8. Security baseline

- Secrets only in `.env` (git-ignored). Code reads them through `config/*.php`, never `env()` directly.
- Every API response is JSON with `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY` and `Referrer-Policy: no-referrer`.
- Rate limit: `API_RATE_LIMIT` requests/minute per user or IP on all `/api` routes.
- CORS allows only the exact origins in `CORS_ALLOWED_ORIGINS`, with credentials enabled for Sanctum. Wildcards are stripped.
- Mass assignment uses `$fillable`. Outside production, models are strict (lazy loading, unknown attributes and silently dropped attributes throw), so mistakes surface early.
- Sessions: httpOnly, `SameSite=Lax`, encrypted, `Secure` in production. Session ID is regenerated on login, invalidated on logout, and other sessions are revoked after a password change or reset.
- CSRF is enforced on every state-changing SPA request (Sanctum). Passwords use bcrypt and are never logged or returned.
- Authorization is enforced by the API (gates, `role` middleware, policies). React route guards only shape navigation.

## 9. Testing

```bash
composer test                  # clears config cache, then runs the suite
./vendor/bin/pest              # run directly
./vendor/bin/pest --filter=Cors
./vendor/bin/pint              # code style (Laravel preset)
```

Tests run against the **`consultsense_ai_testing`** database (set in `phpunit.xml`) and use `RefreshDatabase` where needed. `tests/TestCase.php` refuses to run against any database whose name doesn't end in `_testing`, so your development data is never wiped. Create that database first (section 3).

The suite covers: app boot, the health endpoint and its 503 path, the `/api/v1` prefix, MySQL connectivity, Unicode storage and migrations, structured validation errors, unknown-field rejection, 400/401/403/404/405/429/500/503 mapping, CORS for the frontend origins (and rejection of others), and no leakage of secrets or traces in production.

Authentication tests (`tests/Feature/Auth`, `tests/Unit/PermissionMatrixTest.php`) cover:

- registration (default role, hashing, duplicate/invalid email, password rules, self-assigned roles);
- login (generic error, lockout, unverified users, untrusted origins), logout, profile and password change;
- password reset (generic answer, invalid/expired/used tokens, throttling) and email verification (valid, tampered, mismatched and expired links, resend throttling);
- the full Admin/User permission matrix, with 401/403 on every protected route.

```bash
./vendor/bin/pest tests/Feature/Auth     # only the auth suite
```

## 10. Laravel Boost (AI-assisted development)

[Laravel Boost](https://laravel.com/docs/boost) is installed as a dev dependency and provides:

- `AGENTS.md` (imported by `CLAUDE.md`): Laravel 12 / Pest / Sanctum conventions for AI coding agents
- `.claude/skills/`: `laravel-best-practices`, `testing-best-practices`, `infer-conventions`, `deploying-to-cloud`
- `.mcp.json`: the `laravel-boost` MCP server (`php artisan boost:mcp`) for docs search, schema inspection, Tinker and log reading

Open Claude Code in the `backend/` folder to pick these up. Refresh them after upgrading packages with `php artisan boost:update`.

## 11. Troubleshooting

| Symptom | Fix |
| --- | --- |
| `SQLSTATE[HY000] [2002] No connection could be made` | MySQL isn't running. Start it in XAMPP, then check `DB_HOST`/`DB_PORT` |
| `SQLSTATE[HY000] [1049] Unknown database` | Create the database (section 3) |
| `SQLSTATE[HY000] [1045] Access denied` | Wrong `DB_USERNAME`/`DB_PASSWORD` |
| `/health` returns 503 | Same as above. Details are in `storage/logs/laravel-*.log` |
| Tests fail with "Refusing to run tests against database" | `phpunit.xml` / env points at a non-`_testing` DB. Fix `DB_DATABASE` there |
| `.env` changes are ignored | `php artisan config:clear` (config may be cached) |
| Browser shows a CORS error | Add the exact frontend origin (scheme + host + port) to `CORS_ALLOWED_ORIGINS`, then `php artisan config:clear` |
| `The [pcntl] extension is required to run Pail` | Expected on Windows. See the Pail note in section 5 |
| `No application encryption key has been specified` | `php artisan key:generate` |
| Port 8000 already in use | `php artisan serve --port=8001` and update `VITE_API_URL` |
| Login returns `419 CSRF token mismatch` | The XSRF cookie is missing: open the app on `localhost` (not `127.0.0.1`), check the port is in `SANCTUM_STATEFUL_DOMAINS`, and clear cookies |
| Login returns `400 Session authentication is only available…` | The request didn't come from an origin in `SANCTUM_STATEFUL_DOMAINS` (e.g. Postman without an `Origin` header) |
| Logged in, but `/me` returns 401 | Session cookie not sent: `withCredentials` missing, mismatched host names, or `SESSION_DOMAIN` wrong in production |
| `403 Your email address is not verified.` | Verify the account (link in `storage/logs` with `MAIL_MAILER=log`) or promote/verify with `php artisan app:create-admin` |
| `403 This link is invalid or has expired.` | Link older than 60 minutes or altered. Request a new verification / reset email |
| No verification or reset email arrives | With `MAIL_MAILER=log` they are in `storage/logs/laravel-*.log`; otherwise check SMTP settings |
