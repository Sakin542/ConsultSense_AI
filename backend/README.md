# ConsultSense AI — Backend (Laravel REST API)

The REST API behind the ConsultSense AI React frontend. It serves JSON under a versioned prefix (`/api/v1`), uses MySQL for storage and is prepared for Laravel Sanctum authentication (STEP 04), the database schema (STEP 05) and the Python/FastAPI AI service.

| | |
| --- | --- |
| Framework | Laravel 12 |
| Language | PHP 8.2+ |
| Database | MySQL 8 / MariaDB 10.4+ (`utf8mb4`) |
| Auth (prepared) | Laravel Sanctum 4 |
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

Create one database for development and a separate one for the automated tests:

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
| `DB_HOST` / `DB_PORT` | `127.0.0.1` / `3306` | MySQL server |
| `DB_DATABASE` | `consultsense_ai` | Development database |
| `DB_USERNAME` / `DB_PASSWORD` | `root` / *(empty)* | Credentials (XAMPP default shown) |
| `DB_CHARSET` / `DB_COLLATION` | `utf8mb4` / `utf8mb4_unicode_ci` | Full Unicode support |
| `DB_TIMEOUT` | `5` | Seconds before a connection attempt fails |
| `API_VERSION` | `v1` | Version reported by `/health` |
| `API_RATE_LIMIT` | `60` | Requests per minute per user (or IP for guests) |
| `FRONTEND_URL` | `http://localhost:5173` | React app URL |
| `CORS_ALLOWED_ORIGINS` | `http://localhost:5173,http://localhost:5174` | Comma-separated exact origins allowed to call the API. `*` is ignored |
| `SANCTUM_STATEFUL_DOMAINS` | `localhost:5173,…` | SPA hosts that will receive auth cookies (STEP 04) |

**Production checklist:** `APP_ENV=production`, `APP_DEBUG=false`, `LOG_LEVEL=warning`, real HTTPS origins in `CORS_ALLOWED_ORIGINS`, a non-root DB user, then `php artisan config:cache && php artisan route:cache`.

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
VITE_USE_MOCK=false   # switch off mock data once the API serves real endpoints
```

Its Axios client (`frontend/src/api/client.js`) sends `Accept: application/json` and a `Bearer` token. Every API response, including errors, uses the envelope below, so `error.response.data.message` is always available.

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

## 7. Project structure

```text
backend/
├── app/
│   ├── Exceptions/ApiExceptionRenderer.php    # every API exception → JSON envelope
│   ├── Http/
│   │   ├── Controllers/Api/V1/                # versioned controllers (HealthController)
│   │   ├── Middleware/                        # ForceJsonResponse, SecurityHeaders
│   │   └── Requests/Api/ApiFormRequest.php    # base class for all API Form Requests
│   ├── Models/
│   ├── Providers/AppServiceProvider.php       # rate limiter, strict models, DB safety
│   ├── Services/HealthCheckService.php        # dependency probes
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
    ├── Fixtures/                              # test-only request classes
    └── Unit/
```

### Adding a module (e.g. Consultations)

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
- Authentication and authorization arrive in STEP 04 (Sanctum). `User` already has the `HasApiTokens` trait.

## 9. Testing

```bash
composer test                  # clears config cache, then runs the suite
./vendor/bin/pest              # run directly
./vendor/bin/pest --filter=Cors
./vendor/bin/pint              # code style (Laravel preset)
```

Tests run against the **`consultsense_ai_testing`** database (set in `phpunit.xml`) and use `RefreshDatabase` where needed. `tests/TestCase.php` refuses to run against any database whose name doesn't end in `_testing`, so your development data is never wiped. Create that database first (section 3).

The suite covers: app boot, the health endpoint and its 503 path, the `/api/v1` prefix, MySQL connectivity, Unicode storage and migrations, structured validation errors, unknown-field rejection, 400/401/403/404/405/429/500/503 mapping, CORS for the frontend origins (and rejection of others), and no leakage of secrets or traces in production.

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
