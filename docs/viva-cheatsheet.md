# Viva Cheatsheet — Same Spot, Then & Now

**Student:** Ata — roll number **22L-7841**
**Course:** Intro to Cloud Computing, BCS 9A — instructor Muhammad Kamran,
TA Burhan Shahzad
**Submission:** `22L-7841_FinalProject.pdf` — deadline Friday 27 November 2026
**Live link:** TODO — Amplify URL (see `docs/deployment-checklist.md`)
**Region:** `ap-south-1` — Cognito domain
`same-spot-then-now.auth.ap-south-1.amazoncognito.com`

Read this before the viva. Every requirement below names the exact files
that implement it, so any follow-up question can be answered by opening the
file.

## The 8 assignment requirements, file by file

### 1. Auth — Google sign-in via Cognito

- **What:** Users sign in with Google. Cognito is the identity provider
  broker: Google handles the login, Cognito issues the JWTs the app uses.
- **Files:**
  - `infra/` (CDK stack) — defines the Cognito User Pool, the Google
    identity provider (Client ID/Secret from `.env`), the App Client, and
    the hosted-UI domain `same-spot-then-now.auth.ap-south-1.amazoncognito.com`.
  - `frontend/src/auth.ts` — `getSignInUrl()` builds the Cognito hosted-UI
    URL with `identity_provider=Google`, `response_type=code`,
    `scope=openid email profile`; returns `null` (sign-in disabled) until
    the Cognito values are configured.
  - `frontend/src/config.ts` — reads `VITE_COGNITO_DOMAIN`,
    `VITE_COGNITO_CLIENT_ID`, `VITE_USER_POOL_ID` from the environment.
  - `.env.example` — placeholder entries for `VITE_COGNITO_*`,
    `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` (no real values).
  - `README.md` → "Step 1 — Google OAuth client creation" — the exact
    redirect URI is
    `https://same-spot-then-now.auth.ap-south-1.amazoncognito.com/oauth2/idpresponse`.
- **Demo line:** "Sign in with Google → Google login → Cognito hosted UI
  returns a code → the app exchanges it for JWTs → every API call carries
  the token."

### 2. Groups + Post Confirmation Lambda

- **What:** Two Cognito groups — `Users` (everyone who signs up) and
  `Admins` (approvers). A Post Confirmation Lambda trigger adds every new
  user to `Users` automatically at sign-up.
- **Files:**
  - `lambdas/post-confirmation/index.ts` — on Cognito Post Confirmation,
    calls `AdminAddUserToGroup` with group `Users`
    (`USERS_GROUP_NAME` env, default `"Users"`); failures are logged, not
    fatal, so sign-up never breaks.
  - `lambdas/rest-approve-pair/index.ts` — checks the caller's JWT groups
    claim for `Admins` (`ADMINS_GROUP_NAME`, default `"Admins"`); non-admins
    get 403 "Only members of the Admins group can approve or reject Pairs."
  - `infra/` (CDK stack) — creates both groups and wires the Post
    Confirmation trigger to the Lambda.
  - `frontend/src/pages/AdminQueue.tsx` — the admin review queue UI.
- **Demo line:** "A new Google sign-in lands in `Users` by itself. Only
  `Admins` can approve — the Lambda checks the JWT group claim, so the
  frontend cannot fake it."

### 3. REST + GraphQL, both protected

- **What:** The same Pair logic is exposed twice — REST through API
  Gateway and GraphQL through AppSync — and both require a valid Cognito
  JWT. Public reads return approved pairs only; writes require auth.
- **Files:**
  - `lambdas/rest-submit-pair/index.ts` — `POST /pairs`; validates both
    photos, years, and place; writes `status: "pending"`.
  - `lambdas/rest-approve-pair/index.ts` — `POST /pairs/{id}/approve`;
    Admins only.
  - `lambdas/rest-get-upload-url/index.ts` — presigned S3 upload URLs.
  - `lambdas/appsync-resolver/index.ts` — GraphQL queries/mutations
    (`pairs`, `pair(id)`, `submitPair`, `reviewPair`) over the same logic.
  - `lambdas/shared/pair.ts` — the shared Pair type and validation used by
    both APIs, so the rules cannot drift.
  - `frontend/src/lib/api.ts` — calls GraphQL when `VITE_GRAPHQL_URL` is
    set, REST (`${VITE_API_URL}/pairs`) otherwise; falls back to local seed
    data when no backend is configured.
  - `infra/` (CDK stack) — API Gateway REST API + AppSync GraphQL API,
    both with Cognito authorisers.
- **Demo line:** "REST and GraphQL share one Lambda layer and one
  validator. The authoriser rejects unauthenticated calls before any code
  runs."

### 4. S3 upload / view

- **What:** Photos live in S3, two objects per pair (then + now). Uploads
  use presigned URLs so the browser never holds AWS keys; viewing loads
  the photo URLs straight from S3 into the slider.
- **Files:**
  - `lambdas/rest-get-upload-url/index.ts` — issues a presigned PUT URL per
    photo (then and now separately).
  - `lambdas/rest-submit-pair/index.ts` — stores `thenPhotoKey` /
    `nowPhotoKey` (S3 keys) on the Pair; rejects a pair missing either key.
  - `lambdas/shared/pair.ts` — `thenPhotoKey`, `nowPhotoKey`,
    `thenPhotoUrl`, `nowPhotoUrl` fields.
  - `frontend/src/components/ThenNowSlider.tsx` — the slider that overlays
    the two S3 photo URLs.
  - `frontend/src/pages/SubmitPair.tsx` — the submit form (two photo
    uploads, both required).
  - `frontend/src/data/seedPairs.ts` — seed pairs with their photo keys/URLs.
  - `infra/` (CDK stack) — the S3 bucket for pair photos.
- **Demo line:** "The browser uploads directly to S3 with a short-lived
  presigned URL. The Pair only stores the keys — the slider reads the
  images back from S3."

### 5. Amplify CI/CD from GitHub `main`

- **What:** Every push to `main` rebuilds and redeploys the frontend
  automatically. No manual deploys.
- **Files:**
  - `amplify.yml` — build spec: `npm ci`, `npm run build:frontend`,
    publish `frontend/dist` (`baseDirectory: frontend/dist`).
  - `package.json` — root scripts: `build:frontend` delegates to the
    frontend workspace.
  - `README.md` → "Step 3 — GitHub repo creation + Amplify connect" —
    the exact connect steps.
- **Demo line:** "Push to `main`, Amplify builds `frontend/dist` from
  `amplify.yml` and publishes it. The live URL updates with no manual step."

### 6. GitHub Actions — 5 checks

- **What:** `.github/workflows/ci.yml` runs on every push and pull request
  to `main`, with six jobs (five checks + build).
- **Files:**
  - `.github/workflows/ci.yml` —
    1. `lint` — ESLint (`npm run lint`, root `eslint.config.js`).
    2. `format` — Prettier `--check` (`npm run format:check`).
    3. `secret-scan` — Gitleaks action (full history, `fetch-depth: 0`).
    4. `static-analysis` — CodeQL `javascript-typescript`
       (init → autobuild → analyze).
    5. `dependency-scan` — `npm audit --audit-level=high` always, plus Snyk
       (`npx snyk test --all-projects --severity-threshold=high`) when the
       `SNYK_TOKEN` repo secret is set. The token is read through a job
       `env` var because `secrets` is not allowed in a step `if:`.
    6. `build` — `npm ci`, type-check Lambdas, build frontend, compile
       infra, `cdk synth`; needs lint + format to pass first.
  - `.prettierrc`, `eslint.config.js` — the configs the checks enforce.
- **Demo line:** "Open the Actions tab on any push: green ticks for lint,
  format, Gitleaks, CodeQL, Snyk, and build. Snyk is the only soft job —
  it warns instead of failing when the token is missing."

### 7. CloudWatch

- **What:** Every Lambda invocation, API Gateway request, and AppSync
  operation logs to CloudWatch; metrics and alarms surface errors.
- **Files:**
  - `lambdas/post-confirmation/index.ts`,
    `lambdas/rest-submit-pair/index.ts`,
    `lambdas/rest-approve-pair/index.ts` — `console.log` / error logging
    on every path, including the non-fatal group-add failure.
  - `infra/` (CDK stack) — CloudWatch log groups (default Lambda logging),
    error/latency metrics, and alarms on elevated 5xx rates.
  - `docs/architecture.md` — CloudWatch in the diagram and the "Errors
    and observability" flow.
- **Demo line:** "CloudWatch Logs shows each request; the alarm fires if
  the 5xx rate spikes. Debugging a failed submit starts in the Lambda log
  group, not in guesswork."

### 8. Amplify deployment / live link

- **What:** The finished app is live on Amplify Hosting at a public URL,
  which is the link submitted with the project.
- **Files:**
  - `amplify.yml` — the deploy spec (see requirement 5).
  - `README.md` → "Step 3" — connect steps; "Step 4" — env vars.
  - `docs/deployment-checklist.md` — the ordered go-live checklist with a
    slot for the live URL.
- **Demo line:** "The live link is `https://main.<id>.amplifyapp.com`
  (paste the real URL from the checklist). It serves the same build CI
  verified on `main`."

## Likely viva questions

**Q: Why a pair, and not single photos?**
A: The whole idea is re-photography — the same spot, then and now. A single
photo has no "then" to compare against, so the data model makes a pair the
only content type: both photo keys are required, the submit Lambda rejects a
pair missing either one, and the slider UI assumes exactly two images.

**Q: How does Google sign-in work here?**
A: Google is an external identity provider on a Cognito User Pool. The user
clicks Sign in with Google, Cognito redirects to Google, Google returns a
code, and Cognito issues JWTs to the browser. The app never sees the Google
password, and the redirect URI is fixed to the Cognito domain.

**Q: What stops a normal user from approving their own pair?**
A: Approval is enforced in the Lambda, not the UI. The approve handler reads
the `cognito:groups` claim from the JWT and returns 403 unless it contains
`Admins`. Hiding the button in the frontend is cosmetic — the real check is
server-side, so it cannot be bypassed from the browser.

**Q: Why both REST and GraphQL?**
A: The assignment asks for both. They share the same Lambda code and the
same validator in `lambdas/shared/pair.ts`, so the rules — two photos,
valid years, admin-only approval — are identical on both APIs and cannot
drift apart.

**Q: Where do the photos actually live?**
A: In S3, two objects per pair. The browser uploads with a short-lived
presigned URL from the upload Lambda, so no AWS keys ever reach the browser.
DynamoDB stores only the S3 keys and the derived view URLs.

**Q: What happens if someone submits a pair with one photo?**
A: The submit Lambda rejects it with a 400: "A Pair needs BOTH photos — an
old photo and a new photo from the same spot. Single photos are not
allowed." Nothing is written to DynamoDB, and the frontend form also
requires both uploads before it can be submitted.

**Q: How do you know the deployment is healthy?**
A: Three places: GitHub Actions must be green on `main`, Amplify must show
a successful build for the same commit, and CloudWatch must show no error
spike on the Lambda and API metrics. If any of the three is red, the
deployment is not trusted.

**Q: What does the Post Confirmation trigger do, exactly?**
A: It fires once, right after Cognito confirms a new user, and adds that
user to the `Users` group with `AdminAddUserToGroup`. Admins are added to
the `Admins` group manually, so nobody can self-promote by signing up.

**Q: Why serverless — why no EC2 server?**
A: The workload is bursty (a class demo, then idle) and the assignment is
about cloud-native services. Lambda, API Gateway, AppSync, DynamoDB, S3,
and Cognito scale to zero, need no patching, and each maps to one
requirement, which makes the architecture easy to explain and to mark.

**Q: What would you add with more time?**
A: Three things: image moderation on upload, a map view pinning each pair
to its Lahore spot, and CloudFront in front of S3 so the slider photos load
faster. None of them changes the pair model or the auth flow.

## One-minute demo script

1. Open the live Amplify link; show the gallery of approved pairs.
2. Drag the then/now slider on the Badshahi Mosque pair.
3. Sign in with Google; submit a pair (both photos) — it appears as
   `pending` in the admin queue, not in the gallery.
4. As an Admin, approve it — it appears in the gallery.
5. Show the GitHub Actions run for the same commit (all green) and the
   CloudWatch log group for the submit Lambda.
