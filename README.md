# RippleMap demo

RippleMap is a fictional change intelligence demo. It runs without Supabase credentials, login, or network access; the included sample scenario is illustrative and does not represent validated business results.

## Run locally

From this project folder:

```powershell
node --env-file-if-exists=.env server.mjs
```

Open [http://localhost:8000](http://localhost:8000). Stop with Ctrl+C. The app binds to `0.0.0.0` for preview compatibility. Without `.env`, the demo remains available in demo-only mode.

## Configure optional Supabase sync

1. In this project folder, copy `.env.example` to `.env`.
2. In Supabase Dashboard, open **Project Settings → API**. Copy **Project URL** to `SUPABASE_URL` and the **Publishable key** (starts with `sb_publishable_`) to `SUPABASE_PUBLISHABLE_KEY` in `.env`. Do not use a service-role/secret key. `.env` is git-ignored; do not paste credentials into chat or `index.html`.
3. In the Supabase Dashboard, open **SQL Editor**, paste and run `supabase/migrations/202612100001_ripplemap_workspace.sql`.
4. In **Authentication → Providers → Email**, ensure Email is enabled. If email confirmation is enabled, confirm the sign-up link before signing in.
5. Restart the server using `node --env-file-if-exists=.env server.mjs`. In RippleMap, choose **Supabase sync**, create/sign into an account, click **Save this demo**, then **Load saved demo**. The UI reports success only for each completed request. A read and write must both succeed before describing the database as connected.

The browser talks to this local Node API. The publishable key is read server-side from environment variables and is never inserted into `index.html`; authenticated user access tokens are forwarded to Supabase so RLS scopes each row to `auth.uid()`. The SQL migration grants authenticated users only select/insert/update on their own row; anonymous access is revoked.

## Demo path

1. Start on Executive dashboard and review the four provisional indicators.
2. Select Analyze a business change; inspect old and proposed policy text.
3. Run through AI impact analysis, KPI measurement and the risk register.
4. Open Impact map and select connected business areas.
5. In Action plan & readiness, toggle suggested actions to see readiness update.
6. Review or print Executive summary.

## Evidence and limitations

The only documented facts are the two policy threshold statements in the fictional scenario. Business dependencies, risks, expected KPI movement, ratings and actions are demo inferences or illustrative assessments requiring human validation. Sample processing values and indexed charts are explicitly fictional. Actual measurements are unavailable; the app does not claim realized savings, risk reduction, causation, regulatory compliance or implementation approval.

No live Supabase read or write has been performed for this project yet. Database setup is complete only after the user configures local values, applies the migration, signs in, and verifies both save and load in the app.
