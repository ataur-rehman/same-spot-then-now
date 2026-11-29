# Architecture — Same Spot, Then & Now

Serverless, on AWS. The browser never talks to DynamoDB or S3 directly for
writes — every request goes through an authenticated API (REST or GraphQL),
and the APIs run as Lambda functions.

## System diagram

```mermaid
flowchart TB
    User([User — browser]) --> Amplify[AWS Amplify Hosting<br/>React frontend]
    User --> Cognito[Amazon Cognito<br/>User Pool + Google IdP]
    Cognito --> Google[(Google OAuth<br/>Sign in with Google)]
    Amplify --> Cognito
    Amplify --> APIGW[API Gateway<br/>REST API]
    Amplify --> AppSync[AWS AppSync<br/>GraphQL API]
    APIGW --> Lambda[AWS Lambda<br/>REST handlers]
    AppSync --> Lambda
    Lambda --> DynamoDB[(Amazon DynamoDB<br/>Pairs table)]
    Lambda --> S3[(Amazon S3<br/>then / now photos)]
    Lambda --> CloudWatch[Amazon CloudWatch<br/>logs, metrics, alarms]
    APIGW --> CloudWatch
    AppSync --> CloudWatch
    GH[GitHub — main branch] --> GHA[GitHub Actions CI<br/>lint, format, Gitleaks,<br/>CodeQL, Snyk, build]
    GH --> AmplifyCI[Amplify CI/CD<br/>build frontend/dist<br/>on every push to main]
    AmplifyCI --> Amplify
    CDK[AWS CDK — infra/] --> Cognito
    CDK --> APIGW
    CDK --> AppSync
    CDK --> Lambda
    CDK --> DynamoDB
    CDK --> S3
```

> The diagram above is the source of truth. Rendered copies are committed
> as `docs/architecture.svg` and `docs/architecture.png` (rendered
> 23 Nov 2026 from this exact Mermaid block; see
> `docs/architecture-diagram-note.md` for how, and for the command to
> re-render it locally). Use the PNG in the submission PDF — the SVG
> renders its labels with `foreignObject`, which some PDF tools drop.

## Components

| Component             | Service            | Purpose                                                                     |
| --------------------- | ------------------ | --------------------------------------------------------------------------- |
| Frontend              | Amplify Hosting    | React + Vite app: gallery, then/now slider, submit form, admin review       |
| Auth                  | Cognito User Pool  | Google as an external identity provider; JWTs for every API call            |
| REST API              | API Gateway        | `GET /pairs`, `POST /pairs`, `POST /pairs/{id}/approve`, uploads, etc.      |
| GraphQL API           | AppSync            | `pairs`, `pair(id)`, `submitPair`, `reviewPair` queries/mutations           |
| Compute               | Lambda (Node.js)   | Business logic: pair validation, approval rules, presigned S3 URLs          |
| Data                  | DynamoDB           | `Pairs` table — one item per pair (see README for the fields)               |
| Photos                | S3                 | Two objects per pair: the "then" photo and the "now" photo                  |
| Observability         | CloudWatch         | Lambda/API logs, error metrics, alarms                                      |
| CI                    | GitHub Actions     | `.github/workflows/ci.yml` — lint, format, secret scan, CodeQL, Snyk, build |
| CD / hosting pipeline | Amplify CI/CD      | Every push to `main` rebuilds `frontend/dist` and redeploys                 |
| IaC                   | AWS CDK (`infra/`) | Defines every AWS resource above as code                                    |

## Request flow

### 1. Sign in (Google → Cognito)

1. The user clicks **Sign in with Google** in the frontend.
2. Amplify redirects to the Cognito hosted UI, which redirects to Google.
3. Google returns an authorisation code to Cognito; Cognito exchanges it
   for a Google profile and creates (or finds) a Cognito user.
4. Cognito issues JWTs (ID token + access token) to the browser.
5. The Cognito **Post Confirmation Lambda trigger** fires on first sign-up
   and adds the new user to the `Users` group (Admins are added to the
   `Admins` group manually — see `docs/viva-cheatsheet.md`, requirement 2).

### 2. View the gallery (public read, approved pairs only)

1. The frontend calls `GET /pairs` (REST) or the `pairs` query (GraphQL)
   with no auth needed for the public list — the Lambda only returns pairs
   whose `status` is `approved`.
2. Each pair carries the S3 URLs of its two photos; the browser loads them
   directly from S3 (public-read or presigned URLs, per the bucket policy).
3. The then/now slider overlays the two images so the user can drag between
   1962 and 2026.

### 3. Submit a pair (authenticated, Users group)

1. The signed-in user fills the form: title, place, old year, new year,
   story, and uploads two photos (then + now).
2. The frontend asks the API for presigned S3 upload URLs (one per photo),
   uploads both files straight to S3, then calls `POST /pairs` (or the
   `submitPair` mutation) with the two S3 keys.
3. The Lambda validates the pair: **both photos are required** — a request
   with only one photo is rejected with a 400. It also checks
   `oldYear < newYear` and that `place` is one of the five known places.
4. The pair is written to DynamoDB with `status: "pending"` and
   `submittedBy` set from the Cognito JWT — never from the request body.

### 4. Approve / reject (authenticated, Admins group only)

1. An Admin opens the review queue, which lists `pending` pairs.
2. Approving calls `POST /pairs/{id}/approve` (or `reviewPair`); the Lambda
   checks the caller's JWT for membership in the `Admins` Cognito group and
   rejects non-admins with 403.
3. DynamoDB updates the pair's `status` to `approved` (or `rejected`).
   Approved pairs appear in the public gallery immediately.

### 5. Errors and observability

- Every Lambda invocation, API Gateway request, and AppSync operation logs
  to CloudWatch Logs.
- CloudWatch metrics track invocation counts, errors, and latency; alarms
  fire on elevated 5xx rates (see `docs/viva-cheatsheet.md`, requirement 7).
- A failed deploy or a failing check is visible in GitHub Actions first —
  the build job blocks merges that do not compile.

## Data flow (one picture, in words)

```
Google sign-in -> Cognito JWT -> browser
browser -> REST / GraphQL (JWT in Authorization header)
  -> Lambda (validate: 2 photos, years, place, group)
    -> DynamoDB (Pair item) + S3 (2 photo objects)
browser -> S3 (photo URLs for the slider)
everything -> CloudWatch (logs/metrics/alarms)
GitHub main -> GitHub Actions (checks) + Amplify (deploy)
```

## Key design decisions

- **Pair, not photo.** The whole product is built around the pair: the
  DynamoDB item, the validation, and the slider UI all assume exactly two
  photos of the same spot. This is the one rule the app never relaxes.
- **Two APIs, one rule set.** REST (API Gateway) and GraphQL (AppSync) use
  separate Lambda handlers that import the same validation code
  (`lambdas/shared/pair.ts`), so the both-photos rule cannot drift between
  APIs. Admin-only approval lives in the REST approve handler.
- **Auth at the edge.** API Gateway and AppSync both validate the Cognito
  JWT before Lambda runs; Lambda re-checks the group claim for admin
  actions. No unauthenticated writes exist.
- **Serverless, no servers.** No EC2, no containers to patch — the whole
  backend is Lambda + managed services, which is the point of the
  assignment's cloud-native requirement.
- **Infrastructure as code.** Every resource is declared in `infra/` (CDK),
  so the stack can be torn down and recreated with `npx cdk deploy`.
