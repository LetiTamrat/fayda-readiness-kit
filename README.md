# Fayda Partner Readiness Kit

Independent prototype for the KAMA 2026 challenge **FaydaVerse 02: Institutions connected in days**. Not an official FaydaVerse tool.

It helps institutions get ready to connect to Fayda before they register on the FaydaPartners portal, so their request is complete the first time.

## What works today

- **Readiness checklist:** every document, contact and setting the registration form asks for, for government and non-government organisations.
- **Certificate pre-check:** checks an SSL certificate chain in the browser for OV type, exact organisation name, X.509 version 3, expiry, key strength and signatures. Nothing is uploaded.

Run `npm install` then `npm run dev` and open http://localhost:5173 to try both. The original single-file prototype is still in `prototype/index.html`.

## Run the tests

```
npm install
npm run certs
npm test
```

## Building the rest

See `CLAUDE.md` for the full brief and build plan, and `docs/PROMPTS.md` for the prompts to use with Claude Code.
# fayda-readiness-kit
