# Verification record

Verified on 24 December 2026 on the development workstation. These results describe Codex implementation and verification, not Code0 extension activity.

## Results

| Check | Actual result |
| --- | --- |
| Backend TypeScript compilation | Passed |
| React TypeScript and Vite production build | Passed |
| Jest/Supertest | 4 suites, 76 tests passed; final run 54.11 seconds |
| Playwright Chromium | 8 tests passed; final run 31.2 seconds |
| Git whitespace check | Passed; Windows line-ending notices only |
| Docker Compose configuration parsing | Passed; container build/runtime not exercised |
| Client dependency audit | 0 advisories |
| Server production dependency audit | 0 advisories |
| Full server dependency audit | 19 moderate advisories in development tooling; no high/critical advisories |

## Backend coverage

- Registration, normalized unique emails, concurrent duplicate protection, bcrypt storage and password exclusion.
- Login, invalid credentials, JWT claims, expiration, deleted users, and protected routes.
- Incident creation, investigation, resolution, reopening, editing, and deletion.
- Creator isolation across detail, update, delete, timeline, root cause, action, export, list, and dashboard endpoints.
- Literal search, combined filters, pagination, invalid identifiers, invalid search parameters, and field validation.
- Start/resolution chronology, sorted timeline insertion, embedded array bounds, optimistic concurrency.
- Owner-scoped action listing, completion filtering, pagination, and outstanding-action counts.
- MTTR excluding invalid legacy resolution timestamps.
- CORS, malformed JSON, body-size limits, rate limits, safe errors, required configuration, readiness, and shutdown handlers.

Tests use isolated temporary MongoDB databases. They do not load the development URI or clear application data.

## Browser coverage

1. Demo login, dashboard, search, severity filtering, pagination, incident detail, report preview, and screenshot capture.
2. Registration → incident creation → investigation → editing → timeline → analysis → action creation/completion → resolution → reload → Markdown clipboard/download → deletion → logout → login.
3. Mobile layout at 390 × 844, navigation drawer, and action-list navigation; no document-wide horizontal overflow.
4. Invalid credentials and protected-route redirects.
5. Network failure display and successful retry.
6. Expired-session redirection.
7. Failed action update feedback and optimistic checkbox rollback.
8. Built client assets, SPA deep links, and JSON API 404 behavior.

Mutation failures and expiry responses are deliberately simulated only in the specific browser recovery tests. The primary incident lifecycle uses the real Express API and temporary MongoDB.

## Issues found and fixed during verification

- Unknown nested search parameters were silently ignored; unsupported search keys now return validation errors.
- The root test command selected a different MongoDB binary cache. An explicit cache path and setup step now prepare the binary before timed Jest tests.
- Password and severity controls needed explicit accessible names.
- A visually hidden table heading escaped its scrolling container on mobile. Positioning the container correctly removed document overflow while retaining table scrolling.
- Action checkboxes were visually delayed by server response time. They now update immediately and revert with an error message if saving fails.
- Dashboard screenshots initially captured chart animation mid-frame. Charts now render without entrance animation.
- One browser assertion incorrectly expected the dashboard after login; the app correctly restores the previously requested incidents route. The test now verifies that behavior.

## Artifacts

All screenshots under doc/screenshots, other than the existing Activity 01 evidence, were captured from the actual application using fictional demo data:

- dashboard.png
- incident-detail.png
- postmortem.png
- mobile.png
- sign-in.png (invalid-credentials feedback)

README.md documents setup, normal development, disposable demo mode, production build, API contracts, architecture, and limitations.

## Not claimed as verified

- No public hosting deployment, remote CI run, or assessment submission was performed.
- Docker configuration was parsed; a container image was not built or run.
- No browser engines other than Chromium, native mobile devices, or complete assistive-technology audit.
- No load/stress testing or multi-instance deployment.
- Nineteen moderate development dependency advisories remain. No forced dependency downgrade or major replacement was applied.
- Only two existing Code0 activity records are present. At least one further genuine activity is needed to meet the stated 3–5 activity requirement.
