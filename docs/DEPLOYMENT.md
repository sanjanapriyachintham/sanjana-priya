# Northstar deployment runbook

## Status and scope

This is the runbook for an independent Railway deployment of the Northstar application from [`sanjanapriyachintham/sanjana-priya`](https://github.com/sanjanapriyachintham/sanjana-priya), branch `main`. The existing Manus deployment remains unchanged.

The external deployment is **not verified live yet**. Treat setup as pending until an authorized owner has access to the GitHub/Railway account, confirms the runtime settings, installs the source, and verifies the Manus OAuth and AI configuration. No Railway URL is claimed in this document.

On 2026-12-04, local typecheck, all 13 unit tests, and the production build passed. The GitHub export commit was prepared locally, but GitHub rejected both Git push and the native content API with HTTP 403 (`Resource not accessible by integration`); the remote repository was not changed. Repository contents write permission and workflow write permission must be granted to the authorized integration for this repository before the source/CI can be uploaded. Railway was enabled without a usable API credential in the execution environment, and its authenticated reads returned `Not Authorized`. Supply a workspace-scoped token through the secure Railway API settings, not chat. No Railway service or database was created, and no GitHub Actions run has been verified.

The supplied container is the production contract:

- Node.js 22 (`node:22-bookworm-slim`)
- pnpm 10.18.0, installed by the Dockerfile
- build output in `dist/public` and `dist/index.js`
- Express starts with `node dist/index.js` and listens on `PORT` (Docker default `3000`)
- the application serves the frontend and `/api/*` routes from the same process

Do not replace this with static hosting: login, database persistence, and AI planning require the full Express service.

## 1. CI gate in GitHub

Add or confirm a GitHub Actions workflow for this repository with these triggers:

- `pull_request`
- `push` to `main`

The workflow should run, in order:

```bash
corepack enable
corepack prepare pnpm@10.18.0 --activate
pnpm install --frozen-lockfile
pnpm check
pnpm test
pnpm build
```

The CI job needs no production secrets, database URL, OAuth credentials, or AI key. Tests use mocks where appropriate; CI does not prove that the live OAuth callback, database, or AI provider is configured.

In Railway, use the native GitHub integration and enable **Wait for CI** for the service. Pushes to `main` must have the GitHub workflow above; Wait for CI gates the Railway deployment on the repository's Actions workflows. Keep the workflow and Railway source branch aligned so a successful CI run corresponds to the commit Railway deploys.

## 2. Railway project and service settings

Create or select the authorized Railway project and connect the GitHub repository using the native GitHub source integration:

| Setting | Value |
|---|---|
| Repository | `sanjanapriyachintham/sanjana-priya` |
| Branch | `main` |
| Root directory | `/` |
| Builder / config | Dockerfile |
| Dockerfile path | `Dockerfile` |
| Start command | `node dist/index.js` |
| Healthcheck path | `/api/health` |
| Healthcheck timeout | `300` seconds |
| Restart policy | `ON_FAILURE` |
| Maximum restarts | `3` |
| Replicas | `1` |
| Pre-deploy command | `pnpm db:migrate` (only after the database gate below is satisfied) |

The Dockerfile already installs with the frozen lockfile and runs `pnpm build`; do not add a second build or a different entrypoint in Railway. The app honors Railway's `PORT`; the Dockerfile's `3000` is the default.

Do not add a deprecated `railway.json`. Prefer the native service and dashboard settings above.

### Database gate for the pre-deploy command

Provision a **new, dedicated MySQL-compatible database** for this external service. Before enabling the pre-deploy command:

1. Obtain explicit authorization from the owner to create/use that database.
2. Set `DATABASE_URL` to the new database only.
3. Confirm it is not the current shared Manus production database and that no live data has been copied or exported.
4. Take the provider's normal backup/snapshot if available.
5. Run `pnpm db:migrate` through the Railway pre-deploy command.

`pnpm db:migrate` requires `DATABASE_URL` and applies the checked-in Drizzle migrations. It is not a reset command. Do not use `pnpm db:push` in deployment, delete migration history, or point this service at shared production data.

## 3. Required Railway variables

Set these in Railway's service Variables, using values issued for the authorized deployment/project:

```text
DATABASE_URL
MANUS_PROJECT_ID
MANUS_JWT_SECRET
MANUS_OAUTH_PORTAL_URL
MANUS_OAUTH_API_URL
MANUS_API_URL
MANUS_API_KEY
```

Keep database credentials, `MANUS_JWT_SECRET`, and `MANUS_API_KEY` server-side. Do not commit them, place them in GitHub Actions, put them in a `.env` file in the repository, or expose them through `VITE_*` variables. Do not invent values or reuse another project's signing secret. `PORT` is runtime configuration and is not a substitute for any of the required variables.

The browser receives only the application's whitelisted public configuration. In particular, never expose `DATABASE_URL`, `MANUS_JWT_SECRET`, or `MANUS_API_KEY` in client code or logs.

## 4. OAuth and AI configuration gate

The OAuth callback is:

```text
https://<the-authorized-deployed-origin>/api/oauth/callback
```

After Railway provides the actual HTTPS origin, confirm that the project's supported OAuth redirect policy accepts that exact origin/callback. External origins are not automatically authorized; do not assume there is a self-service allowlist control. If external callbacks are unsupported, full account functionality remains blocked until an authorized authentication integration change is made. The `MANUS_PROJECT_ID`, `MANUS_JWT_SECRET`, `MANUS_OAUTH_PORTAL_URL`, and `MANUS_OAUTH_API_URL` values must belong to a compatible authorized configuration. Do not bypass authentication, fake a student identity, or weaken cookie/session validation to make a callback pass.

AI calls use `MANUS_API_URL` and `MANUS_API_KEY`. Before functional testing, verify that the configured project can list/use the model requested by the current server code and that structured output/reasoning parameters are supported. Real AI calls can consume project allowance; use mocks in repeated CI tests and do not substitute a fabricated successful plan for an AI failure.

## 5. Deployment and verification checklist

1. Confirm the GitHub workflow passes on the exact `main` commit to be deployed.
2. Confirm Railway is connected to the repository/branch above, **Wait for CI** is enabled, and the service settings match this document.
3. Confirm the dedicated MySQL database and its backup/authorization gate, then enable/run `pnpm db:migrate` as the pre-deploy command.
4. Add the required Railway variables without printing their values.
5. Deploy from `main`; record the actual Railway-provided HTTPS URL only after the owner confirms it.
6. Verify HTTP behavior without creating student data:
   - `GET /api/health` returns HTTP 200 and `{ "status": "ok" }`.
   - `/` and the application page routes return the expected HTML, and referenced assets load from `dist/public`.
   - An unauthenticated request to a known protected read/API route is rejected; do not disable auth to make it succeed.
   - Database migration completion and connectivity are confirmed using deployment logs and/or an owner-approved read-only database check.
7. Have the authorized owner perform the functional smoke test: sign in through the authorized OAuth origin, confirm session persistence, read the signed-in journey, and exercise an approved AI/read path. Use an owner-approved test account or synthetic data. Do not create or modify real student records without explicit approval.

`GET /api/health` is process-only. A successful healthcheck does **not** prove database access, OAuth, AI credentials, model availability, or application readiness.

## 6. Rollback and recovery

- For an application failure, stop or gate further auto-deploys as needed and roll back to the prior successful Railway image/deployment.
- Review deployment and pre-deploy logs before retrying; do not repeatedly run migrations against an unknown database.
- Treat migrations as forward changes. If a migration has already applied, do not perform a destructive or blind schema rollback just because the application image was rolled back. Use a reviewed forward-fix migration; restore from a database backup only with explicit owner authorization and a documented recovery plan.
- Never roll back by deleting migration files, resetting the database, or restoring/copying the shared Manus production database.
- Keep the existing Manus deployment untouched while the external deployment is being validated.

## Handoff and references

At handoff, the external deployment remains pending account access, runtime-setting confirmation, dedicated-database authorization, and live OAuth/AI verification. There is no claimed Railway URL and no claim that the external service is live. The existing Manus deployment is the only deployment known to remain unchanged by this work.

Official Railway references:

- [GitHub autodeploys and Wait for CI](https://docs.railway.com/deployments/github-autodeploys)
- [Managing services and service settings](https://docs.railway.com/integrations/api/manage-services)
- [Railway config-as-code reference](https://docs.railway.com/reference/config-as-code) — legacy `railway.json` behavior is deprecated; use native service settings for this deployment.
