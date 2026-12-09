# apps/web

The readiness checklist (part 1) and certificate pre-check (part 2), rebuilt from `prototype/index.html` in React, Vite and TypeScript, with a calmer design than the prototype. Independent prototype for the KAMA 2026 challenge, not an official FaydaVerse tool.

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

Everything in the prototype still works. These changes are deliberate:

| Change | Why |
| --- | --- |
| New calm design: off-white cards, coffee-brown actions, soft status colours, normal-width type | The owner found the prototype's black-and-red "brutalist" look hard on the eyes and confusing |
| Tabs are now "1 Get ready" and "2 Check certificates"; the checklist says "Use step 2" | Makes the order obvious |
| Checklist status control: ○ Not started, ◐ In progress, ✓ Ready, with only the chosen one tinted | Every row used to show a solid black "Not started" button, which read as an alarm |
| Progress shows "1 of 18 ready"; the rest of the to-do list folds away | The long dot-separated list was hard to read |
| Pre-check results: problems first with their fixes, then things to confirm, then passed checks folded away | The answer you need comes first |
| New "Download as .txt" and "Print checklist" buttons, with print styles | Phase 1 asks for an export and a print-friendly view |
| A box holding a private key next to a certificate is refused ("Private key found") | Hard rule 4. The prototype ignored the key |
| A pasted private key (PEM or JWK) gets a warning as soon as it is pasted | Hard rule 4 |
| Files with a private key, or that are not certificates (such as `.p12`), are refused by "Load file" | Hard rule 4. The prototype re-encoded them as fake certificates |
| Status buttons are 44px tall (were 40px) | 44px minimum tap target |
| Result icons have screen-reader text ("Problem:", "To confirm:", "Pass:") | The prototype's `aria-label` on a plain `span` is not read out reliably |
| The explanation under the "?" comes back after Clear | The prototype dropped it after Clear |
| Colours are our own, not Fayda's | Hard rule 1: the page must not look like the real portal |
| No "library did not load" message | The library is bundled, so it cannot fail to load separately |
| Font and certificate library are served from the site itself | No third-party requests; needed for the strict security policy |

## Tests

- `src/**/*.test.ts(x)`: Vitest unit and component tests (state, summary, verdict wording, samples, routing, key warning).
- `e2e/app.spec.ts`: Playwright tests of every prototype feature at 390px and 1280px, plus keyboard use, tap target size, no horizontal scroll, dark mode, print view, file loading, and that no request leaves the site. Screenshots for review are saved in `test-results/screens/`.

The sample certificates in `src/certs/samples.ts` are fake and expire on 7 December 2028. A test fails 90 days before that as a reminder to replace them.
