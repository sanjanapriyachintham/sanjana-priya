# Northstar — Your personal career companion

Northstar helps students turn a career goal into a practical, evolving journey. It learns about their studies, interests, starting skills, available time, and challenges, then offers a personal roadmap, manageable actions, and guidance that adapts through check-ins. It is not a job portal, résumé builder, or open-ended chatbot.

## For students

### Start your personal journey

Students do not need to install software, configure a database, or supply an AI API key.

1. Open [Northstar](https://northstar-gq8jcsjs.manus.space). If the site is private, ask the project owner for access. The owner can make it public through **Change visibility** on the publish result card; making the site public does not make student accounts public.
2. Sign in with your Manus account. An account with no saved profile sees the personal journey welcome screen.
3. Select **Let’s build my journey**. If you are exploring the sample while signed out, choose **Create my journey** instead; you will be asked to sign in before a personal plan is created.
4. Complete the three-step onboarding: your name and education; starting skills, career goal, and interests; weekly time, target date, and current challenge. It is okay to leave starting skills empty. Choose a realistic future target date. The current form offers 1–20 hours per week.
5. Select **Build my roadmap**. Keep the dialog open while AI creates your plan. If generation fails, your saved profile is retained; retry through the dialog or the roadmap banner.

### Use Northstar week by week

**My dashboard** highlights a useful next action, personal guidance, and how your completed actions connect to your goal. Open an action to see its time estimate and concrete steps, then mark it complete. You can add a note or link as evidence, and reopen an action if needed.

**My roadmap** shows four current milestones and their practical outcomes. Completed actions link to milestones; earlier milestones with completed work remain in **Earlier chapters** when you rebuild a plan. Skill baselines are AI estimates for planning, not verified proficiency or hiring-readiness scores.

**Weekly plan** lets you view all actions, upcoming actions, or completed work. Choose **Plan my next steps** to replace unfinished actions with a new set while retaining completed history. Remaining-time estimates refer to pending actions; completed work is lasting history, not a calendar-week timesheet.

Use **Quick check-in** or **Adjust my pace** to share your energy, blockers, and an optional note. Northstar updates guidance and can reshape pending actions without deleting completed work. If AI guidance is unavailable, the check-in is still saved and the interface offers a retry message.

In **My journal**, select **Add a reflection** to record what you learned and optionally attach a project link or evidence note. In **About me**, update your profile when your circumstances change. A changed profile flags the previous roadmap for refresh; use **Refresh my roadmap** if generating the new one fails.

### Sample mode, privacy, and expectations

Signed-out visitors can explore Maya’s clearly labelled sample journey wherever site visibility allows anonymous access. Sample task changes and journal entries stay in that browser’s local storage. They do not become a personal account, sync across devices, or automatically transfer after sign-in. Clearing browser storage removes sample changes. Check-ins and personalized AI roadmaps require an account and a saved profile.

Personal journeys are stored in the database and scoped to the authenticated account. Use the same account on another device to access your saved journey. Sign out on shared devices. Avoid placing passwords, sensitive identity documents, or confidential information in reflections or evidence links; third-party evidence links have their own sharing permissions.

Profile and planning context are sent to the configured AI service to personalize guidance. AI suggestions can be wrong and do not guarantee admission, an internship, or a job. Discuss high-stakes decisions with a trusted mentor or career adviser. Northstar does not automatically send reminders or notifications; return to the app to check in.

## For developers

### Requirements and service dependencies

Use **Node.js 22**, **pnpm 10.18.0**, and Git. The full application also needs a MySQL-compatible database, a configured Manus OAuth project, and project access to the Manus AI service. The supplied Dockerfile uses Node 22 and the pinned pnpm version.

The stack is React 19, Vite, TypeScript, Tailwind CSS, Express, tRPC, Drizzle ORM, and MySQL. The frontend and API are served by one application server on port 3000 by default.

**A source checkout is not a self-contained replacement for the hosted services.** Full login and AI planning require valid project configuration and an accepted OAuth callback origin. Do not invent project credentials or reuse another project's signing secret. For independent hosting without Manus services, implement replacement authentication and AI integrations first; this repository does not include a turnkey alternative provider setup.

### 1. Get the source and install dependencies

Download the project source, or clone a repository that actually contains this Northstar code, then enter its root directory. The requested GitHub destination is `sanjanapriyachintham/sanjana-priya`; its upload is currently blocked by the integration's repository write permissions, so do not assume the remote already contains Northstar.

```bash
git clone <repository-containing-northstar> northstar
cd northstar
corepack enable
corepack prepare pnpm@10.18.0 --activate
pnpm install --frozen-lockfile
```

Replace the repository placeholder with an authorized repository that contains the application. For downloaded source, skip the clone step and enter the extracted project folder. The GitHub export is separate from the Manus-managed source repository; changes do not automatically synchronize between the two repositories.

The commands in this README assume a POSIX shell such as Bash, macOS Terminal, or WSL on Windows; the package scripts use POSIX-style environment assignments.

### 2. Configure the environment

In the existing Manus-managed project, project environment values are supplied to the application. Do not copy production secrets into source control or overwrite supplied values with placeholders.

For an authorized external development environment, create a root `.env` file using values provided for that project. The following is a template, not working credentials:

```dotenv
PORT=3000
DATABASE_URL="mysql://USER:PASSWORD@HOST:3306/DATABASE"
MANUS_PROJECT_ID="PROJECT_ID"
MANUS_JWT_SECRET="PROJECT_SIGNING_SECRET"
MANUS_OAUTH_PORTAL_URL="https://OAUTH_PORTAL_HOST"
MANUS_OAUTH_API_URL="https://OAUTH_API_HOST"
MANUS_API_URL="https://AI_SERVICE_HOST"
MANUS_API_KEY="PROJECT_SERVER_API_KEY"
```

`DATABASE_URL` provides database access. URL-encode special characters in the username or password and use the database provider’s required TLS settings. Use a separate disposable database for independent development rather than a live student database.

`MANUS_PROJECT_ID`, `MANUS_JWT_SECRET`, and the two OAuth URLs configure identity, session validation, and token exchange. `MANUS_API_URL` and `MANUS_API_KEY` configure server-side AI calls. `MANUS_API_BROWSER_KEY` is optional for other supported browser services and is not needed for Northstar’s current core features. `OWNER_OPEN_ID` is an optional administrative-role hint; ordinary student access does not require it.

The server loads `.env` through `dotenv/config`. The browser receives only whitelisted public configuration through `/api/platform/config.js`; never expose the server API key, database URL, or signing secret in browser code or `VITE_*` variables. `.env` is ignored by Git. Do not commit credentials under a different filename.

### 3. Apply the database migrations

When `DATABASE_URL` is already exported in the shell, as in the managed project, run:

```bash
pnpm db:migrate
```

For local values stored only in `.env`, load them explicitly for Drizzle:

```bash
node --env-file=.env node_modules/drizzle-kit/bin.cjs migrate
```

The migration configuration reads `process.env.DATABASE_URL`; unlike application startup, it does not explicitly load dotenv. The checked-in migrations create `users` and the account-owned `careerJourneys` table.

Use `pnpm db:push` only after intentionally changing `drizzle/schema.ts`: it **generates and applies** a migration. Commit generated SQL and migration metadata with schema changes. Do not use it as a reset command or delete migration history to fix a connection error.

**In the managed Northstar project, development and published application data share the same database.** Development writes and migrations therefore affect the deployed app. Avoid real student records in tests, and obtain approval before any destructive operation.

### 4. Run development

With dependencies installed, migrations applied, and full-service configuration available:

```bash
pnpm dev
```

For independent local development, the default address is `http://localhost:3000`. The server honors `PORT`. On the existing managed project, use its Preview and managed development service rather than launching a competing listener on the same port.

The app can render the signed-out sample without full-service credentials, but personal account features and AI calls will not work. For a UI-only exploration, use:

```bash
pnpm dev:static
```

Static mode serves only the frontend. It is not a full application deployment: it has no account API, database persistence, or AI planning endpoint, and API requests may fail. Treat it as sample/UI exploration only.

### 5. Set up HTTPS and login

The OAuth callback is `/api/oauth/callback` on the actual browser-visible application origin. That origin must be accepted by the project’s OAuth configuration. An arbitrary localhost URL is not automatically authorized.

The existing authentication uses the `webdev_app_session` cookie, validated project JWTs, and an OAuth state nonce. Cookies are `HttpOnly; Secure; SameSite=None` for the session and require an appropriate HTTPS context. Use managed HTTPS Preview, or an authorized HTTPS development origin for full login testing. A local HTTP sample rendering successfully does not prove that OAuth works.

Do not disable authentication, fake a student identity, or weaken cookie/session validation to work around a local callback problem. The platform’s private-site access gate is separate from API authorization; all career procedures must remain protected and use `ctx.user.id` for record ownership.

### 6. Check and build

```bash
pnpm check
pnpm test
pnpm build
```

`pnpm check` runs TypeScript checks. `pnpm test` runs Vitest tests, including mocked career-planning tests and session checks; it does not validate the full browser OAuth flow or real AI roadmap quality. `pnpm build` creates the frontend in `dist/public` and the server in `dist/index.js`.

AI generation checks the live project model catalog and currently requests the explicit model configured in `server/career.ts`. If that model is unavailable, choose a supported model and verify its structured-output and reasoning parameters before changing it. Keep credentials server-side, validate generated JSON, and show failures honestly rather than substituting a fabricated successful plan. Real AI calls consume the project’s AI allowance/balance; mock repeated automated tests.

### 7. Serve production

For a host with the required runtime environment configured:

```bash
pnpm build
pnpm start
```

Or build and run the supplied container, with an appropriately configured, private environment file:

```bash
docker build -t northstar .
docker run --rm --env-file .env -p 3000:3000 northstar
```

Apply migrations separately before serving against a new database. Container startup does not apply them. Put HTTPS in front of the server and use a database address reachable from inside the container; `localhost` inside the container is not the host computer’s database.

`GET /api/health` returns a basic server-health response; it does not prove that database access, OAuth, or AI credentials are working. Preserve `/api/*` routing to Express and serve frontend page routes through the application. GitHub Pages/static hosting alone cannot run the full companion.

For the managed project, save a checkpoint and publish through the project’s deployment controls. Checkpoint saving, pushing source to GitHub, publishing a version, and changing site visibility are separate actions. Switching repositories does not configure an independent deployment, OAuth, database, or AI credentials.

### 8. GitHub checks and Railway deployment

The [Railway deployment guide](docs/DEPLOYMENT.md) describes the account-owned service setup, dedicated database, runtime secrets, OAuth callback authorization, CI gate, and rollback procedure. `.github/workflows/ci.yml` runs typechecks, mocked tests, the production build, and a Docker build on pushes to `main` and pull requests. It requires no live database or AI credentials.

Railway must be connected to this GitHub repository with **Wait for CI** enabled before successful checks trigger deployment. Adding the workflow alone does not establish a live Railway service. The existing Manus deployment is independent and remains unchanged.

## Project structure

```text
client/src/pages/Home.tsx          Application shell and page selection
client/src/components/Career*.tsx  Dashboard, roadmap, forms, and dialogs
client/src/hooks/useCareer.ts      Account-scoped data and mutation handling
client/src/lib/demo.ts             Clearly labelled sample journey
client/public/manus-routes.json    Frontend page route manifest
shared/career.ts                  Shared profile, plan, and journal types
server/career.ts                  Protected career API and AI planning logic
server/routers.ts                 Application tRPC router
server/db.ts                      Managed MySQL connection pool
server/_core/                    Auth, runtime config, server, and AI helpers
drizzle/schema.ts                 Database schema
drizzle/                          Checked-in migrations and metadata
Dockerfile                        Production build and server entrypoint
```

Pages are `/`, `/roadmap`, `/plan`, `/journal`, and `/profile`. Keep the route manifest synchronized with page changes. Runtime public configuration is handled in `server/_core/publicConfig.ts`; platform-managed storage, if added later, should not be replaced with a second application proxy.

## Troubleshooting

**“Manus login is not configured” or a rejected callback:** check project ID and OAuth URLs, `/api/platform/config.js`, the browser-visible HTTPS origin, and its callback authorization. If an embedded browser blocks third-party cookies, try the authorized site in a normal tab; do not remove session security checks.

**“DATABASE_URL is required,” missing tables, or unavailable career data:** verify the variable is loaded into the command you are running, database connectivity/TLS, and the applied migration history. Do not print the DSN or reset a production database.

**Roadmap or check-in generation fails:** verify server-side AI configuration, project allowance, model availability, and structured-output compatibility. A saved profile survives a failed roadmap request; a check-in is saved before guidance generation. Retry the action rather than repeatedly submitting new profiles.

**A changed profile still shows the old plan:** the existing plan is preserved deliberately. Use the visible **Refresh my roadmap** prompt to align it with your new direction. Completed work remains available afterward.

**Sample changes are missing on another device:** this is expected. Signed-out sample state belongs only to that browser. Sign in and create a personal profile for account-backed persistence.

**Port 3000 is occupied:** stop the duplicate local process or explicitly select another local `PORT`. In the managed project, use the existing managed development service instead of starting another server.
