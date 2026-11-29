# Same Spot, Then & Now — Frontend

Re-photography app for the FAST-NUCES final project (Intro to Cloud
Computing, BCS 9A). Every post is a **pair**: an old photo and a new
photo taken from the exact same spot in Lahore, compared with a
then/now slider. Users submit pairs; admins approve them.

- **Student:** Ata Ur Rehman — Roll **22L-7841**
- **Deadline:** Fri 27 Nov 2026
- **Stack:** React 18 + Vite 6 + TypeScript, no heavy UI library.
- **Region:** ap-south-1 (locked default in `src/config.ts`).

## Run

```sh
npm install
npm run dev      # local dev server
npm run build    # tsc + vite build
npm run lint     # ESLint
npx prettier --check .
```

## What works locally (demo mode)

With no API URL configured, the app runs against the seed data in
`src/data/seedPairs.ts` and an in-memory store (`src/lib/api.ts`):

- **Home** — Linear hero (headline, CTAs, featured Badshahi pair
  slider, stats row), then a preview of the first 3 approved pairs.
- **Browse** — filter pills for place and decade, search by place or
  title, year timeline, grid of approved pairs, draggable then/now
  slider on every card.
- **Pair detail** — large slider, story, years, place, status, and
  photo credits (source + licence + attribution), prev/next pair.
- **Submit pair** — 2 steps: (1) upload Then + Now side-by-side with
  previews, (2) title, place, years, story, with a live slider
  preview. Both photos are required: submitting with only one shows
  an error. On submit the pair is added locally as pending and the
  page says clearly that it is not yet connected to the live API.
- **Admin queue** — pending / approved / rejected tabs, table-like
  rows with working Approve / Reject buttons (local only in demo
  mode).
- **About** — how re-photography works, the pair-only rule, photo
  sources.

## What is stubbed / not yet connected

- **No live API.** `src/lib/api.ts` has typed REST stubs
  (`submitPair`, `approvePair`, `rejectPair`, `getUploadUrl`) and
  GraphQL (`listPairs`, `getPair`) that call the backend only when
  `VITE_API_URL` / `VITE_GRAPHQL_URL` is set; otherwise they fall back
  to local seed data. Local changes are lost on reload.
- **No working sign-in.** `src/auth.ts` is a stub marked TODO-config.
  The "Sign in with Google" button is disabled until Cognito is
  configured, with the text "Configure Cognito to enable sign-in".
  It does not fake a login. When the Cognito user pool exists,
  sign-in goes through the Cognito Hosted UI.
- **No upload to S3 yet.** `getUploadUrl` returns a local placeholder
  key in demo mode; submitted files are previewed locally only.

## Configuration (locked defaults)

In `src/config.ts` (overridable via `.env.local`, see `.env.example`):

- Region: `ap-south-1`
- Cognito domain: `same-spot-then-now.auth.ap-south-1.amazoncognito.com`
- Google redirect URI:
  `https://same-spot-then-now.auth.ap-south-1.amazoncognito.com/oauth2/idpresponse`
- Google OAuth client ID (Web application, client name "Same Spot,
  Then & Now", public identifier):
  `468374320972-j4j7eed097jfi7doqpe4jte2235hkc5m.apps.googleusercontent.com`
- Google client SECRET: **never** stored in any file. Ata sets the
  real secret in his local deploy-time config himself; only the
  placeholder `GOOGLE_CLIENT_SECRET` appears in this repo.
- Cognito app client ID and user pool ID have no defaults — set
  `VITE_COGNITO_CLIENT_ID` / `VITE_USER_POOL_ID` once the user pool
  is created (deploy step, run by Ata — this repo does not deploy).

## Seed photos

Ata has no old photos of his own. All eight seed photos are sourced
from Wikimedia Commons — public-domain old photographs and
CC-licensed new photographs — with source URL, licence and
attribution recorded per photo in `src/data/seedPairs.ts` and shown
on the pair detail page. No photo is AI-generated. All eight files
are local in `public/pairs/` and `seedPairs.ts` points at them
(`/pairs/*.jpg`); nothing loads from a remote URL.

## Style (redesigned 23 Nov 2026 — Linear / Vercel premium, light only)

Inter (bundled via `@fontsource/inter`, no runtime webfont fetch),
white `#ffffff` background, `#fafafa` muted surfaces, near-black
`#0a0a0a` text, `#737373` secondary, hairline `#eaeaea` borders,
black primary buttons, and warm amber (`#b45309` / `#92400e` text,
`#f59e0b` at low opacity) used sparingly for the past — the Then tag,
the old year, the active filter pill, the slider handle — so it
resonates with the sepia old photos. No gradients, no purple, no
blue, no garish colours. Tokens and components live in
`src/index.css`. Pages: Home (Linear hero + featured pair + stats),
Browse (filter pills + search + timeline), Pair Detail (large slider,
prev/next), Submit (2-step with live preview), Admin Queue (status
tabs + table rows), About. Routing is state-based in `src/App.tsx`.
