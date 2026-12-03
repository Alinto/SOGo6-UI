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
- Survives app close; wiped on logout (`wipeOfflineUserData` in `src/features/offline/db/wipe.ts`): the user's Dexie database `sogo-offline-<userId>`, the `sogo-share-pending` IndexedDB and `sogo_pending_share` sessionStorage key, the `sogo.reminder.notified` sessionStorage key, and the runtime Cache Storage caches `pages` (legacy), `env` and `manifest`. Static asset caches (`ckeditor-assets`, `next-static`, `static-images`) and the precache are kept
- Not a full mailbox mirror
- Folder headers are written from the unfiltered first page only and merged (deleted server mail within that page's date range disappears from the cache)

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
