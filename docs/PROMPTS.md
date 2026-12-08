# Step-by-step prompts for Claude Code

How to use this file: open the project folder in a terminal, type `claude`, and paste the prompts below one at a time. Wait for each step to finish and check the result before moving on. Claude Code reads `CLAUDE.md` automatically, so the prompts can stay short.

## Before you start

1. Install Node.js 20.19 or newer (22 or 24 recommended), Git and OpenSSL.
2. Install Claude Code and sign in.
3. In the project folder, run:
   ```
   git init
   npm install
   npm run certs
   npm test
   ```
   Every test should pass (`fail 0`). If not, paste the error into Claude Code and ask it to fix the setup.
4. Copy the sandbox credentials from the FaydaPartners portal's Documentation page into a file called `.env` in `starter-kits/node/` when you reach Phase 2. Never paste them into the chat or into code.

## Prompt 0: Orientation

```
Read CLAUDE.md and every file in the repo. Then tell me in plain words:
1. what this project is,
2. what already works,
3. anything in CLAUDE.md that looks unclear or risky.
Do not change any files yet.
```

## Prompt 1: Phase 0, project setup

```
Start Phase 0 from CLAUDE.md. First show me your plan as a short list and wait for my OK.
After I approve: set up npm workspaces, port the cert checker to TypeScript without changing
its behaviour, move the checklist items into packages/checklist, and add lint, formatting
and a CI workflow. All 12 existing tests must still pass. Commit when done.
```

Check: run `npm test`. All tests should pass.

## Prompt 2: Phase 1, rebuild the checklist and certificate pre-check

```
Start Phase 1 from CLAUDE.md. Rebuild prototype/index.html's two tools in apps/web using
React, Vite and TypeScript, matching its design and behaviour. Keep the certificate check
100% in the browser. Show me the plan first.
```

Then:

```
Run the web app and test it at 390px and 1280px widths. Compare every feature against
prototype/index.html and list anything missing or different. Fix the gaps.
```

## Prompt 3: Phase 2, the Node starter kit first

```
Start Phase 2 from CLAUDE.md with the Node starter kit only. Read the official sample at
github.com/National-ID-Program-Ethiopia/oidc-test-app first and follow its approach.
Include PKCE, the RS256 client assertion from the base64 JWK, token exchange, and decoding
the signed userinfo JWT. Add a doctor script and a README with the 5 most common errors.
Never print the private key. Show me the plan first.
```

Then put your sandbox values in `starter-kits/node/.env` yourself, and:

```
Run the Node kit's doctor script, then start it. I will log in with a test FAN and the
default test OTP from the portal. Help me fix anything that fails.
```

## Prompt 4: Phase 2, the other languages

```
Using the working Node kit as the reference, build the Python kit with the same features,
doctor script and README. Then stop so I can test it.
```

Repeat for Java (Spring Boot), .NET, PHP (Laravel) and Flutter, one at a time. For each, ask:

```
Which parts of this kit did you test against the real sandbox, and which did you not?
Write that in the kit's README.
```

## Prompt 5: Phase 3, AI help desk

```
Start Phase 3 from CLAUDE.md. First, help me build helpdesk/corpus: list the public Fayda
documents we should include, with their URLs, and I will confirm which ones to use.
Do not choose a paid AI provider without asking me.
```

Then:

```
Write 20 realistic questions a bank developer would ask while integrating with Fayda.
Run them through the help desk and show me each answer with its source. Mark any answer
that is wrong or not supported by the corpus.
```

## Prompt 6: Phase 4, stage tracker and dashboard

```
Start Phase 4 from CLAUDE.md. Build the stage tracker and the dashboard with clearly
labelled sample data. Show all four KAMA pilot measures. Mark every stage we have not
confirmed with FaydaVerse as "to be confirmed".
```

## Prompt 7: Phase 5, demo

```
Start Phase 5 from CLAUDE.md. Write a 2 to 3 minute demo script that walks through all
five parts, then help me deploy the web app to a free host. Check that every page shows
the "independent prototype, not an official FaydaVerse tool" label.
```

## Useful prompts at any time

- When something breaks: `This failed with the error below. Explain why in plain words, then fix it.` (paste the error)
- To review your work: `Review everything changed since the last commit for bugs, security problems and anything that breaks the rules in CLAUDE.md.`
- When the portal changes: `The FaydaPartners portal now says the following. Update the "Verified facts" section of CLAUDE.md and anything that depends on it.` (paste what changed)
- Before showing anyone: `Check the whole repo for secrets, private keys, real Fayda numbers or .env files that could be committed.`
