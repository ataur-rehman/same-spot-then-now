# Same Spot, Then & Now

A serverless re-photography app for Lahore. Every post is a **pair** — an old
photo and a new photo taken from the exact same spot — compared with a
then/now slider. Single photos are not allowed: a post is only valid when it
has both a "then" and a "now" shot of the same place.

Users submit pairs; Admins approve (or reject) them. Approved pairs appear in
the public gallery.

**Deadline:** Friday 27 November 2026 — FAST-NUCES final project.

**Submission:** Intro to Cloud Computing, BCS 9A, instructor Muhammad
Kamran, TA Burhan Shahzad. Roll number **22L-7841**. Final PDF:
**`22L-7841_FinalProject.pdf`**.

**Live app:** https://master.d107kjtj5gppak.amplifyapp.com

**Defaults (locked):** AWS region **`ap-south-1`**; Cognito domain prefix
**`same-spot-then-now`**; Google OAuth redirect URI
`https://same-spot-then-now.auth.ap-south-1.amazoncognito.com/oauth2/idpresponse`.
Ata's personal AWS account and Google Cloud project are both ready. Ata runs
the deploy steps below himself and pastes the outputs back.

## The idea

Re-photography is the art of returning to the exact spot where an old photo
was taken and shooting it again. The slider between the two images makes the
change visible: a street that was empty in 1960 and is crowded today, a gate
that survived, a bazaar that changed its face.

Featured places (seed data):

| Place                     | Why it matters                                      |
| ------------------------- | --------------------------------------------------- |
| Badshahi Mosque           | Lahore's landmark — the classic then/now comparison |
| Mall Road / GPO           | The colonial-era spine of the city                  |
| Anarkali Bazaar           | One of South Asia's oldest markets                  |
| Lahore Fort Alamgiri Gate | The Mughal gateway, photographed for over a century |
| FAST-NUCES Lahore         | Our own campus — the spot we all know               |

## Data model — Pair

A Pair is the only content type in the app:

| Field          | Type   | Notes                                                   |
| -------------- | ------ | ------------------------------------------------------- |
| `id`           | string | UUID, generated on create                               |
| `title`        | string | e.g. "Badshahi Mosque from the fort wall, 1962 vs 2026" |
| `place`        | string | One of the five places above                            |
| `oldYear`      | number | Year the old photo was taken                            |
| `newYear`      | number | Year the new photo was taken                            |
| `thenPhotoKey` | string | S3 key of the old photo                                 |
| `nowPhotoKey`  | string | S3 key of the new photo                                 |
| `thenPhotoUrl` | string | Public/view URL of the old photo (presigned or public)  |
| `nowPhotoUrl`  | string | Public/view URL of the new photo                        |
| `story`        | string | What changed, in the submitter's own words              |
| `status`       | string | `pending` → `approved` or `rejected`                    |
| `submittedBy`  | string | Cognito user id / email of the submitter                |
| `createdAt`    | string | ISO timestamp                                           |

Rules enforced by the app:

- A pair is **invalid without both photos** — no single-photo posts.
- New pairs start as `pending`. Only an Admin can set `approved`/`rejected`.
- Only `approved` pairs are shown in the public gallery.

## Architecture (summary)

```
User (browser)
  -> AWS Amplify Hosting (React frontend)
  -> Amazon Cognito (Google sign-in) — auth for every API call
  -> API Gateway (REST) + AWS AppSync (GraphQL)
  -> AWS Lambda (Node.js)
  -> Amazon DynamoDB (Pairs table) + Amazon S3 (photos)
  -> Amazon CloudWatch (logs, metrics, alarms)
```

GitHub is the source of truth: pushing to `master` (the production branch) triggers GitHub Actions
(lint, format, secret scan, CodeQL, dependency scan, build) and Amplify
CI/CD redeploys the frontend automatically. Full detail, including the
request flow, is in [docs/architecture.md](docs/architecture.md).

## Project layout

```
same-spot-then-now/
├── frontend/            # React + Vite app (then/now slider, gallery, submit form)
├── infra/               # AWS CDK stack (Cognito, API Gateway, AppSync, Lambda, DynamoDB, S3)
├── lambdas/             # Lambda function source (REST + GraphQL resolvers, Post Confirmation)
├── .github/workflows/   # CI: lint, format, secret scan, CodeQL, Snyk, build
├── docs/                # Architecture, viva cheatsheet, deployment checklist
├── amplify.yml          # Amplify Hosting build spec
├── package.json         # npm workspaces: frontend + infra
└── .env.example         # Placeholder env vars only — never real values
```

## Local development

Prerequisites: Node.js 20+, npm 10+, an AWS account, and the AWS CLI
configured (`aws configure`). CDK synth/deploy needs AWS credentials; the
frontend alone can run without them against the placeholder data.

```bash
# 1. Clone and install (workspaces: frontend + infra)
git clone <repo-url>
cd same-spot-then-now
npm install

# 2. Environment variables (placeholders only in the repo)
cp .env.example .env
# Fill in .env with the real values from the deployed stack (see below).
# .env is gitignored — never commit it.

# 3. Run the frontend
npm run dev

# 4. Lint + format check
npm run lint
npm run format:check

# 5. Synthesise the CDK stack (needs AWS credentials configured)
npm run synth
```

## Deployment (in order)

Exact, copy-pasteable steps. Ata runs these himself and pastes the outputs
back.

> **Never paste secrets in chat.** Do NOT paste AWS secret access keys or
> the Google client secret here or anywhere in chat. AWS keys stay in the
> local AWS CLI config (`~/.aws/credentials`) only; the Google client
> secret stays in the local `.env` / CDK context only. Only the public
> outputs listed under "Paste back" are shared.

### Step 1 — Google OAuth client creation

Run in Google Cloud Console (project already exists):

1. Go to **APIs & Services → Credentials → Create Credentials → OAuth
   client ID → Web application**.
2. Name: `Same Spot, Then & Now`. (Already created — Client ID
   `468374320972-j4j7eed097jfi7doqpe4jte2235hkc5m.apps.googleusercontent.com`,
   the public client identifier. The client secret stays in the local
   `.env` / CDK context only and is never written in the repo or in chat.)
3. **Authorised JavaScript origins** — add the Amplify URL once step 3 is
   done (until then, add the local dev origin for testing):
   - `http://localhost:5173`
   - `https://<amplify-app-url>` (from step 3 — add this after Amplify is
     connected, then save again)
4. **Authorised redirect URIs** — add exactly this URI (no trailing slash):
   - `https://same-spot-then-now.auth.ap-south-1.amazoncognito.com/oauth2/idpresponse`
5. Click **Create**. Copy the **Client ID** and **Client Secret** into the
   local `.env` only (see `.env.example`):
   - `GOOGLE_CLIENT_ID=468374320972-j4j7eed097jfi7doqpe4jte2235hkc5m.apps.googleusercontent.com` (already created — this public ID is the default in `.env.example`)
   - `GOOGLE_CLIENT_SECRET=<paste into .env only — never into the repo or chat>`
6. Nothing to click in the Cognito console: the CDK stack creates the
   Google identity provider (attribute mapping included) and enables it on
   the App Client, using the secret passed at deploy time (step 2).
7. The App Client's callback and sign-out URLs come from the CDK context
   value `appUrl` (plus `http://localhost:5173/`). After Amplify gives you
   the live URL, redeploy with `-c appUrl=https://main.<id>.amplifyapp.com`
   (step 3).

**Paste back:** nothing secret — only confirm "Google OAuth client created,
redirect URI set".

### Step 2 — AWS CLI / CDK deploy (backend)

Run locally (region `ap-south-1`, personal AWS account). AWS credentials
must already be configured locally — `aws configure` once, keys stay in
`~/.aws/credentials` and are never pasted in chat:

```bash
aws --version
aws sts get-caller-identity   # confirms the personal account; check the Account id
cd infra
npm install
npx cdk bootstrap aws://<ACCOUNT_ID>/ap-south-1   # once per account/region
npx cdk deploy --require-approval never -c googleClientSecret=<from .env>
# After step 3 (Amplify URL known), deploy once more so Cognito callback
# URLs and API/S3 CORS allow the live site:
npx cdk deploy --require-approval never -c googleClientSecret=<from .env> \
  -c appUrl=https://main.<id>.amplifyapp.com
```

> **Note:** `cdk synth` / `cdk deploy` need AWS credentials (`aws configure`
> or environment variables). Without credentials the commands fail with a
> credentials error — that is expected, not a code bug.

**Paste back** (the CDK stack outputs — these are public identifiers, safe
to share):

- API Gateway URL: `https://<api-id>.execute-api.ap-south-1.amazonaws.com/prod`
- AppSync GraphQL URL: `https://<id>.appsync-api.ap-south-1.amazonaws.com/graphql`
- Cognito User Pool ID: `ap-south-1_<XXXXXXXXX>`
- Cognito domain: `https://same-spot-then-now.auth.ap-south-1.amazoncognito.com`

### Step 3 — GitHub repo creation + Amplify connect (frontend)

```bash
# Create the repo on GitHub (web UI): New repository, name e.g.
# same-spot-then-now, Public, no README/license (the repo already has them).
git init
git add .
git commit -m "Same Spot, Then & Now — final project"
git branch -M main
git remote add origin https://github.com/<username>/same-spot-then-now.git
git push -u origin main
```

Then connect Amplify Hosting:

1. AWS Console → Amplify → New app → Host web app → GitHub.
2. Pick the repository and the `main` branch.
3. Amplify detects `amplify.yml` at the repo root: it builds the frontend
   with npm and publishes `frontend/dist`.
4. Every push to `master` (the production branch) redeploys automatically (Amplify CI/CD).
5. Set the environment variables from step 4 below **before** the first
   build finishes, or trigger a redeploy after setting them.

**Paste back:**

- Amplify live URL: `https://main.<xxxxxxxx>.amplifyapp.com`
- GitHub repo URL: `https://github.com/<username>/same-spot-then-now`

### Step 4 — Environment variables to set in Amplify

Amplify Console → App → Environment variables. Set these from the CDK
outputs (step 2) and the Google OAuth setup (step 1):

| Variable                           | Value (from)                                           |
| ---------------------------------- | ------------------------------------------------------ |
| `VITE_API_URL`                     | API Gateway REST URL (step 2 output)                   |
| `VITE_GRAPHQL_URL`                 | AppSync GraphQL endpoint (step 2 output)               |
| `VITE_AWS_REGION`                  | `ap-south-1`                                           |
| `VITE_COGNITO_USER_POOL_ID`        | Cognito User Pool id (step 2 output)                   |
| `VITE_COGNITO_USER_POOL_CLIENT_ID` | Cognito App Client id (CDK output)                     |
| `VITE_COGNITO_DOMAIN`              | `same-spot-then-now.auth.ap-south-1.amazoncognito.com` |
| `GOOGLE_CLIENT_ID`                 | Google Cloud Console (step 1) — only if the backend    |
| `GOOGLE_CLIENT_SECRET`             | needs it at build time; otherwise keep it only in      |
|                                    | Cognito and the local `.env`, never in the repo or     |
|                                    | Amplify frontend vars, and never in chat               |

Redeploy (or push a commit) after changing env vars so the new build picks
them up. The full ordered checklist is in
[docs/deployment-checklist.md](docs/deployment-checklist.md).

## Photo attribution

Ata has no old photos of his own, so all photos are sourced from the
internet. **No AI-generated photos are used anywhere.**

- **Old photos:** public-domain photographs from **Wikimedia Commons**,
  recorded in `frontend/src/data/seedPairs.ts`:
  - Badshahi Mosque courtyard, 1920s — public domain, via Wikimedia Commons.
  - Mall Road / GPO, 1930s — public domain, via Wikimedia Commons.
  - Anarkali Bazaar, 1950 — public domain, via Wikimedia Commons.
  - Lahore Fort Alamgiri Gate from the Hazuri Bagh side, 1910 — public
    domain, via Wikimedia Commons.
- **New photos:** taken from the same spot, or sourced the same way
  (Wikimedia Commons, CC-licensed, with attribution). The seed pairs
  currently use placeholder graphics until the real "now" photos are in
  place.
- **Rule for every photo added later:** record the source URL, the licence
  (public domain / CC variant), and the attribution in
  `frontend/src/data/seedPairs.ts` next to the pair, and in the pair's
  story text where the photo is shown. A photo without a recorded source
  and licence does not ship.

## Design notes (frontend style — locked)

Very clean, sleek, Linear / Stripe-like: smooth, premium luxury,
orthodox/classic. No playful or cartoon styling, no heavy decoration —
restrained typography, generous whitespace, a classic light theme, and the
then/now slider as the single visual centrepiece. The frontend must match
this style throughout (gallery, pair detail, submit form, admin queue).

## CI — GitHub Actions

`.github/workflows/ci.yml` runs on every push and pull request to `master`:

1. **lint** — ESLint over the repo.
2. **format** — Prettier `--check` (must pass; run `npm run format` to fix).
3. **secret scan** — Gitleaks, fails the run if a secret is found.
4. **static analysis** — CodeQL (`javascript-typescript`).
5. **dependency scan** — `npm audit --audit-level=high` always runs (fails
   on high/critical advisories). Snyk also runs when the `SNYK_TOKEN` repo
   secret is set (free account at snyk.io → Account settings → Auth Token;
   add it under Settings → Secrets and variables → Actions).
6. **build** — `npm ci`, type-check the Lambdas, build the frontend, compile
   the infra and run `cdk synth`.

ESLint covers the TypeScript in all three workspaces (`frontend`, `infra`,
`lambdas`); the root `npm run lint` runs every one of them.

## Viva prep

- [docs/viva-cheatsheet.md](docs/viva-cheatsheet.md) — how each of the 8
  assignment requirements is met, file by file, plus likely viva questions
  with short answers.
- [docs/architecture.md](docs/architecture.md) — system diagram and request
  flow.
- [docs/deployment-checklist.md](docs/deployment-checklist.md) — the
  ordered go-live checklist, with TODO placeholders for the roll number,
  repo URL, AWS account, and Google OAuth values.
