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

## Planned repository structure

```
roadmap-hub/
  apps/
    api/          # Express + TypeScript
    web/          # React + Vite
  docs/           # notes, schema, decisions
  docker-compose.yml
  .github/workflows/ci.yml
```

## Running the project

Setup instructions will be added once the API is in place.

## Author

Tymofii Stukalo ([@timstt](https://github.com/timstt))
