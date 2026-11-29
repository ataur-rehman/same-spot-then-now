# Submission checklist — 22L-7841_FinalProject.pdf

**Student:** Ata, roll number **22L-7841**
**Course:** Intro to Cloud Computing, BCS 9A — instructor Muhammad
Kamran, TA Burhan Shahzad
**Deadline:** Friday 27 November 2026 (no extension)
**App:** Same Spot, Then & Now (serverless re-photography: old + new
photo of the same Lahore spot, then/now slider, Admin approval)
**Submission file:** `22L-7841_FinalProject.pdf` — one PDF, all four
sections below, GitHub and live links clickable and working at
grading time. Do not delete the deployment until grading is complete.

## The 4 PDF sections

### 1. Architecture diagram — READY (pending one re-check at PDF time)

- Source: `docs/architecture.md` (Mermaid, 15 nodes).
- Rendered: `docs/architecture.svg` (78,085 bytes) and
  `docs/architecture.png` (961×1040 px) — rendered 23 Nov 2026,
  visually verified legible (all node labels readable).
  How it was rendered and how to re-render: see
  `docs/architecture-diagram-note.md`.
- **Use the PNG in the PDF** (the SVG uses `foreignObject` labels,
  which some PDF tools drop).
- At PDF time: re-open `docs/architecture.png` once and confirm
  nothing was cropped in the PDF layout.

### 2. Proof of deployment — BLOCKED on Ata's deploy

Nothing here exists yet. Needed, in order (see
`docs/deployment-checklist.md` for the exact steps):

- [ ] GitHub repo created and `main` pushed (repo URL goes in the
      PDF; instructor and TA must be able to access it).
- [ ] GitHub Actions CI green on `main` — screenshot the workflow
      run showing all five checks: ESLint, Prettier, Gitleaks,
      CodeQL, Snyk (Snyk may show "skipped" with no `SNYK_TOKEN`;
      that is expected — see `README.md`).
- [ ] `npx cdk deploy` succeeds (region `ap-south-1`) — screenshot
      the CDK outputs.
- [ ] Amplify app connected to the repo, first build succeeds —
      screenshot the Amplify build/deployment pipeline.
- [ ] Workflow file visible in the repo (`.github/workflows/ci.yml`).

### 3. Live link — BLOCKED on Ata's deploy

- [ ] Amplify live URL: [LIVE LINK] — paste back from the Amplify
      console after the first successful build
      (`https://main.<id>.amplifyapp.com`).
- [ ] API Gateway URL: [API GATEWAY URL] — paste back from
      `npx cdk deploy` outputs.
- [ ] AppSync GraphQL URL: [APPSYNC URL] — paste back from
      `npx cdk deploy` outputs.
- [ ] Cognito User Pool ID: [COGNITO POOL ID] — paste back from
      `npx cdk deploy` outputs (format `ap-south-1_<XXXXXXXXX>`).
- [ ] Smoke-test the live link before submitting: gallery loads,
      then/now slider works on a seed pair, Google sign-in works,
      submit-a-pair and Admin-approve work (see
      `docs/deployment-checklist.md` §6).
- [ ] Put the live link in the PDF as a clickable link and open it
      from the finished PDF once to confirm it works.

### 4. Findings report — DRAFT READY

- Draft: `docs/findings-report.md` — 449 words, first person,
  covers Cognito + Google, REST vs GraphQL, S3 presigned uploads,
  Amplify CI/CD, GitHub Actions checks, CloudWatch, the hardest
  parts (auth redirect URIs, the pair-only rule, the approval flow)
  and the impact on Ata's understanding of cloud/serverless.
- It invents no deployment results, live-link numbers or CI run
  results — those are bracketed placeholders
  (`[LIVE LINK]`, `[GITHUB REPO URL]`,
  `[AMPLIFY BUILD SCREENSHOT]`, `[CI WORKFLOW SCREENSHOT]`) to be
  replaced with the real values/screenshots after deployment.
- At PDF time: replace the placeholders, then re-check the report
  still fits on one page.

## Seed photos (for the gallery / screenshots)

- `frontend/public/pairs/` — 5 of 8 seed photos downloaded and
  verified as valid JPEGs (see `frontend/public/pairs/SOURCES.md`
  for source URL + licence per file).
- 3 "then" photos (`then-badshahi.jpg`, `then-anarkali.jpg`,
  `then-lahore-fort.jpg`) are still remote-only: Wikimedia returned
  HTTP 429 on the 23 Nov 2026 retry. They load from their direct
  Commons URLs in the meantime; re-run the download in
  `SOURCES.md` after the rate limit clears. No AI-generated images
  are used anywhere.

## What Ata must paste back (deploy outputs only)

Amplify URL, API Gateway URL, AppSync URL, Cognito Pool ID — and
nothing else. AWS secret keys and the Google client secret are NEVER
pasted in chat; they stay in the local `.env` / AWS CLI config only.
