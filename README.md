# RippleMap

A prototype that shows what else a business policy change touches: processes, teams, systems, controls, measures and the work needed before rollout.

**Status:** prototype with one fictional scenario. It does not analyse new documents and it does not call an AI model. All findings, ratings and estimates are written into the demo to show the method.

![Executive dashboard](docs/screenshots/dashboard.png)

## The problem

A one-line rule change (here, raising the withdrawal amount that needs extra manager approval from $5,000 to $10,000) can affect procedures, system rules, controls, training and reporting. RippleMap puts those effects, their evidence status and the next actions in one place, so a team can see what is known, what is assumed and what is still missing before approving the change.

## What you can do in it

| Screen | What it shows |
|---|---|
| Executive dashboard | Four indices, the measures that have estimates, top risks |
| Change analysis | Old and new policy wording, facts separated from inferences |
| Impact analysis | Measure table, risk register with adjustable probability and severity, finding register with filters |
| Impact map | 11 connected business areas, each with evidence status and a recommended action |
| Action plan and readiness | Eight prerequisites; marking them complete updates readiness |
| Executive summary | A printable brief with the decisions management needs to make |

![Risk register](docs/screenshots/risk-register.png)
![Impact map](docs/screenshots/impact-map.png)

## Run it

Needs Node.js 22.9 or newer. There is nothing to install.

```bash
node --env-file-if-exists=.env server.mjs
```

Open http://localhost:8000. The demo works without an account or a database. The server listens on all network interfaces (`0.0.0.0`), so others on your network can reach it while it runs.

## Test it

```bash
node --test
```

This runs `server.test.mjs` (the server never hands out settings or source files; the workspace needs a signed-in user) and `smoke-test.cjs` (the page script parses, the calculations behave, all six screens exist).

## How it works

```mermaid
flowchart LR
    B[Browser: index.html] -->|action ticks| L[(localStorage)]
    B -->|sign in, save, load| N[Node server: server.mjs]
    N -->|publishable key and user token| S[(Supabase: Auth and Postgres)]
```

| Endpoint | Purpose | Needs sign-in |
|---|---|---|
| `GET /api/status` | Says whether a database is configured | No |
| `POST /api/auth/signup`, `POST /api/auth/login` | Email and password, passed to Supabase Auth | No |
| `GET /api/workspace` | Returns your saved state | Yes, `Authorization: Bearer <token>` |
| `PUT /api/workspace` | Saves `{ "payload": { ... } }`, up to about 1 MB | Yes |

Error codes used: 400 bad input, 401 not signed in or session expired, 403 refused by the database, 404 unknown path, 405 wrong method, 413 body too large, 500 server error, 503 database not configured.

## Security decisions

- The server serves only `index.html` and `supabase-ui.js`. Everything else returns 404.
- The database uses Row Level Security, so a signed-in user can read and write only their own row. Anonymous access is revoked.
- The publishable key is read by the server from environment variables. No service-role key is used.
- Server errors are logged on the server and not described to the caller.

## Optional: save to Supabase

1. Copy `.env.example` to `.env` and fill in your project URL and publishable key. Never use a service-role or secret key. `.env` is ignored by git.
2. Run `supabase/migrations/202612100001_ripplemap_workspace.sql` in the Supabase SQL Editor.
3. Enable the Email provider under Authentication.
4. Restart the server, choose **Supabase sync**, sign in, then **Save this demo** and **Load saved demo**.

Only the action ticks are saved.

## Limitations

- One fictional scenario; no company data, no measured results, no claim of savings or compliance.
- Risk ratings and "Validate finding" marks reset when the page reloads.
- The session is not refreshed: after it expires you sign in again. The token is kept in `localStorage`.
- No rate limiting. Do not put the server on the public internet as it is.
- Saving has been tried against a real database; a full save-then-load check has not been recorded.

## Possible next steps

1. Let a user paste their own old and new policy wording.
2. Draft impacts with an AI model, clearly labelled, with a person approving each one.
3. Keep risk ratings and review marks between visits.
4. Add a written API specification (OpenAPI).
