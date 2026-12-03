# PWA capabilities & limits

## Platforms

| Capability | Android Chrome | iOS Safari |
|---|---|---|
| Install to home screen | Yes (prompt) | Yes (manual Add to Home Screen) |
| Offline shell | Yes | Yes |
| Compose + Outbox | Yes | Yes |
| Auto-send when app open + online | Yes | Yes |
| Auto-send on app reopen | Yes | Yes |
| Background send while app closed | Best effort (one-shot Background Sync) | No |
| Share target / `mailto:` | Chromium | No |
| App badge (unread) | Chromium | Partial |

Periodic Background Sync is **not** implemented: the service worker must not hold a JWT (see [ADR-auth-flush.md](./ADR-auth-flush.md)). Flush still requires an open client (or app reopen).

## Offline reading cache

- Headers: ~75 last messages per folder (Inbox + Sent prefetched at login)
- Bodies: ~100 last opened messages (top 10 Inbox bodies prefetched at login)
- TTL: ~10 days; eviction by mail date (headers) / last access (bodies)
- Persistent storage requested after login (`navigator.storage.persist()`)
- Quota checked before outbox enqueue; usage shown on the cached-mail indicator
- Survives app close; wiped on logout (`wipeOfflineUserData` in `src/features/offline/db/wipe.ts`): the user's Dexie database `sogo-offline-<userId>`, the `sogo-share-pending` IndexedDB and `sogo_pending_share` sessionStorage key, the `sogo.reminder.notified` sessionStorage key, and the runtime Cache Storage caches `pages` (legacy), `env`, `manifest` and `app-shell-*`. Static asset caches (`ckeditor-assets`, `next-static`, `static-images`) and the precache are kept
- Not a full mailbox mirror
- Folder headers are written from the unfiltered first page only and merged (deleted server mail within that page's date range disappears from the cache)

## Offline start (app shell)

Implemented in `src/app/sw-app-shell.ts` (wired in `src/app/sw.ts`).

- After one online visit, a cold start or reload with no network opens the cached inbox instead of `/~offline`
- Cached: the HTML of logged-in pages (`/{locale}/u/…`, `calendars`, `address_books`, `notes`, `tasks`, `user_settings`), network first with a 3 s timeout, keyed without query string. The HTML holds no user data (auth and data go through the API on the client)
- The inbox of the page's locale (`/{locale}/u/0/INBOX`) is the offline entry point: the client asks the worker to cache it once signed in and when the language changes (`WARM_APP_SHELL` message, login lands there with `router.push`), and it is also fetched after any other cached page
- Offline, a page that is not in the cache, `/` and `/{locale}` redirect to the cached inbox (the desktop client opens `/`); without a cached inbox they show `/~offline` as before
- One cache per build, `app-shell-<revision>` (revision of the precached `/~offline`, i.e. `SOURCE_VERSION` / git SHA). A document is stored only if every script and stylesheet it loads is in this worker's precache: HTML from another deploy, redirects and error pages are never stored
- At most 32 documents per build (oldest evicted first, no age limit); an evicted inbox is fetched again the next time the app opens online
- When a new worker activates, older `app-shell-*` caches are deleted and their inboxes are refetched from the network (5 s timeout, since activation holds the page's requests); if activation happens offline, the offline start is lost until the next online visit
- Offline, moving between folders and opening a mail stay client-side (read from IndexedDB); the URL stays on the page that was loaded. Next.js `<Link>` RSC prefetches (`?_rsc=`) fail and show up as console errors, with no visible effect
- Not cached: `/{locale}/auth/*`, `admin_panel`, RSC payloads (`?_rsc=`)

## Outbox

- Auto-flush skips items left `interrupted` after a crash, and skips `failed` after 5 retries
- Outbox “Send all” force-retries those items (no server idempotency key)

## Share target

- Files capped to compose attachment limits; `accept` is not `*/*`
- OS share without a controlling SW stores text in `sessionStorage` (no PII in the query string)

## Calendar (opt-in)

- `PWA_CALENDAR_CACHE=true`: read-only events for today through +7 days
- Offline calendar shows a simple agenda list when the week snapshot exists
- Contacts and tasks stay on the honest reconnect overlay

## Feature flags

Container variables of the `ui` service, read at runtime and served by `GET /env` (no rebuild; restart the container to apply). Legacy `NEXT_PUBLIC_PWA_*` names are read as a fallback.

- `PWA_ENABLED` (master, default off; turning it off makes installed workers unregister)
- `PWA_OUTBOX` (default true when master on)
- `PWA_MAIL_CACHE` (default true when master on)
- `PWA_BG_SYNC` (default true when master on)
- `PWA_CALENDAR_CACHE` (opt-in, default off even when master on)
