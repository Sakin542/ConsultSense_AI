# ConsultSense AI — Docker Setup

Local development stack: MySQL 8.4, phpMyAdmin and Redis in Docker. Laravel either runs on your machine (default) or in Docker.

| Service | URL / address | Notes |
| --- | --- | --- |
| Laravel backend | **http://127.0.0.1:8000/** | `php artisan serve`, or the Docker `app` profile |
| phpMyAdmin | **http://127.0.0.1:8080/** | login `root` / `root123` |
| MySQL | **127.0.0.1:3307** | inside Docker: `mysql:3306` |
| Redis | 127.0.0.1:6379 | inside Docker: `redis:6379` |
| AI service | 127.0.0.1:8001 | inside Docker: `ai-service:8001`, profile `ai` |
| React frontend | http://localhost:5173/ | calls `http://localhost:8000/api/v1` (the Laravel backend, never phpMyAdmin) |

> `root` / `root123` are **local development credentials only**. Ports are bound to `127.0.0.1`, so they aren't reachable from other machines on your network.

## 1. Architecture

```mermaid
flowchart LR
    Browser["Browser<br/>React :5173"] -->|/api/v1| Laravel
    subgraph Host["Your machine"]
        Laravel["Laravel :8000<br/>(php artisan serve)"]
    end
    subgraph Docker["Docker network: consultsense-network"]
        MySQL[("mysql<br/>MySQL 8.4")]
        PMA["phpmyadmin"]
        Redis[("redis")]
        App["app (PHP-FPM)<br/>profile: app"]
        Nginx["nginx :8000<br/>profile: app"]
        Horizon["horizon<br/>profile: horizon"]
        AI["ai-service :8001<br/>profiles: ai, app, horizon"]
        Sched["scheduler<br/>profile: horizon"]
    end
    Laravel -->|127.0.0.1:3307| MySQL
    Laravel -->|127.0.0.1:6379| Redis
    PMA -->|mysql:3306| MySQL
    Nginx --> App
    App -->|mysql:3306| MySQL
    App -->|redis:6379| Redis
    Horizon -->|redis:6379| Redis
    Laravel -->|127.0.0.1:8001| AI
    App -->|ai-service:8001| AI
    Horizon -->|ai-service:8001| AI
```

Two connection rules:

- Programs on your machine connect through the published ports: `127.0.0.1:3307` and `127.0.0.1:6379`.
- Containers connect to each other by **service name** (`mysql:3306`, `redis:6379`), never `localhost`.

## 2. Requirements

- Docker Desktop (Windows / macOS) or Docker Engine + Compose v2. Check with `docker --version` and `docker compose version`.
- For Laravel on the host: PHP 8.2+ and Composer 2. The XAMPP PHP works; it doesn't need the `redis` or `pcntl` extensions.

## 3. Files

```text
docker-compose.yml               services, volumes, network
.env.example → .env              MYSQL_ROOT_PASSWORD, MYSQL_DATABASE for Compose (git-ignored)
docker/mysql/init/               runs on first start: sets utf8mb4 collation, creates consultsense_ai_testing
docker/nginx/default.conf        Nginx → PHP-FPM for the app profile
backend/Dockerfile               Laravel image (PHP 8.2-FPM, pdo_mysql, pcntl, intl, zip, bcmath, opcache)
backend/docker-php.ini           PHP settings for the containers
backend/.dockerignore
```

## 4. First start

```bash
# repository root
cp .env.example .env                     # Compose credentials (Windows PowerShell: Copy-Item .env.example .env)
docker compose config                    # validate
docker compose up -d                     # mysql, phpmyadmin, redis
docker compose ps                        # mysql and redis show "(healthy)"

cd backend
cp .env.example .env                     # first time only; then: php artisan key:generate
php artisan migrate
php artisan db:seed                      # roles, categories, demo content
php artisan app:create-admin admin@example.org --name="Platform Admin"
php artisan serve --host=127.0.0.1 --port=8000
```

`backend/.env` for Laravel on the host:

```env
DB_CONNECTION=mysql
DB_HOST=127.0.0.1
DB_PORT=3307
DB_DATABASE=consultsense_ai
DB_USERNAME=root
DB_PASSWORD=root123

REDIS_CLIENT=predis
REDIS_HOST=127.0.0.1
REDIS_PORT=6379
QUEUE_CONNECTION=redis
```

`APP_NAME`, `APP_URL`, the session, Sanctum, CORS and mail settings from STEP 03/04 stay as they are. Keep `APP_URL=http://localhost:8000`: the React app runs on `localhost`, and the auth cookies need the same host name. `127.0.0.1:8000` reaches the same server.

## 5. Laravel inside Docker (optional)

```bash
# stop `php artisan serve` first: both use port 8000
docker compose --profile app build
docker compose --profile app up -d                 # app (PHP-FPM) + nginx on 127.0.0.1:8000
docker compose exec app php artisan migrate:status
docker compose exec app php artisan migrate
docker compose exec app php artisan db:seed
docker compose exec app php artisan test
```

The `app` and `horizon` containers mount `./backend` and read the same `backend/.env`. Compose overrides `DB_HOST=mysql`, `DB_PORT=3306` and `REDIS_HOST=redis`, so nothing in `.env` needs changing.

## 6. Redis, queues and Horizon

- **Queue connection:** `QUEUE_CONNECTION=redis`. Jobs go to Redis whether Laravel runs on the host or in Docker.
- **Worker on the host:** `composer dev` runs `php artisan queue:listen` next to the server.
- **Horizon** (dashboard at `/horizon`, admins only outside the local environment) needs PHP's `pcntl`, so it runs **only in Docker**:

```bash
docker compose --profile horizon up -d
docker compose exec horizon php artisan horizon:status     # "Horizon is running."
docker compose logs -f horizon
docker compose stop horizon
```

Horizon starts only after MySQL and Redis report healthy. It reuses the `consultsense-app:dev` image.

The same profile starts the **scheduler**, which closes consultations on their last day, looks for anomalies and saves the weekly export.

## 6.1 AI service

```bash
docker compose --profile ai up -d --build
curl http://127.0.0.1:8001/health
```

Laravel and the AI service share a password. Containers read `AI_SERVICE_TOKEN` from the root `.env`. When Laravel runs on your machine, put the same value in `backend/.env`.

## 7. Everyday commands

```bash
docker compose up -d                       # start
docker compose stop                        # stop (data kept)
docker compose down                        # remove containers (data kept in volumes)
docker compose logs mysql                  # MySQL logs
docker compose exec mysql mysql -uroot -p  # MySQL shell (password: root123)
docker compose exec redis redis-cli ping   # PONG
```

Data lives in the named volumes **`consultsense_mysql_data`** and **`consultsense_redis_data`**, which survive restarts and `docker compose down`. **Never** run `docker compose down -v` or `docker volume rm` to fix a configuration problem: that deletes the database.

## 8. Verification checklist

| Check | How | Expected |
| --- | --- | --- |
| Containers | `docker compose ps` | mysql, redis `(healthy)`; phpmyadmin `Up` |
| MySQL on 3307 | `php artisan db:show` | MySQL 8.4, host 127.0.0.1, port 3307 |
| Databases | phpMyAdmin → Databases | `consultsense_ai`, `consultsense_ai_testing` |
| phpMyAdmin | http://127.0.0.1:8080/ → `root` / `root123` | logged in, tables visible |
| Migrations | `php artisan migrate:status` | all `Ran` |
| Laravel | http://127.0.0.1:8000/api/v1/health | `"database":"up"` |
| Redis | `docker compose exec redis redis-cli ping` | `PONG` |
| Horizon | `docker compose exec horizon php artisan horizon:status` | `Horizon is running.` |
| Tests | `cd backend && ./vendor/bin/pest` | all pass |

## 9. Troubleshooting

| Problem | Fix |
| --- | --- |
| `failed to connect to the docker API … dockerDesktopLinuxEngine` | Docker Desktop isn't running. Start it and wait until it says "Engine running". |
| `Bind for 127.0.0.1:3307 failed: port is already allocated` | Another MySQL uses 3307. Stop it, or change the left side of `"127.0.0.1:3307:3306"` and `DB_PORT`. |
| Port 8000 in use when starting the `app` profile | Stop `php artisan serve` (or the reverse). |
| `SQLSTATE[HY000] [2002] Connection refused` on the host | `docker compose ps`: wait for mysql `(healthy)`. Check `DB_HOST=127.0.0.1`, `DB_PORT=3307`. |
| `getaddrinfo for mysql failed` on the host | `DB_HOST=mysql` only works inside Docker. On the host use `127.0.0.1:3307`. |
| `Access denied for user 'root'` | The volume was created with a different `MYSQL_ROOT_PASSWORD`; the password is only applied on first start. Use the original password, or ask before recreating the volume (deletes data). |
| `consultsense_ai_testing` missing | The init script only runs on an empty volume. Create it: `docker compose exec mysql mysql -uroot -p -e "CREATE DATABASE consultsense_ai_testing CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci"` |
| phpMyAdmin "Cannot log in to the MySQL server" | MySQL is still starting; wait for `(healthy)`. phpMyAdmin must use host `mysql`, not `localhost`. |
| Redis errors on the host | `REDIS_CLIENT=predis`, `REDIS_HOST=127.0.0.1`, and the redis container running. |
| `The [pcntl] extension is required` running Horizon on Windows | Expected. Run Horizon with `docker compose --profile horizon up -d`. |
| Queued jobs never run | Start a worker: Horizon in Docker, or `php artisan queue:work` on the host. |
| Changes to `backend/Dockerfile` not applied | `docker compose --profile app build` |
