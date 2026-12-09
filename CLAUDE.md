# Fayda Partner Readiness Kit

Read this whole file before doing anything. It is the project brief, the rules and the build plan.

## What we are building and why

This is a prototype for the **KAMA 2026 Round 1** innovation programme, challenge **FaydaVerse 02: "Institutions connected in days"**.

- **The problem:** an institution (bank, agency, company) takes about **14 days** to connect to Fayda, Ethiopia's national digital ID. Over 300 million bank accounts and wallets must be linked, so onboarding speed matters.
- **The challenge asks:** how can any institution connect to Fayda in days, not weeks, with its questions answered as they arise?
- **Our answer:** a guided onboarding layer that sits **on top of** FaydaVerse's existing FaydaPartners portal. It gets institutions ready before they submit, catches mistakes early, gives them working code, answers questions instantly and measures every stage.
- **We do not rebuild the portal.** It already has documentation, an in-browser playground, sandbox test credentials, a registration form, a basic certificate format checker, support and messaging. We fill the gaps.

### What the KAMA pilot will measure (design every feature to move one of these)

1. Days from request to go-live, against the 14-day baseline
2. Days spent in each onboarding stage
3. Share of requests complete the first time
4. Questions per partner, and how fast they are answered

### The five parts

| # | Part | Moves measure | Status |
|---|------|---------------|--------|
| 1 | Readiness checklist | 1, 3 | Built in `apps/web` (React), with print view and .txt export; items in `packages/checklist` |
| 2 | Certificate pre-check | 3 | Built in `apps/web` (React), runs only in the browser; logic in `packages/cert-check` |
| 3 | Sandbox starter kits with "run a test login" | 1 | To build |
| 4 | AI help desk (English and Amharic) | 4 | To build |
| 5 | Stage tracker and dashboard | 1, 2 | To build |

## Hard rules (never break these)

1. **Independent, not official.** Every page says it is an independent prototype for the KAMA challenge, not an official FaydaVerse tool. Never use the Fayda or FaydaVerse logo, colours or branding, and never make a page that could be mistaken for the real portal or a real login page.
2. **No secrets in code or git.** Sandbox client IDs and private keys live only in `.env` files, which are git-ignored. Never print a private key in logs, UI or test output. Never commit `.env`.
3. **Sandbox only.** Only use the sandbox test credentials and test Fayda numbers (FANs) shown on the portal's Documentation page. Never use a real person's Fayda number. Never call production endpoints with real data.
4. **Certificates are checked locally.** The certificate pre-check runs in the user's browser and never uploads anything. Keep it that way. If a user pastes a private key, refuse it and warn them.
5. **No made-up facts.** If you do not know a FaydaVerse rule, timing or API detail, say so in the code comments and in the UI ("to be confirmed with FaydaVerse"). Do not invent lead times, fees or approval steps.
6. **Ask before** adding a paid service, a new external API, or anything that sends user data off the device.

## Verified facts (from the FaydaPartners portal, 8 December 2026)

Treat these as the source of truth. If the portal changes, update this section first.

### Registration form

Step 1 is choosing the organisation type:

- **Government entity:** Executive Organ, State Owned Enterprise, Judicial Organ, Democratic Institution
- **Non-government entity:** Civil Society Organization, Private Company (other than financial institution), Financial Institution, UN Agencies

Step 2 fields, **both types**: email, name of the organisation, type, website (optional), organisation description, use case for the Fayda system, organisation address, legal contact (name, phone), technical contact (name, phone, email), city, state, country (optional), postal code (optional), INSA Security Clearance Certificate (PDF, max 10 MB), Root CA certificate, Intermediate certificate (optional), Partner/Leaf certificate, redirect URL(s) (comma separated), public logo URL (direct link to the image file).

- **Non-government only:** registration number, tax ID, Commercial Registration (PDF, max 10 MB), Business License (PDF, max 10 MB).
- **Government only:** establishment legislation number.
- **Financial institutions:** Fayda's integration page first asks "Are you an NBE-licensed financial institution?" The path may differ. Not yet confirmed.

### Certificate rules

- PEM text, `.crt` or `.cer`, starting `-----BEGIN CERTIFICATE-----` and ending `-----END CERTIFICATE-----`.
- The Partner/Leaf certificate must be an **OV SSL certificate from a trusted certificate authority**.
- Its Organization Name (O) field must match the organisation name on the form **exactly**.
- X.509 **version 3**.
- The portal's own validator only checks the format in the browser. Full checks (chain, expiry) run only after submission.

### After submission

- OIDC client details appear only after full onboarding.
- Messaging with the FaydaVerse technical team opens once the partner profile is set up.
- Support form replies within 24 to 48 hours. Email api_support@id.et, phone +251 113 720 006, Monday to Friday 8:30 to 17:30.
- The portal has a Usage & Billing page, so the service is likely paid. Fees are not confirmed.

### Technical integration (VeriFayda 2.0, eSignet, OpenID Connect)

- Flow: authorization code flow with PKCE (`code_verifier` and `code_challenge`) and `private_key_jwt` client authentication.
- Authorization endpoint: `https://esignet.ida.fayda.et/authorize`
- Token endpoint: `https://esignet.ida.fayda.et/v1/esignet/oauth/v2/token`
- Userinfo endpoint: `https://esignet.ida.fayda.et/v1/esignet/oidc/userinfo` (the response is a signed JWT, not plain JSON)
- Client assertion: JWT signed with **RS256**, `client_assertion_type=urn:ietf:params:oauth:client-assertion-type:jwt-bearer`, short expiry (the portal's example uses 15).
- The private key is given as a **base64-encoded RSA JWK**.
- Official sample app: https://github.com/National-ID-Program-Ethiopia/oidc-test-app (React front end, Node/Express back end). Read it before writing any starter kit.
- Full docs: the "VeriFayda 2.0 (eSignet) Relying Party Integration Documentation" page on nidp.atlassian.net, linked from the portal's Documentation page.
- **Sandbox credentials and test FANs:** copy them from the portal's Documentation page into `.env`. Never paste them into code.

## Repository layout

```
CLAUDE.md                      this file
README.md                      short human-facing intro
docs/PROMPTS.md                the step-by-step prompts for building each phase
prototype/index.html           working single-file prototype of parts 1 and 2 (published version)
prototype/template.html        same page before the checker and samples are inlined
apps/web/                      React + Vite + TypeScript app: checklist and certificate pre-check (see its README)
apps/web/e2e/                  Playwright tests at 390px and 1280px
apps/api/                      placeholder until Phase 2
packages/cert-check/src/       certificate checking logic in TypeScript (browser and Node)
packages/cert-check/test/      original 12 cases, 22 extra cases, a parity test, and private-key tests
packages/cert-check/test/legacy/checker.cjs
                               the original checker.js, unchanged, used only as the parity reference
packages/checklist/src/        checklist items, groups and organisation types as typed data
scripts/make-test-certs.sh     makes throwaway test certificates for the tests
.github/workflows/test.yml     CI: lint, format check, build, unit tests and end-to-end tests on Node 22 and 24
```

Packages are ESM, built with `tsc -b` into each package's `dist/` (git-ignored). Tests run against the built output.
TypeScript is pinned to 6.0.x because typescript-eslint does not support TypeScript 7 yet.

Target layout once built (create folders as each phase needs them):

```
apps/web/                      React + Vite + TypeScript front end (parts 1, 2, 4 UI, 5 dashboard)
apps/api/                      Node + Express + TypeScript back end (test login, help desk, tracker)
packages/cert-check/           certificate logic, ported to TypeScript, still runs in the browser
packages/checklist/            checklist items as data, shared by web and api
starter-kits/node/             minimal working login, one folder per language
starter-kits/python/
starter-kits/java-spring/
starter-kits/dotnet/
starter-kits/php-laravel/
starter-kits/flutter/
helpdesk/corpus/               documents the help desk answers from, with their source URLs
```

Use the same stack as the official sample (React + Node/Express) so FaydaVerse engineers find it familiar.

## Commands

```
npm install
npm run certs         # make throwaway test certificates (needs openssl)
npm run build         # compile the TypeScript packages
npm run dev           # run the web app at http://localhost:5173
npm run build:web     # production build of the web app into apps/web/dist
npm test              # build, then run every workspace's tests (packages and web unit tests)
npm run e2e           # end-to-end tests of the web app at 390px and 1280px
npm run lint          # ESLint
npm run format        # Prettier, rewrite files
npm run format:check  # Prettier, check only
npm run check         # lint, format check and test: what CI runs
```

Needs Node.js 20.19 or newer (CI uses 22 and 24).

Add new commands here whenever you add them to package.json.

## Build plan

Work one phase at a time. At the end of each phase: run all tests, update the status table above, and stop for review.

### Phase 0: Set up the project properly
- Turn the repo into npm workspaces with `apps/web`, `apps/api` and `packages/*`.
- Port `packages/cert-check/checker.js` to TypeScript. Keep behaviour identical: all 12 existing tests must still pass.
- Move checklist items into `packages/checklist` as typed data, with a `appliesTo` field (gov, ngo, all) and a `longLead` flag.
- Add ESLint, Prettier and a GitHub Actions workflow that runs tests.
- **Done when:** `npm test` passes from the root and CI is green.
- **Status (8 December 2026):** done. 42 tests pass locally and CI is green on GitHub.

### Phase 1: Rebuild parts 1 and 2 in the web app
- Recreate the prototype's checklist and certificate pre-check in `apps/web`, matching its behaviour and design.
- Keep the certificate check fully client-side.
- Add: print-friendly checklist view, and an export of the checklist status as text.
- **Done when:** every feature in `prototype/index.html` works in the new app, tested on a 390 px phone width and a 1280 px desktop width.
- **Status (8 December 2026):** done locally. 79 unit tests and 63 end-to-end tests (both widths) pass. Deliberate differences from the prototype are listed in `apps/web/README.md`.

### Phase 2: Sandbox starter kits (part 3)
- One folder per language in `starter-kits/`. Start with Node, then Python, Java (Spring Boot), .NET, PHP (Laravel), Flutter.
- Each kit does the full flow: build the authorization URL with PKCE, handle the callback, sign the client assertion with the base64 JWK, exchange the code for tokens, call userinfo, verify and decode the signed userinfo JWT, and show the result.
- Each kit reads its settings from `.env` and ships a `.env.example` with variable names only, matching the portal's names: `CLIENT_ID`, `REDIRECT_URI`, `AUTHORIZATION_ENDPOINT`, `TOKEN_ENDPOINT`, `USERINFO_ENDPOINT`, `EXPIRATION_TIME`, `ALGORITHM`, `CLIENT_ASSERTION_TYPE`, `PRIVATE_KEY`.
- Each kit has a README with: what you need, three commands to run it, and the five most common errors with fixes.
- Add a `doctor` script per kit that checks the setup before running: env variables present, private key decodes to a valid RSA JWK, redirect URI matches, endpoints reachable.
- **Done when:** the Node kit completes a real sandbox login with a test FAN and the default test OTP, and each other kit at least builds and passes its doctor check. Record which kits were tested live and which were not.

### Phase 3: AI help desk (part 4)
- Answers only from documents in `helpdesk/corpus/`, and every answer cites its source page. If the answer is not in the corpus, say so and offer to pass the question to FaydaVerse support.
- Works in English and Amharic.
- Logs each question, the answer, the time taken, and whether it was escalated (this feeds pilot measure 4). Store no personal data beyond what is needed.
- The model provider and API key come from `.env`. Ask before choosing a paid provider.
- **Done when:** it answers 20 real integration questions correctly from the corpus, refuses questions outside it, and the log works.

### Phase 4: Stage tracker and dashboard (part 5)
- Model the onboarding stages: preparing documents, INSA clearance, OV certificate, submitted, under review, approved, sandbox tested, live. Mark which stages are guesses to be confirmed with FaydaVerse.
- Record a timestamp when each stage starts and ends.
- Dashboard: days from request to go-live per partner and on average against 14, days per stage, share complete at first submission, questions per partner and answer time.
- Use clearly labelled sample data until real pilot data exists.
- **Done when:** the dashboard shows all four pilot measures from sample data, and the sample data is labelled as sample everywhere.

### Phase 5: Demo for the application
- A 2 to 3 minute walkthrough: checklist, certificate pre-check catching a mistake, a starter kit doing a sandbox login, the help desk answering a question, the dashboard.
- Deploy the web app somewhere free and public, with the "independent prototype" label visible on every page.

## Design and writing conventions

- **Look:** calm and plain (changed from the prototype's "Swiss timetable" on 9 December 2026, at the owner's request). Warm off-white background, white cards with a hairline border and 10px corners, coffee-brown (`#6f4325`) for actions and the current step, soft green, amber and red only for status. Font: Archivo at normal width, 600 to 700 for headings. No gradients, glass effects, heavy shadows or emoji. The palette deliberately avoids Fayda's own colours (navy `#0a2e4a`, teal `#1a5a6a`, mint `#47f4c7`), per hard rule 1. Tokens, light and dark, are in `apps/web/src/styles.css`, and `contrast.test.ts` checks every text colour meets WCAG AA.
- **Status icons:** pass = green tick on a soft green circle, warn = amber outlined "!", fail = red filled cross. Checklist statuses: ○ Not started, ◐ In progress, ✓ Ready. Shape always carries the meaning as well as colour.
- **Accessibility:** 44 px minimum tap targets, visible focus outline, works with keyboard only, colour is never the only signal.
- **Writing:** British spelling (organisation, licence). Plain, short sentences. **Never use em dashes** in any user-facing text or docs. Error messages say what is wrong and exactly how to fix it.
- **Mobile first:** most users will be on a phone or a narrow window. Test at 390 px.

## Working style for Claude Code

- Before writing code for a phase, show a short plan and wait for approval.
- Make small commits with clear messages.
- Write tests alongside features, especially for anything that parses certificates, keys or tokens.
- When something about Fayda is uncertain, stop and ask rather than guessing.
- After each phase, update the status table and the Commands section in this file.
