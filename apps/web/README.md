# apps/web

The readiness checklist (part 1) and certificate pre-check (part 2), rebuilt from `prototype/index.html` in React, Vite and TypeScript. Independent prototype for the KAMA 2026 challenge, not an official FaydaVerse tool.

## Run it

From the repo root:

```
npm install
npm run dev        # http://localhost:5173
npm run e2e        # end-to-end tests at 390px and 1280px (uses your installed Google Chrome locally)
```

`npm run build:web` makes the production site in `apps/web/dist/`. It is a static site: any static host works.

## Privacy

- The certificate check runs in the browser. Nothing is uploaded.
- The production build sets a Content Security Policy with `connect-src 'none'`, so the browser blocks any attempt by the page to send data anywhere. An end-to-end test checks this.
- No third-party requests: the Archivo font and the certificate library are bundled.
- Checklist progress is saved in the browser only (`localStorage` key `fayda-ready-v1`, same as the prototype). It holds the organisation type and item statuses, nothing personal.

## Differences from the prototype

Everything in the prototype works the same way. These changes are deliberate:

| Change | Why |
| --- | --- |
| New "Download as .txt" and "Print checklist" buttons, with print styles | Phase 1 asks for an export and a print-friendly view |
| A box holding a private key next to a certificate is refused ("Private key found") | Hard rule 4. The prototype ignored the key |
| A pasted private key (PEM or JWK) gets a warning as soon as it is pasted | Hard rule 4 |
| Files with a private key, or that are not certificates (such as `.p12`), are refused by "Load file" | Hard rule 4. The prototype re-encoded them as fake certificates |
| Status buttons are 44px tall (were 40px) | 44px minimum tap target |
| Result icons have screen-reader text ("Problem:", "To confirm:", "Pass:") | The prototype's `aria-label` on a plain `span` is not read out reliably |
| The explanation under the "?" comes back after Clear | The prototype dropped it after Clear |
| No "library did not load" message | The library is bundled, so it cannot fail to load separately |
| Font and certificate library are served from the site itself | No third-party requests; needed for the strict security policy |

## Tests

- `src/**/*.test.ts(x)`: Vitest unit and component tests (state, summary, verdict wording, samples, routing, key warning).
- `e2e/app.spec.ts`: Playwright tests of every prototype feature at 390px and 1280px, plus keyboard use, tap target size, no horizontal scroll, dark mode, print view, file loading, and that no request leaves the site. Screenshots for review are saved in `test-results/screens/`.

The sample certificates in `src/certs/samples.ts` are fake and expire on 7 December 2028. A test fails 90 days before that as a reminder to replace them.
