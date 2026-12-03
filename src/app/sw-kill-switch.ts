import { NextResponse } from 'next/server'

/**
 * Worker served at `/serwist/sw.js` (by `src/proxy.ts`) while the container
 * has the PWA off: browsers that installed the real worker update to this
 * one, which wipes Cache Storage and unregisters itself (no fetch handler, so
 * requests go to the network).
 */
export const KILL_SWITCH_SW_SOURCE = `self.addEventListener('install', () => {
  self.skipWaiting()
})
self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      try {
        const keys = await caches.keys()
        await Promise.all(keys.map((key) => caches.delete(key)))
      } catch (e) {}
      await self.registration.unregister()
    })()
  )
})
`

export const SW_SCRIPT_PATH = '/serwist/sw.js'

export function killSwitchWorkerResponse(): NextResponse {
  return new NextResponse(KILL_SWITCH_SW_SOURCE, {
    headers: {
      'Content-Type': 'application/javascript; charset=utf-8',
      'Cache-Control': 'no-store',
      'Service-Worker-Allowed': '/',
    },
  })
}
