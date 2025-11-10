This document explains how to export your local Postgres data (from the Docker Compose `postgres` service) and import it into a Neon Postgres database.

IMPORTANT: do not commit or share your real credentials. Use the example placeholders below and copy commands into your shell.

1) Create a dump from the local Postgres (Docker Compose)

- Recommended: use `docker-compose exec` to run `pg_dump` inside the running postgres container and stream the output to the host filesystem.

PowerShell / bash (text SQL dump):

```powershell
# Create a plain SQL dump (recommended for portability)
docker-compose exec -T postgres pg_dump -U postgres -d taskmanager > taskmanager.sql
```

This writes `taskmanager.sql` to your current host directory.

If you prefer a compressed/custom format (binary):

```powershell
docker-compose exec -T postgres pg_dump -U postgres -d taskmanager -F c -b -v -f /tmp/taskmanager.dump
# copy the dump file from container to host
docker cp $(docker-compose ps -q postgres):/tmp/taskmanager.dump ./taskmanager.dump
```

2) Import the dump into Neon

Neon requires SSL. Use the Neon `DATABASE_URL` (it typically includes `?sslmode=require`).

If you have `psql` installed locally:

```powershell
psql "postgresql://<user>:<pass>@ep-xxxxx.region.aws.neon.tech/<dbname>?sslmode=require" -f taskmanager.sql
```

If you don't have `psql` locally, use the official Postgres docker image to run the import (this runs a temporary container that has psql):

```powershell
# Using plain SQL dump
docker run --rm -v ${PWD}:/work -w /work postgres:14-alpine sh -c \
  "psql \"postgresql://<user>:<pass>@ep-xxxxx.region.aws.neon.tech/<dbname>?sslmode=require\" -f /work/taskmanager.sql"

# Using binary dump (pg_restore)
docker run --rm -v ${PWD}:/work -w /work postgres:14-alpine sh -c \
  "pg_restore --verbose --clean --no-acl --no-owner -h ep-xxxxx.region.aws.neon.tech -U <user> -d <dbname> /work/taskmanager.dump --dbname=\"postgresql://<user>:<pass>@ep-xxxxx.region.aws.neon.tech/<dbname>?sslmode=require\""
```

3) Post-import checks

- Confirm tables exist using a psql query or Neon dashboard.
- Start backend with `DATABASE_URL` set and check `GET /api/health`.
- Test login, projects, teams, and tasks flows.

Notes & troubleshooting

- If you see SSL certificate errors, ensure `?sslmode=require` is present. Our server config sets `rejectUnauthorized: false` by default for convenience; for production you should configure proper CA checks.
- If you see "too many connections" errors after migrating, reduce pool size (`DB_POOL_MAX`) or use Neon pooling/proxy recommendations.

If you want, paste your Neon `DATABASE_URL` (or just confirm it from your `.env`) and I can print the exact commands with values filled in so you can copy/paste them.
