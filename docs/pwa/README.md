# PWA rollout notes

## Enable

Set these on the frontend container (`ui` service on Rancher), then restart it:

```bash
PWA_ENABLED=true
PWA_OUTBOX=true
PWA_MAIL_CACHE=true
PWA_BG_SYNC=true
# Opt-in calendar J/J+7 read-only cache (off by default)
# PWA_CALENDAR_CACHE=true
```

Master flag defaults to **off**. Enable on staging first, then production.

### Runtime flags (Docker)

The flags are **container variables, not build options**: one image serves both modes. `GET /env` (`src/lib/env-route-payload.ts`, `resolvePwaFlags`) reads them from `process.env` on every request and returns them as booleans (`PWA_ENABLED`, `PWA_OUTBOX`, …), with the default rules applied (sub-options follow the master flag, calendar cache opt-in). The browser reads them through `src/features/offline/flags.ts` once `/env` is loaded.

- **Turning on** (`PWA_ENABLED=true` + restart): `SerwistProviderGate` registers `/serwist/sw.js` once `/env` says on. The worker itself is always built.
- **Turning off** (`PWA_ENABLED=false` or unset + restart): `src/proxy.ts` answers `/serwist/sw.js` with a kill-switch worker that wipes Cache Storage and unregisters itself, and the page unregisters the worker as soon as `/env` says off. The manifest stops advertising the share target and `mailto:` handler.
- **While `/env` is loading or failing**, nothing is registered or unregistered. A `/env` payload without the PWA fields (cached by an older worker) also counts as unknown, not off.

`/env` is public: these flags are not secrets, but never add one next to them.

The legacy `NEXT_PUBLIC_PWA_*` names are still read **on the server** as a fallback when the matching `PWA_*` is unset, so existing `.env.local` files keep working with `npm run dev`. They are no longer inlined into the client bundle.

Recommended production combo: master + outbox + mail cache + bg sync `true`. Leave `PWA_BG_SYNC=false` on iOS-only deployments. Leave calendar cache off until Playwright offline is green.

## Playwright

```bash
npx playwright install chromium
npm run test:e2e:pwa
```

Starts a dedicated Next dev server on port 3100 with PWA flags and `/fakeApi`.

## Docs

- [CAPABILITIES.md](./CAPABILITIES.md): current capabilities, limits and flags (reference)
- [ADR-auth-flush.md](./ADR-auth-flush.md): auth decision for outbox flush
- [QA-CHECKLIST.md](./QA-CHECKLIST.md): manual + Playwright QA checklist
- [SPIKE-notes.md](./SPIKE-notes.md): historical Epic 0 working notes (not normative)
- [AO-ANNEX.md](./AO-ANNEX.md): tender-response copy, kept for reference (not technical documentation)
