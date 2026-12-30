# Deployment

`docker-compose.prod.yml` runs everything on one Linux server: web server with the built React app, PHP, queue workers, scheduler, AI service, MySQL and Redis. Only the web server is reachable, on `127.0.0.1:8088`.

You need Docker with Compose, 4 GB of memory, a domain name, and a mail server account.

## First start

```bash
cp .env.production.example .env.production      # fill in every empty value
alias dc='docker compose -f docker-compose.prod.yml --env-file .env.production'
dc up -d --build
dc exec app php artisan migrate --force --seed
dc exec app php artisan app:create-admin you@example.org
```

## HTTPS

Put a proxy with a certificate in front. It must set `X-Forwarded-Proto` and `X-Forwarded-For`, because Laravel uses them for links and rate limits. With [Caddy](https://caddyserver.com), which gets the certificate itself, the whole file is:

```caddyfile
consult.example.org {
    reverse_proxy 127.0.0.1:8088
}
```

Login does not work over plain HTTP: the session cookie is sent only over HTTPS.

## Update

```bash
scripts/backup.sh && git pull && dc up -d --build
dc exec app php artisan migrate --force
```

To go back, check out the previous version and build again. If the update contained a migration, restore the backup too.

## Backup and recovery

```bash
scripts/backup.sh /srv/backups       # database + uploaded documents, checked, kept 14 days (KEEP_DAYS)
scripts/restore.sh /srv/backups/20261230T020000Z
```

Every night, with cron: `0 2 * * * cd /srv/consultsense && scripts/backup.sh /srv/backups`

Copy the folder to another machine, and keep `.env.production` somewhere safe as well: without `APP_KEY` encrypted sessions and links stop working. Try a restore on a spare machine now and then. The trained model and report drafts are not in the backup; the model is trained again at the first start.

If the server is lost: install Docker on a new one, copy the repository, `.env.production` and the last backup, run the first start without `--seed`, then the restore script.

## Monitoring

| What | Where |
|---|---|
| Is it up? | `GET /api/v1/health` answers 503 when the database is down. Point an uptime service at it |
| Services, AI queue, failures, speed | *System & Audit* in the app |
| Jobs and failed jobs | `/horizon` (administrators) |
| Logs | `dc logs -f app horizon ai-service` |
| Anomalies in the comments | *Alerts*, checked every hour |

No error-tracking service is connected.

## Security checklist

- `APP_DEBUG` is off and every secret is random. `.env.production` is readable only by you (`chmod 600`).
- Only ports 80, 443 and SSH are open.
- If `LLM_PROVIDER` is not `none`, comments go to that company, without emails, phone and ID numbers but with the rest of the text. Say so in your privacy notice first.
