# Roadmap Hub

A web app where users of a product propose ideas and vote on them, while the team prioritizes the ideas with RICE scoring and publishes a public roadmap and changelog.

Roadmap Hub is also a learning project: it is built stage by stage to practice the full path of a backend developer, from the first Express route to a production deployment.

> 🚧 **Status: early development.** The Express + TypeScript server runs, connects to PostgreSQL and applies SQL migrations (5 tables). User-facing features (ideas, votes, auth) are not built yet.

## Planned features

- Submit ideas and vote for them
- RICE prioritization (Reach, Impact, Confidence, Effort) to rank ideas
- Public roadmap board with idea statuses (for example `New`, `Planned`)
- Changelog of shipped changes

## Tech stack (planned)

| Area | Tools |
| --- | --- |
| Backend | Node.js, TypeScript, Express |
| Databases | PostgreSQL (main data), Redis (cache), MongoDB (activity feed) |
| Frontend | React, Vite |
| Testing | Vitest, supertest |
| DevOps | Docker, GitHub Actions |

## Development stages

- [x] 0. Setup: Node.js, Git, repository
- [x] 1. JS/TS basics and the first server
- [ ] 2. Own REST API
- [ ] 3. PostgreSQL (schema and migrations done)
- [ ] 4. Authentication
- [ ] 5. Transactions, ACID and SQL performance
- [ ] 6. Testing
- [ ] 7. External APIs
- [ ] 8. React interface
- [ ] 9. NoSQL, BASE, caching and security
- [ ] 10. Background jobs, file uploads, webhooks and search
- [ ] 11. Production: Docker, CI, deployment

## Repository structure

```
roadmap-hub/
  apps/
    api/
      src/              # Express + TypeScript (app, config, routes, db)
      db/migrations/    # numbered SQL migrations
      docker-compose.yml  # PostgreSQL for local development
```

Planned: `apps/web` (React + Vite), `docs/` and `.github/workflows/ci.yml`.

## Running the project

Requirements: Node.js, Docker.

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

## Database

PostgreSQL schema is created by numbered SQL files in `apps/api/db/migrations`. The migration runner records applied files in the `schema_migrations` table, so running it again skips what is already applied.

Current tables: `users`, `products`, `ideas`, `votes`, `comments`.

## Author

Tymofii Stukalo ([@timstt](https://github.com/timstt))
