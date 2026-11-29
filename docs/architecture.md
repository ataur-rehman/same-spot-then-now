# Architecture — Same Spot, Then & Now

Serverless, on AWS. Every API call is authenticated with a Cognito JWT, the
APIs run as Lambda functions, and photos go straight between the browser and
a private S3 bucket using short-lived presigned URLs.

## System diagram

![Architecture diagram](architecture.png)

Source: [`architecture.svg`](architecture.svg) (hand-drawn SVG, rendered to
PNG with headless Edge). The numbers match the request flow below.

## Components

| Component             | Service                    | Purpose                                                                                   |
| --------------------- | -------------------------- | ----------------------------------------------------------------------------------------- |
| Frontend              | Amplify Hosting            | React + Vite app: gallery, then/now slider, submit form, admin queue                      |
| Auth                  | Cognito User Pool          | Google as external identity provider; Hosted UI (PKCE); JWTs for API calls                |
| Groups                | Cognito groups             | `Admins` (approve/reject) and `Users` (default group)                                     |
| Default group trigger | Lambda (Post Confirmation) | Adds every new user to `Users`                                                            |
| REST API              | API Gateway + Lambda       | `GET /upload-url`, `POST /pairs`, `POST /pairs/{id}/approve` (Cognito authorizer)         |
| GraphQL API           | AppSync + Lambda           | `listPairs`, `getPair`, `submitPair` (Cognito user pool auth)                             |
| Data                  | DynamoDB                   | `same-spot-pairs` table — one item per pair                                               |
| Photos                | S3                         | Private bucket; two objects per pair (then + now)                                         |
| Observability         | CloudWatch                 | Lambda/API logs, dashboard (Lambda errors, API Gateway 5xx, AppSync 4xx/5xx), error alarm |
| CI                    | GitHub Actions             | ESLint, Prettier, Gitleaks, CodeQL, npm audit (+ Snyk with a token), build                |
| CD                    | Amplify CI/CD              | Every push to `master` (production branch) rebuilds and redeploys                         |
| IaC                   | AWS CDK (`infra/`)         | Defines every backend resource as code                                                    |

## Request flow

1. **Load the app.** The browser loads the React app from Amplify Hosting.
2. **Sign in.** The app redirects to the Cognito Hosted UI with
   `identity_provider=Google` (authorization code + PKCE). Cognito signs the
   user in with Google and returns tokens. On first sign-in the Post
   Confirmation Lambda adds the user to the `Users` group.
3. **REST.** API Gateway validates the JWT, then Lambda:
   - `GET /upload-url?kind=then|now` returns a presigned S3 PUT URL and key;
   - `POST /pairs` validates the pair (**both photos required**, else 400)
     and stores it as `pending`, with `submittedBy` taken from the token;
   - `POST /pairs/{id}/approve` with `{ "status": "approved" | "rejected" }`
     is allowed only for the `Admins` group (403 otherwise).
4. **GraphQL.** AppSync validates the JWT and calls the resolver Lambda.
   Non-admins see approved pairs plus their own; Admins see everything. Each
   returned pair carries presigned S3 GET URLs for its two photos.
5. **Photos.** The browser uploads (PUT) and views (GET) photos directly in
   the private bucket with the presigned URLs.

Signed-out visitors see the built-in seed pairs (static files shipped with
the app); the live API is never called without a token.

## Observability

- Every Lambda, API Gateway and AppSync logs to CloudWatch Logs.
- Dashboard `same-spot-then-now`: Lambda errors, API Gateway 5xx, AppSync
  4xx/5xx.
- Alarm `same-spot-lambda-errors`: any Lambda error in a 5-minute period.

## Key design decisions

- **Pair, not photo.** The DynamoDB item, the validation and the slider all
  assume exactly two photos of the same spot.
- **Two APIs, one rule set.** REST and GraphQL use separate handlers that
  import the same validation code (`lambdas/shared/pair.ts`).
- **Authorization on the server.** Both APIs validate the Cognito JWT; the
  approve Lambda re-checks the `Admins` group claim. The UI only hides
  buttons for convenience.
- **Private storage.** The bucket blocks public access; all access is via
  presigned URLs issued to signed-in users.
- **Infrastructure as code.** Every backend resource is declared in
  `infra/lib/same-spot-stack.ts`.
