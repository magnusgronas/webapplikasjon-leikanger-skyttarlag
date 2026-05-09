# Running the integration tests

`test/integration/` boots a Postgres + PostgREST stack in Docker, applies the production schema, and runs the dugnad route handlers against it.

## Prerequisites

- Docker daemon running (Docker Desktop, OrbStack, Colima, or equivalent). Install one if `docker info` fails: https://docs.docker.com/get-docker/
- Node 20+ and `pnpm`

## Commands

```bash
# unit suite only, no Docker needed
pnpm test

# integration suite against the container stack
pnpm test:integration
```

First run pulls the two images.

## What runs

Each file in `test/integration/` starts its own stack in `beforeAll`, applies `test/integration/schema.sql`, then seeds a club, members, and a task in `beforeEach`. `resetData` truncates the app tables between tests. The stack is torn down in `afterAll`.

The schema matches production. PostgREST runs alongside Postgres so route handlers use a real `PostgrestClient`. Per-test JWTs from `test/integration/jwt.ts` set `auth.uid()` so RLS resolves.

## Writing a new integration test

Copy `test/integration/toggle-route.integration.test.ts`. The pattern:

1. Mock the auth guard (`requireDugnadMember` or `resolveDugnadAdminTask`) so it returns a real `PostgrestClient` pointed at `stack.postgrestUrl`.
2. Seed fixtures via `stack.pool.query(...)`. Use parameterized queries.
3. Call the route handler with a `Request` and route context.
4. Assert on the HTTP response and the database state.

## Troubleshooting

```bash
# verify Docker is reachable from the shell vitest runs in
docker info

# pre-pull images
docker pull postgres:17-alpine
docker pull postgrest/postgrest:v12.2.3

# remove containers left behind by a crashed run
docker ps --filter "label=org.testcontainers" --format '{{.ID}}' | xargs -r docker rm -f
```

## Updating the schema

`test/integration/schema.sql` is what the test container loads. When the live Supabase schema changes, regenerate the affected section with `supabase db dump`, and update the file. The script must run on a fresh `postgres:17-alpine`. Validate locally:

```bash
docker run --rm -d --name schema-check -e POSTGRES_PASSWORD=test -e POSTGRES_DB=test \
  -p 55432:5432 postgres:17-alpine
docker cp test/integration/schema.sql schema-check:/tmp/schema.sql
docker exec schema-check psql -U postgres -d test -v ON_ERROR_STOP=1 -f /tmp/schema.sql
docker stop schema-check
```
