# Roadmap Hub

A web app where users of a product propose ideas and vote on them, while the team prioritizes the ideas with RICE scoring and publishes a public roadmap and changelog.

Roadmap Hub is also a learning project: it is built stage by stage to practice the full path of a backend developer, from the first Express route to a production deployment.

> 🚧 **Status: early development.** The Express + TypeScript server runs, connects to PostgreSQL and applies SQL migrations (5 tables). Registration and login with JWT access tokens work, admins can create products and change idea statuses, and any logged-in user can create ideas and vote for them; listing ideas and removing a vote are not built yet.

## Planned features

- Submit ideas and vote for them
- RICE prioritization (Reach, Impact, Confidence, Effort) to rank ideas
- Public roadmap board with idea statuses (for example `New`, `Planned`)
- Changelog of shipped changes

## Tech stack

Used now:

| Area | Tools |
| --- | --- |
| Backend | Node.js, TypeScript, Express, zod (request validation), bcryptjs (password hashing), jsonwebtoken (JWT access tokens) |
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
        middleware/       # error handler, request validation, requireAuth, requireRole
        errors/           # AppError class
        db/               # connection pool, migration runner, seed script
        schemas/          # zod request schemas
        services/         # business logic
      db/migrations/      # numbered SQL migrations
      docker-compose.yml  # PostgreSQL for local development
  docs/
    images/               # screenshots used in this README
```

Planned: `apps/web` (React + Vite) and `.github/workflows/ci.yml`.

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

Available scripts: `npm run dev` (server with watch mode), `npm run migrate` (apply migrations), `npm run seed` (fill the database with demo data, see [Seed data](#seed-data)).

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
| `JWT_SECRET` | yes | `change_me_to_a_long_random_string` | Secret used to sign and verify access tokens. Use a long random string, keep it only in `.env` and never commit it. |
| `JWT_EXPIRES_IN` | no | `1h` | Access token lifetime, for example `15m`, `1h` or `7d` (defaults to `1h`) |

Generate a secret for `JWT_SECRET`:

```bash
node -p "require('crypto').randomBytes(48).toString('hex')"
```

## API

| Method | Path | Description |
| --- | --- | --- |
| GET | `/health` | Checks that the server is running and the database responds. Returns `{"status":"ok"}`, or `503` if the database is unavailable. |
| POST | `/auth/register` | Registers a new user with email and password. Returns `201` with `{ "id", "email", "role" }`. |
| POST | `/auth/login` | Logs in with email and password. Returns `200` with `{ "token" }`. |
| GET | `/auth/me` | Protected. Returns the current user `{ "id", "email", "role" }`. Requires `Authorization: Bearer <token>`. |
| PATCH | `/ideas/:id/status` | Admin only. Changes the status of an idea and returns the updated idea. |
| POST | `/products` | Admin only. Creates a product owned by the current user. Returns `201` with `{ "id", "name", "slug", "owner_id" }`. |
| POST | `/products/:slug/ideas` | Protected. Creates an idea for a product on behalf of the current user. Returns `201` with the created idea. |
| POST | `/ideas/:id/vote` | Protected. Adds the current user's vote for an idea. Returns `201` with `{ "user_id", "idea_id", "created_at" }`. |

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

### POST /auth/login

Request body:

```json
{ "email": "user@example.com", "password": "password123" }
```

The email is trimmed and lowercased, the same way as on registration. On success the API returns a signed JWT access token:

```json
{ "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..." }
```

The token contains only the user `id` and `role` (plus the standard `iat` and `exp` fields) and expires after `JWT_EXPIRES_IN`. A token can be read by anyone, but it cannot be forged without `JWT_SECRET`.

| Status | When |
| --- | --- |
| 200 | Login succeeded, token returned |
| 400 | Missing or invalid email or password field |
| 401 | Wrong email or wrong password |

A wrong password and an unknown email return the same response, so the API does not reveal which emails are registered:

```json
{ "error": "Invalid email or password" }
```

### GET /auth/me

A protected route that returns the user the token belongs to. Send the token from `/auth/login` in the `Authorization` header:

```bash
curl http://localhost:3000/auth/me -H "Authorization: Bearer <token>"
# {"id":1,"email":"user@example.com","role":"user"}
```

| Status | When |
| --- | --- |
| 200 | Valid token |
| 401 | No `Authorization: Bearer` header, or the token is invalid, tampered with or expired |

### PATCH /ideas/:id/status

Changes the status of an idea. Only admins can call it (see [Roles](#roles)). `:id` is the idea id, a positive integer.

Request body:

```json
{ "status": "planned" }
```

`status` must be one of `new`, `planned`, `in_progress`, `shipped`.

Success (`200 OK`), the updated idea:

```json
{
  "id": 1,
  "product_id": 1,
  "author_id": 1,
  "title": "Dark theme",
  "description": null,
  "status": "planned",
  "reach": null,
  "impact": null,
  "confidence": null,
  "effort": null
}
```

Example (PowerShell), where `$token` belongs to an admin:

```powershell
Invoke-RestMethod -Method Patch -Uri http://localhost:3000/ideas/1/status -Headers @{ Authorization = "Bearer $token" } -ContentType "application/json" -Body '{"status":"planned"}'
```

| Status | When |
| --- | --- |
| 200 | Status changed |
| 400 | `status` is missing or not in the list, or `:id` is not a valid id |
| 401 | Missing, invalid or expired token |
| 403 | The user is not an admin |
| 404 | No idea with this id |

### POST /products

Creates a product. Only admins can call it (see [Roles](#roles)).

Request body:

```json
{ "name": "My Product", "slug": "my-product" }
```

Rules: `name` must be a non-empty string (it is trimmed); `slug` must be unique and may contain only lowercase Latin letters and digits, separated by single hyphens (`-demo`, `demo-` and `my--product` are rejected). The slug is not corrected automatically: `My-Product` is rejected.

Success (`201 Created`), the created product:

```json
{ "id": 2, "name": "My Product", "slug": "my-product", "owner_id": 1 }
```

`owner_id` is the id of the user from the token. It cannot be set in the request body.

Example (PowerShell), where `$token` belongs to an admin:

```powershell
Invoke-RestMethod -Method Post -Uri http://localhost:3000/products -Headers @{ Authorization = "Bearer $token" } -ContentType "application/json" -Body '{"name":"My Product","slug":"my-product"}'
```

| Status | When |
| --- | --- |
| 201 | Product created |
| 400 | `name` is missing or empty, or `slug` is missing or has an invalid format |
| 401 | Missing, invalid or expired token |
| 403 | The user is not an admin |
| 409 | A product with this slug already exists |

### POST /products/:slug/ideas

Creates an idea for a product. Any logged-in user can call it, the admin role is not required. `:slug` is the slug of an existing product.

Request body:

```json
{ "title": "Dark theme", "description": "Easier on the eyes at night" }
```

Rules: `title` must be a non-empty string; `description` is an optional string and is returned as `null` if it is not sent. Both are trimmed.

Success (`201 Created`), the created idea:

```json
{
  "id": 10,
  "product_id": 1,
  "author_id": 2,
  "title": "Dark theme",
  "description": "Easier on the eyes at night",
  "status": "new",
  "reach": null,
  "impact": null,
  "confidence": null,
  "effort": null
}
```

`author_id` is the id of the user from the token, and a new idea always gets the status `new`. Neither can be set in the request body: extra fields are ignored.

Example (PowerShell), where `$token` belongs to any user:

```powershell
Invoke-RestMethod -Method Post -Uri http://localhost:3000/products/demo/ideas -Headers @{ Authorization = "Bearer $token" } -ContentType "application/json" -Body '{"title":"Dark theme","description":"Easier on the eyes at night"}'
```

| Status | When |
| --- | --- |
| 201 | Idea created |
| 400 | `title` is missing or empty, or `description` is not a string |
| 401 | Missing, invalid or expired token |
| 404 | No product with this slug |

### POST /ideas/:id/vote

Adds a vote for an idea. Any logged-in user can call it, the admin role is not required. `:id` is the idea id, a positive integer. The request has no body.

Success (`201 Created`), the created vote:

```json
{ "user_id": 2, "idea_id": 10, "created_at": "2026-12-29T10:00:00.000Z" }
```

`user_id` is the id of the user from the token. It cannot be set in the request body.

Each user can vote for an idea only once. The database enforces this with the primary key `(user_id, idea_id)` of the `votes` table, so two simultaneous requests cannot create two votes.

Example (PowerShell), where `$token` belongs to any user:

```powershell
Invoke-RestMethod -Method Post -Uri http://localhost:3000/ideas/10/vote -Headers @{ Authorization = "Bearer $token" }
```

| Status | When |
| --- | --- |
| 201 | Vote added |
| 400 | `:id` is not a valid id |
| 401 | Missing, invalid or expired token |
| 404 | No idea with this id |
| 409 | The user has already voted for this idea |

### Authentication

Routes that need a logged-in user use the `requireAuth` middleware (`src/middleware/require-auth.ts`). It reads the `Authorization: Bearer <token>` header, verifies the token signature and expiry, and puts `{ id, role }` into `req.user`. Without a valid token it responds with `401`.

Example (PowerShell):

```powershell
$r = Invoke-RestMethod -Method Post -Uri http://localhost:3000/auth/login -ContentType "application/json" -Body '{"email":"user@example.com","password":"password123"}'
Invoke-RestMethod -Uri http://localhost:3000/auth/me -Headers @{ Authorization = "Bearer $($r.token)" }
```

### Roles

Every user has a role: `user` (the default, given on registration) or `admin`. Routes reserved for admins use `requireRole("admin")` (`src/middleware/require-role.ts`) after `requireAuth`, and respond with `403` to everyone else. The order matters: `requireRole` reads `req.user`, which `requireAuth` sets.

There is no endpoint for creating admins yet. For local development, log in as the demo admin from [Seed data](#seed-data), or change the role directly in the database (use your `DB_USER` and `DB_NAME`):

```bash
docker exec roadmap-hub-db psql -U roadmap -d roadmap_hub -c "UPDATE users SET role = 'admin' WHERE email = 'user@example.com';"
```

The role is stored inside the token at login, so log in again after changing it. A token issued earlier keeps the old role until it expires.

### Error format

All errors are returned as JSON in one format:

```json
{ "error": "Route not found" }
```

| Status | When |
| --- | --- |
| 400 | Invalid request body or id, or malformed JSON |
| 401 | Not authenticated: wrong login credentials, or a missing, invalid or expired token |
| 403 | Authenticated, but the role does not allow the action |
| 404 | Unknown route, or idea or product not found |
| 409 | Conflict, e.g. email already registered, product slug already exists or the user has already voted for the idea |
| 500 | Unexpected server error (details are logged on the server only) |

## Database

PostgreSQL schema is created by numbered SQL files in `apps/api/db/migrations`. The migration runner records applied files in the `schema_migrations` table, so running it again skips what is already applied.

Current tables: `users`, `products`, `ideas`, `votes`, `comments`.

## Seed data

`npm run seed` fills the database with demo data for development and for showing the app at a Sprint Review, so you do not have to create everything by hand.

> ⚠️ **For local development only.** The demo accounts share a public password. The script refuses to run when `NODE_ENV=production`.

Run it from `apps/api` after the database is up and migrations are applied:

```bash
npm run migrate
npm run seed
```

What it creates:

- 3 users: 1 admin and 2 regular users
- 1 product (`demo`) owned by the admin
- 9 ideas in all four statuses (`new`, `planned`, `in_progress`, `shipped`), some with RICE values (reach, impact, confidence, effort)
- 8 votes and 5 comments

Demo accounts (password for all of them: `demo1234`):

| Email | Role |
| --- | --- |
| `admin@demo.test` | `admin` |
| `alice@demo.test` | `user` |
| `bob@demo.test` | `user` |

The seed is safe to run again. Users, the product and votes are inserted with `ON CONFLICT DO NOTHING`. Ideas and comments have no unique key, so they are skipped when the `demo` product already has ideas. Everything runs in one transaction: if something fails, nothing is saved. To start from scratch, clear the database (`docker compose down -v`), then run `npm run migrate` and `npm run seed` again.

## Troubleshooting

**`Missing environment variable: DB_...`** — the `.env` file is missing or incomplete. Make sure you created it from `.env.example` and run the commands from `apps/api`.

**Port 5432 is already in use** — another PostgreSQL is running on your machine. Set a different `DB_PORT` in `.env` (for example `5433`) and run `docker compose up -d` again.

**The API cannot connect to the database** — check that the container is running with `docker compose ps`, and look at its logs with `docker compose logs db`. If you changed `DB_USER`, `DB_PASSWORD` or `DB_NAME` after the first start, remove the old volume with `docker compose down -v` and start again (this deletes local data).

## Development process

The project is also run like a small product team: work is planned in two-week sprints in Jira, the backlog is prioritized with MoSCoW, scope changes go through change requests, and requirements and planning documents are kept in Confluence. The Jira board and Confluence space are private, so here are a few screenshots (the working documents are in Ukrainian).

**Sprint board in Jira** — the end of Sprint 1, all 9 tasks are done:

![Jira board of Sprint 1](docs/images/jira-board.png)

**Sprint backlog** — sprint goal, epics, statuses and story points (27 of 27 completed):

![Sprint 1 backlog in Jira](docs/images/jira-sprint-backlog.png)

**Roadmap and project documents in Confluence** — PRD, SRS, risk register, change log, and a folder for each sprint with its planning, daily updates, status reports, review and retrospective:

![Roadmap page and document tree in Confluence](docs/images/confluence-roadmap.png)

<details>
<summary>Example of a change request (CR-003)</summary>

![Change request CR-003 in Confluence](docs/images/confluence-change-request.png)

</details>

## License

[MIT](LICENSE)

## Author

Tymofii Stukalo ([@timstt](https://github.com/timstt))
