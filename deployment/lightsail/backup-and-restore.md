# PostgreSQL Backup and Restore (AWS Lightsail)

All commands run from `deployment/lightsail/` on the Lightsail host.

## Create a backup

```bash
mkdir -p ~/backups
docker compose --env-file .env -f docker-compose.prod.yml exec -T postgres \
  pg_dump -U "${POSTGRES_USER:-postgres}" -d "${POSTGRES_DB:-release_checklist}" \
  --format=custom > ~/backups/release_checklist_$(date +%Y%m%d_%H%M%S).dump
```

## Optional: daily cron backup (retain 7 days)

```bash
0 3 * * * cd /opt/release-checklist-api/deployment/lightsail && set -a && . ./.env && set +a && docker compose --env-file .env -f docker-compose.prod.yml exec -T postgres pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" --format=custom > ~/backups/release_checklist_$(date +\%Y\%m\%d).dump && find ~/backups -name "release_checklist_*.dump" -mtime +7 -delete
```

## Restore a backup

> **Warning:** Restoring with `--clean` drops and recreates existing objects in `release_checklist`.

```bash
BACKUP_FILE=~/backups/release_checklist_YYYYMMDD_HHMMSS.dump

docker compose --env-file .env -f docker-compose.prod.yml exec -T postgres \
  pg_restore -U "${POSTGRES_USER:-postgres}" -d "${POSTGRES_DB:-release_checklist}" \
  --clean --if-exists < "${BACKUP_FILE}"
```

## Verify after restore

```bash
docker compose --env-file .env -f docker-compose.prod.yml exec postgres \
  psql -U "${POSTGRES_USER:-postgres}" -d "${POSTGRES_DB:-release_checklist}" \
  -c "SELECT COUNT(*) FROM releases;"
```
