# IncidentIQ

**Understand failures. Track resolutions. Prevent recurrence.**

IncidentIQ is a full-stack incident management and postmortem workspace for small engineering teams. It connects the investigation timeline, root cause, resolution, and preventive actions in one place.

![IncidentIQ dashboard](doc/screenshots/dashboard.png)

## Features

- Registration and login with bcrypt password hashing and expiring JWTs.
- Private, creator-owned incidents with create, view, edit, and delete workflows.
- Literal text search, service/severity/status filters, and pagination.
- Chronological investigation timelines.
- Root cause, customer impact, and resolution notes.
- Embedded action items with descriptive owners and completion tracking.
- Dashboard with status counts, valid-sample MTTR, severity distribution, 30-day activity, most affected services, and recent incidents.
- Postmortem preview, **Copy as Markdown**, and Markdown download.
- Responsive layouts, loading/empty/error states, session expiry handling, and labelled forms.
- Disposable demo mode with 12 fictional incidents, independent of your configured MongoDB.

## Quick demo

Requires Node.js 22.12+ and npm. A local MongoDB installation is **not** needed for demo mode.

~~~powershell
npm ci
npm --prefix server ci
npm --prefix client ci
npm run demo
~~~

Open **http://localhost:5173**, then click **Explore demo workspace**.

Demo mode uses a temporary local MongoDB process. It may download a MongoDB binary on first use; allow the download to finish. Changes disappear when the demo server stops. It does not load your MongoDB URI or write to your regular database.

Demo credentials: **demo@incidentiq.local** / **ExploreIncidentIQ!**. These are intentionally public, local-only demonstration credentials, not a production account.

## Development with your database

1. Install dependencies using the three npm ci commands above.
2. Copy server/.env.example to server/.env if it does not already exist.
3. Configure these values:

| Variable | Purpose |
| --- | --- |
| PORT | API port, default 5000 |
| MONGO_URI | Required local MongoDB or Atlas URI, including the database name |
| JWT_SECRET | Required random secret of at least 32 bytes; placeholders are rejected |
| JWT_EXPIRES_IN_SECONDS | Access-token lifetime, default 900 (15 minutes) |
| CORS_ORIGINS | Comma-separated allowed origins, without paths or trailing slashes |
| NODE_ENV | development, test, or production |

Generate a secret locally:

~~~powershell
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
~~~

Keep it private. Never commit .env. For local MongoDB, use mongodb://127.0.0.1:27017/incidentiq. Atlas requires a database user and appropriate network access; use its supplied URI with your own credentials.

Start both applications:

~~~powershell
npm run dev
~~~

- Frontend: http://localhost:5173
- API readiness: http://localhost:5000/api/health
- Vite proxies /api to the backend. client/.env is optional; VITE_API_URL can point to a separately hosted API.
- Register your own account. Regular mode uses your actual database, not fictional demo incidents.
- Stop both processes with Ctrl+C. Do not run dev and demo simultaneously on the default ports.

## Build and run

~~~powershell
npm run build
npm start
~~~

After building, Express serves the React application and API together at **http://localhost:5000**. Direct navigation to client routes works. Unknown /api routes still return JSON 404 errors.

For deployment, supply production environment variables and set CORS_ORIGINS to the actual application origin. Terminate HTTPS at your hosting platform or reverse proxy. Proxy trust must be configured for that deployment before relying on per-client rate limits behind a proxy.

An optional Dockerfile and compose.yaml provide an application container and a private MongoDB service:

~~~powershell
docker compose up --build
~~~

This requires Docker Desktop/Engine running and a configured server/.env. Open http://localhost:5000. Compose MongoDB uses a named persistent volume and is not published on a host port. Running docker compose down stops services while keeping that volume. Container execution is a provided option, not a claim that a deployment has been performed.

## Tests

~~~powershell
npm test
npx playwright install chromium
npm run test:e2e
~~~

npm test compiles the backend and runs Jest/Supertest against fresh temporary MongoDB instances. It never uses the development URI for test data. The binary is prepared before timed tests start.

npm run test:e2e launches a disposable API on port 5300 and Vite on 5317, then runs Chromium against the actual UI/API/database. It covers registration, login, the incident lifecycle, export, filtering, session expiry, network errors, and mobile navigation. It saves screenshots under doc/screenshots. Playwright reports and failure traces are ignored by Git.

See [verification notes](doc/verification.md) for actual results and limitations. Initial binary downloads require network access; tests require permission to launch local processes.

## Technology and architecture

**Client:** React, TypeScript, Vite, Tailwind CSS with custom design tokens, React Router, Axios, Recharts, Lucide icons.  
**Server:** Node.js, TypeScript, Express, Mongoose, bcryptjs, jsonwebtoken, express-validator, express-rate-limit.  
**Testing:** Jest, Supertest, mongodb-memory-server, Playwright.

~~~text
React pages → Axios /api → Express routes
                              ↓
                     JWT authentication
                              ↓
                       Input validation
                              ↓
                         Controllers
                              ↓
                          Services
                              ↓
                    Mongoose → MongoDB
~~~

There are exactly two application collections:

- **User:** name, normalized unique email, excluded password hash, timestamps.
- **Incident:** creator reference, incident fields, embedded timeline/actions, analysis, timestamps.

Every incident read/write includes the authenticated creator's ID. Cross-user access returns 404. Action owners are descriptive strings; there is no team management or RBAC. Postmortems are generated from the incident record rather than stored separately.

~~~text
client/src/
  components/   Reusable UI, incident table, modal
  context/      Authentication lifecycle
  hooks/        Cancellable resource loading
  layouts/      Sidebar, navigation, app shell
  pages/        Auth, overview, incidents, actions, reports, guide
  services/     Axios client, token handling, API errors
  utils/        Date and duration formatting
server/
  config/       Environment validation, database connection
  controllers/  HTTP input/output orchestration
  middleware/   Authentication, validation, safe errors
  models/       User and Incident schemas
  routes/       Endpoint definitions
  services/     Lifecycle, analytics, auth, report generation
  scripts/      Disposable demo server
  tests/        Database integration and startup tests
e2e/            Browser workflows
doc/            Assessment evidence, verification, screenshots
~~~

## REST API

Successful responses use a success boolean and data object. Errors use success: false, message, and optional errors. Successful deletion returns 204 without a body. Protected requests require an Authorization header with Bearer followed by the access token.

| Method | Endpoint | Purpose |
| --- | --- | --- |
| POST | /api/auth/register | Create account and issue token |
| POST | /api/auth/login | Issue access token |
| GET | /api/auth/me | Current authenticated user |
| GET | /api/health | Readiness: 200 connected, 503 disconnected |
| POST / GET | /api/incidents | Create / search, filter, paginate |
| GET / PUT / DELETE | /api/incidents/:id | Read / update / delete owned incident |
| POST | /api/incidents/:id/timeline | Add chronological entry |
| PUT | /api/incidents/:id/root-cause | Save rootCause, impact, resolution |
| POST | /api/incidents/:id/actions | Add action item |
| PATCH | /api/incidents/:id/actions/:actionId | Set boolean completed |
| GET | /api/incidents/:id/postmortem | Generated Markdown |
| GET | /api/dashboard/stats | Owner-scoped analytics |
| GET | /api/actions | Paginated owner-scoped action list |

List parameters: q, service, severity, status, page, limit (maximum 100). Search matches title/service literally, ignoring case. Action-list parameters: view=all|open|completed, page (20 items per page).

Example incident creation:

~~~json
{
  "title": "Payment API outage",
  "description": "Checkout requests are failing.",
  "service": "Payment API",
  "severity": "SEV1",
  "status": "Open",
  "startedAt": "2026-01-01T10:00:00.000Z"
}
~~~

Status: Open, Investigating, Resolved. Severity: SEV1, SEV2, SEV3. Resolving requires resolvedAt between the incident start and now. Reopening clears it. Start times cannot move past existing timeline entries.

## Security and engineering decisions

- Plaintext password validation precedes bcrypt hashing: minimum 12 characters, maximum 72 UTF-8 bytes.
- One unique MongoDB email index also protects concurrent registrations.
- Password hashes are excluded from normal queries/serialization; API responses explicitly select public fields.
- JWT verification checks algorithm, expiration, issuer, audience, subject, and the user's continued existence.
- Tokens live in per-tab sessionStorage, are cleared on logout/401, and expire after 15 minutes by default. This preserves reloads but remains vulnerable to successful same-origin XSS. React escapes displayed data; reports are never injected as HTML.
- Auth requests are limited to 20 per IP per 15 minutes. CORS and request body sizes are restricted.
- Incident updates use optimistic concurrency. Arrays are bounded at 200 timeline entries and 100 actions.
- MTTR includes resolved incidents with valid timestamps and non-negative durations; no valid samples returns null rather than a misleading zero.
- Shutdown stops HTTP traffic before disconnecting MongoDB, with a bounded deadline.

## Assessment and Code0 evidence

Existing evidence is preserved:

1. [Activity 01 — architecture analysis](doc/activity_01.md)
2. [Activity 02 — schema design](doc/activity_02.md)

See the [Code0 checklist](doc/CODE0.md). The assessment asks for **3–5 actual activities**. Two records currently exist; further genuine Code0 interactions must be completed and documented by you. Codex implementation, tests, and screenshots are not presented as Code0 work.

## Known limitations

- No refresh tokens, password recovery, email verification, MFA, or immediate token revocation.
- The in-memory rate limiter resets on restart and is not shared across server instances.
- Creator-level privacy only; no shared team incidents, RBAC, paging, Slack integration, or AI root cause generation.
- Dashboard totals cover all incidents; activity covers 30 UTC days. Data refreshes on navigation/reload rather than live push.
- Embedded arrays have deliberate MVP limits. Timeline/action deletion and attachments are not provided.
- Optimistic concurrency guards overlapping saves, but there is no live multi-editor collaboration.
- Browser tests target Chromium desktop/mobile viewports, not every browser or assistive technology.
- Development dependency audit findings are recorded in the verification notes.
- Public GitHub publication, hosting, domain setup, and assessment submission are not performed automatically.

## Screenshots

[Incident detail](doc/screenshots/incident-detail.png) · [Postmortem](doc/screenshots/postmortem.png) · [Mobile overview](doc/screenshots/mobile.png)

All application screenshots use fictional demo data.
