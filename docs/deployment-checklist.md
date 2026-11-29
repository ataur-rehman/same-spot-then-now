# Deployment Checklist — Same Spot, Then & Now

**Student:** Ata — roll number **22L-7841**
**Course:** Intro to Cloud Computing, BCS 9A — instructor Muhammad Kamran,
TA Burhan Shahzad
**Submission file:** `22L-7841_FinalProject.pdf`
**Deadline:** Friday 27 November 2026 (no extension)
**Region:** `ap-south-1`
**Cognito domain:** `same-spot-then-now.auth.ap-south-1.amazoncognito.com`
**Google redirect URI:**
`https://same-spot-then-now.auth.ap-south-1.amazoncognito.com/oauth2/idpresponse`

Tick each box in order. Items marked TODO need a value from Ata — the
values are pasted back in chat only where the checklist says it is safe.
AWS secret keys and the Google client secret are NEVER pasted in chat;
they stay in the local `.env` / AWS CLI config only.

## 0. Details to fill in (TODOs)

- [ ] GitHub repo URL: TODO — `https://github.com/<username>/same-spot-then-now`
- [ ] AWS account: TODO — personal AWS account (confirm with
      `aws sts get-caller-identity`; paste only the Account ID, never keys)
- [ ] Google OAuth Client ID: TODO — in local `.env` only, never in chat
- [ ] Google OAuth Client Secret: TODO — in local `.env` / Cognito only,
      never in chat
- [ ] Amplify live URL: TODO — `https://main.<id>.amplifyapp.com`
- [ ] API Gateway URL: TODO — from `npx cdk deploy` outputs
- [ ] AppSync GraphQL URL: TODO — from `npx cdk deploy` outputs
- [ ] Cognito User Pool ID: TODO — from `npx cdk deploy` outputs
      (format `ap-south-1_<XXXXXXXXX>`)
- [ ] Cognito App Client ID: TODO — from `npx cdk deploy` outputs

## 1. Code ready

- [ ] `npm run lint` passes at the repo root
- [ ] `npm run format:check` passes at the repo root
- [ ] `npm run build` passes (frontend + infra)
- [ ] GitHub Actions on `main` is green (lint, format, Gitleaks, CodeQL,
      Snyk, build) — Snyk may show "skipped" if no `SNYK_TOKEN` is set;
      that is expected, see `README.md`
- [ ] No secrets in the repo (`git log` / Gitleaks clean; `.env` untracked)

## 2. Google OAuth client (Google Cloud Console)

- [ ] OAuth client ID created (Web application, name `Same Spot Then Now`)
- [ ] Authorised JavaScript origins include `http://localhost:5173` and the
      Amplify live URL (add the Amplify URL after step 4)
- [ ] Authorised redirect URI is exactly
      `https://same-spot-then-now.auth.ap-south-1.amazoncognito.com/oauth2/idpresponse`
- [ ] Client ID + Client Secret copied into the **local `.env` only**

## 3. Backend deploy (AWS CLI / CDK)

- [ ] AWS CLI configured locally (`aws configure`, region `ap-south-1`);
      `aws sts get-caller-identity` shows the personal account
- [ ] `cd infra && npm install`
- [ ] `npx cdk bootstrap aws://<ACCOUNT_ID>/ap-south-1` (once)
- [ ] `npx cdk deploy --require-approval never` succeeds
- [ ] Outputs pasted back: API Gateway URL, AppSync URL, User Pool ID,
      App Client ID, Cognito domain

## 4. Cognito — Google provider

- [ ] Google identity provider exists on the User Pool (created by CDK
      from `-c googleClientSecret=...`)
- [ ] After Amplify is live: `npx cdk deploy -c googleClientSecret=... -c appUrl=https://main.<id>.amplifyapp.com`
      (sets Cognito callback/sign-out URLs and API/S3 CORS)
- [ ] Make yourself Admin: Cognito → User Pool → Groups → Admins → add
      your Google user (after your first sign-in)
- [ ] Test sign-in: Google account signs in and lands back on the app

## 5. GitHub + Amplify

- [ ] Repo created on GitHub and `main` pushed
- [ ] Amplify app connected to the repo, branch `main`
- [ ] `amplify.yml` detected (builds `frontend/dist`)
- [ ] Environment variables set in Amplify (see `README.md` step 4):
      `VITE_API_URL`, `VITE_GRAPHQL_URL`, `VITE_AWS_REGION=ap-south-1`,
      `VITE_COGNITO_USER_POOL_ID`, `VITE_COGNITO_USER_POOL_CLIENT_ID`,
      `VITE_COGNITO_DOMAIN=same-spot-then-now.auth.ap-south-1.amazoncognito.com`
- [ ] First Amplify build succeeds; live URL noted above

## 6. End-to-end smoke test (live site)

- [ ] Gallery loads; then/now slider works on a seed pair
- [ ] Sign in with Google works; user lands in the `Users` group
- [ ] Submit a pair with both photos → appears as `pending`, not public
- [ ] Submit with one photo → rejected (400, both photos required)
- [ ] Admin approves a pending pair → appears in the public gallery
- [ ] Non-admin approve attempt → 403
- [ ] CloudWatch shows the Lambda invocations, no error spike

## 7. Submission

- [ ] Live Amplify URL written into `22L-7841_FinalProject.pdf`
- [ ] GitHub repo URL written into `22L-7841_FinalProject.pdf`
- [ ] Architecture diagram (`docs/architecture.md`) included/referenced
- [ ] PDF named exactly `22L-7841_FinalProject.pdf` and submitted before
      Friday 27 November 2026
