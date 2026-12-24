# Phase 2: Backend hardening and authentication

This implementation adds authentication only. Incident CRUD, the Incident model, and frontend work remain for later milestones. Existing Code0 activity records were left unchanged; the implementation and test results here are Codex work, not evidence of additional Code0 interactions.

## Files

| Files | Responsibility |
| --- | --- |
| `server/config/env.ts` | Validates configuration before startup |
| `server/config/db.ts` | Required MongoDB connection with bounded server selection |
| `server/server.ts` | Loads `server/.env`, connects MongoDB, initializes indexes, starts HTTP, handles shutdown |
| `server/app.ts` | Creates Express app, restricts CORS, limits JSON bodies, mounts routes and errors |
| `server/models/User.ts` | Typed User schema, normalized unique email, hidden password hash |
| `server/routes/authRoutes.ts` | Auth endpoints and shared per-IP rate limit |
| `server/controllers/authController.ts` | Extracts validated input and formats responses |
| `server/services/authService.ts` | Registration, bcrypt comparison, JWT issuance, public user serialization |
| `server/middleware/authenticate.ts` | Verifies JWT claims and loads the current user |
| `server/middleware/validate.ts` | Request validation with redacted error details |
| `server/middleware/errorHandler.ts` | Consistent safe errors and duplicate email handling |
| `server/routes/healthRoutes.ts` | Database readiness: HTTP 200 when connected, 503 otherwise |
| `server/utils/AppError.ts`, `server/utils/password.ts` | Application errors and plaintext password policy |
| `server/tests/auth.test.ts` | Real HTTP/database authentication integration tests |
| `server/tests/env.test.ts` | Configuration validation tests |
| `server/tests/startup.test.ts` | Compiled startup and shutdown-handler tests |
| `server/jest.config.cjs`, `server/tsconfig.test.json`, `server/tsconfig.json` | Separate production and test compilation, Jest configuration |
| `server/package.json`, `server/package-lock.json` | Dependencies and scripts |
| `server/.env.example`, `.gitignore` | Configuration template and exclusions |

Local `server/.env` gained `CORS_ORIGINS=http://localhost:5173` and `JWT_EXPIRES_IN_SECONDS=900`; existing credentials were preserved. Previously committed `server/node_modules` files were removed from Git's index, not from disk. These removals are staged; source changes are not automatically staged or committed.

## Request flow and security

Registration/login: restricted CORS → JSON parsing → per-IP limiter → validators → controller → auth service → User collection. Express 5 forwards rejected async handlers to centralized error handling.

`GET /api/auth/me`: Bearer authentication → JWT verification → User lookup → public user response. The middleware exposes the authenticated user as `res.locals.user`. Future incident handlers must scope every database operation to this user's ID; incident ownership enforcement is not implemented in this milestone.

- Emails are trimmed and lowercased without provider-specific transformations. A single unique MongoDB index prevents duplicate registrations, including concurrent requests. Startup waits for index initialization.
- Passwords require at least 12 characters and at most 72 UTF-8 bytes. They are not trimmed. Both HTTP validation and the registration service check plaintext before bcrypt hashing at cost 12.
- Only `passwordHash` is stored. Normal queries exclude it; login explicitly selects it for comparison. Serialization removes it, and API responses use a public field allowlist. Only validated request fields are passed to registration, preventing extra fields such as `role` from being persisted.
- Wrong passwords and unknown accounts both return `401 Invalid email or password`. Unknown accounts still perform a bcrypt comparison.
- Access tokens use HS256 with a configured secret, fixed issuer/audience, user ID subject, and expiration (900 seconds by default). Verification explicitly restricts the algorithm and checks expiry, issuer, audience, and subject. A deleted user's token is rejected.
- Registration and login share a 20-request-per-IP allowance per 15 minutes, including successful requests. Exceeding it returns 429 with retry headers.
- CORS accepts configured origins and requests without an Origin header (CLI/server clients). CORS is a browser control, not a replacement for authentication. Proxy trust is disabled by default.
- JSON bodies are limited to 16 KB. Malformed JSON, oversized input, validation, duplicate-email, and unexpected errors return consistent JSON. Responses never contain stack traces or raw validation values.
- Startup requires valid environment values and a successful MongoDB connection. SIGINT/SIGTERM stop accepting HTTP requests, drain active requests, then disconnect MongoDB, with a 10-second forced-exit deadline.
- `.env` variants, private keys, AWS configuration, dependencies, generated output, coverage, and caches are ignored. `.env.example` stays trackable. Untracking files does not remove them from old Git history.

## Run and verify manually

From the repository root:

```powershell
cd server
npm ci
npm test
npm run dev
```

For compiled execution, use `npm run build` followed by `npm start` instead of `npm run dev`.

Ensure `server/.env` contains a working `MONGO_URI`, a non-placeholder `JWT_SECRET` of at least 32 bytes, and the intended `CORS_ORIGINS`. See `.env.example` for names and defaults. A new secret can be generated locally using `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`; keep the result private. Never commit `.env`.

In a second PowerShell terminal (registration creates a development user):

```powershell
$base = 'http://localhost:5000/api'
Invoke-RestMethod "$base/health"

$account = @{
  name = 'Demo Engineer'
  email = "demo-$([DateTimeOffset]::UtcNow.ToUnixTimeMilliseconds())@example.com"
  password = 'Demo password 123!'
}
$registered = Invoke-RestMethod "$base/auth/register" -Method Post -ContentType 'application/json' -Body ($account | ConvertTo-Json)
$registered.data.user

$credentials = @{ email = $account.email; password = $account.password }
$login = Invoke-RestMethod "$base/auth/login" -Method Post -ContentType 'application/json' -Body ($credentials | ConvertTo-Json)
$headers = @{ Authorization = "Bearer $($login.data.accessToken)" }
Invoke-RestMethod "$base/auth/me" -Headers $headers
```

Repeat registration with the same account to get 409. Use a wrong password to get 401. Call `/auth/me` without the Authorization header to get 401. Use a short registration password to get 422. PowerShell displays an HTTP error for these expected non-2xx responses. Stop the development server with Ctrl+C.

## Actual verification

- `npm test`: TypeScript production and test compilation passed; **3 suites, 51 tests passed** (30.119 seconds on this workstation).
- Tests use temporary `mongodb-memory-server` processes with isolated database names. They do not load `.env` or accept a development URI. Their cleanup affects only their own temporary databases.
- Verified registration, login, normalized and concurrent duplicates, actual bcrypt hashes, excluded password fields, input validation, protected endpoints, expired/invalid tokens, deleted accounts, CORS, rate limits, error responses, and database readiness.
- Compiled startup tests verify missing configuration and unavailable MongoDB fail without listening. Successful-start tests emit SIGINT/SIGTERM inside the child Node process and verify clean exit and a closed HTTP port; this tests the registered handlers, not native Windows signal delivery.
- A separate read-only ping to the configured development MongoDB succeeded. No test users were written to that database by this verification.
- `npm audit --omit=dev --json`: zero production dependency advisories. Full `npm audit` reported 19 moderate development-tool advisories; no high or critical advisories. These remain unresolved rather than applying forced dependency changes.

The initial Jest database run failed with a MongoDB driver metadata error while standalone Node succeeded. The connector now supplies the Node OS runtime adapter explicitly, following the documented [MongoDB driver issue NODE-7832](https://jira.mongodb.org/browse/NODE-7832). All subsequent tests passed with a real temporary database; no database behavior was mocked to hide the failure.

## Remaining limitations

- No refresh tokens, server-side logout/revocation list, email verification, password reset, or MFA. Removing a token on the client does not revoke it; it remains usable until expiry unless the user is deleted or the signing secret changes.
- Duplicate-email registration responses reveal whether an address is registered, as required by the explicit duplicate-email behavior.
- Rate limiting is in memory and resets on restart. Multiple server instances would need a shared limiter store; reverse-proxy deployment needs deliberate proxy configuration.
- HTTPS termination and production deployment are not configured. JWT secrets must be generated securely and managed privately; length validation cannot prove randomness.
- First test execution may download a MongoDB binary and requires download access and permission to launch local processes.
- Shutdown can force-exit after 10 seconds if requests or database closure remain stuck. Initial database connection must complete before normal signal handlers are registered.
- Development dependency advisories remain as recorded above. No Incident collection, incident authorization workflows, or frontend functionality has been implemented or claimed as tested.
