# Roadmap Hub

A web app where users of a product propose ideas and vote on them, while the team prioritizes the ideas with RICE scoring and publishes a public roadmap and changelog.

Roadmap Hub is also a learning project: it is built stage by stage to practice the full path of a backend developer, from the first Express route to a production deployment.

> 🚧 **Status: early development.** The Express + TypeScript server runs, connects to PostgreSQL and applies SQL migrations (5 tables). User-facing features (ideas, votes, auth) are not built yet.

## Planned features

- Submit ideas and vote for them
- RICE prioritization (Reach, Impact, Confidence, Effort) to rank ideas
- Public roadmap board with idea statuses (for example `New`, `Planned`)
- Changelog of shipped changes

## Tech stack

Used now:

| Area | Tools |
| --- | --- |
| Backend | Node.js, TypeScript, Express, zod (request validation) |
| Database | PostgreSQL (SQL migrations, `pg`) |
| DevOps | Docker Compose (local PostgreSQL) |

Planned:

| Area | Tools |
| --- | --- |
| Databases | Redis (cache), MongoDB (activity feed) |
| Frontend | React, Vite |
| Testing | Vitest, supertest |
| DevOps | GitHub Actions, deployment |

## Repository structure

```
roadmap-hub/
  apps/
    api/
      src/                # Express + TypeScript
        routes/           # route handlers
        middleware/       # error handler, request validation
        errors/           # AppError class
        db/               # connection pool, migration runner
        services/         # business logic (planned)
      db/migrations/      # numbered SQL migrations
      docker-compose.yml  # PostgreSQL for local development
```

Planned: `apps/web` (React + Vite), `docs/` and `.github/workflows/ci.yml`.

## Running the project

Requirements:

- Node.js 18 or newer (minimum required by Express 5) with npm
- Docker with Docker Compose v2 (the `docker compose` command)

All commands are run from `apps/api`:

```bash
cd apps/api
cp .env.example .env        # then set DB_PASSWORD in .env
docker compose up -d        # PostgreSQL 16 in a container
npm install
npm run migrate             # apply SQL migrations from db/migrations
npm run dev                 # start the API with auto-reload
```

Check that the server and the database respond:

```bash
curl http://localhost:3000/health
# {"status":"ok"}
```

Available scripts: `npm run dev` (server with watch mode), `npm run migrate` (apply migrations).

### Environment variables

Set in `apps/api/.env` (copy it from `.env.example`). The server will not start if a required variable is missing.

| Variable | Required | Example | Description |
| --- | --- | --- | --- |
| `PORT` | no | `3000` | Port the API listens on (defaults to `3000`) |
| `DB_HOST` | yes | `localhost` | PostgreSQL host |
| `DB_PORT` | yes | `5432` | PostgreSQL port, also the port Docker publishes on your machine |
| `DB_USER` | yes | `roadmap` | PostgreSQL user |
| `DB_PASSWORD` | yes | `change_me` | PostgreSQL password, set your own |
| `DB_NAME` | yes | `roadmap_hub` | Database name |

## API

| Method | Path | Description |
| --- | --- | --- |
| GET | `/health` | Checks that the server is running and the database responds. Returns `{"status":"ok"}`, or `503` if the database is unavailable. |
| POST | `/auth/register` | Registers a new user with email and password. Returns `201` with `{ "id", "email", "role" }`. |

More endpoints will be added as the API grows.

### POST /auth/register

Request body:

```json
{ "email": "user@example.com", "password": "password123" }
```

Rules: the email must be valid (it is trimmed and lowercased) and unique; the password must be 8–72 characters. The password is stored only as a bcrypt hash and is never returned.

Success (`201 Created`):

```json
{ "id": 1, "email": "user@example.com", "role": "user" }
```

| Status | When |
| --- | --- |
| 201 | User created |
| 400 | Invalid email or password shorter than 8 characters |
| 409 | Email is already registered |

### Error format

All errors are returned as JSON in one format:

```json
{ "error": "Route not found" }
```

| Status | When |
| --- | --- |
| 400 | Invalid request body or malformed JSON |
| 409 | Conflict, e.g. email already registered |
| 404 | Unknown route |
| 500 | Unexpected server error (details are logged on the server only) |

## Database

PostgreSQL schema is created by numbered SQL files in `apps/api/db/migrations`. The migration runner records applied files in the `schema_migrations` table, so running it again skips what is already applied.

Current tables: `users`, `products`, `ideas`, `votes`, `comments`.

## Troubleshooting

**`Missing environment variable: DB_...`** — the `.env` file is missing or incomplete. Make sure you created it from `.env.example` and run the commands from `apps/api`.

**Port 5432 is already in use** — another PostgreSQL is running on your machine. Set a different `DB_PORT` in `.env` (for example `5433`) and run `docker compose up -d` again.

**The API cannot connect to the database** — check that the container is running with `docker compose ps`, and look at its logs with `docker compose logs db`. If you changed `DB_USER`, `DB_PASSWORD` or `DB_NAME` after the first start, remove the old volume with `docker compose down -v` and start again (this deletes local data).

## Development process

The project is also run like a small product team: work is planned in two-week sprints in Jira, the backlog is prioritized with MoSCoW, scope changes go through change requests, and requirements and planning documents are kept in Confluence. The Jira board and Confluence space are private.

## License

[MIT](LICENSE)

## Author

Tymofii Stukalo ([@timstt](https://github.com/timstt))
