'use client'

import { pwaEnabledSetting } from '@/features/offline/flags'
import { disableInstalledPwa } from '@/features/offline/pwa-kill-switch'
import { useEnvVars } from '@/lib/env-service'
import dynamic from 'next/dynamic'
import { useEffect, type ReactNode } from 'react'

const SerwistProvider = dynamic(
  () => import('@serwist/turbopack/react').then((m) => m.SerwistProvider),
  { ssr: false }
)

interface SerwistProviderGateProps {
  children: ReactNode
}

/**
 * Registers the service worker once GET /env says the PWA is on, and removes
 * an installed one once it says off. While /env loads, fails, or predates the
 * PWA fields, it does neither.
 */
export default function SerwistProviderGate({
  children,
}: SerwistProviderGateProps) {
  const { envVars } = useEnvVars()
  const pwaEnabled = pwaEnabledSetting(envVars)

  useEffect(() => {
    // Turned off in the container: remove the worker installed earlier.
    if (pwaEnabled === false) void disableInstalledPwa()
  }, [pwaEnabled])

  // The provider only registers the worker (nothing reads its context), so it
  // sits beside the app: mounting it after /env does not remount the tree.
  // reloadOnOnline: a full reload on every `online` event would interrupt the
  // outbox flush and drop in-memory state. cacheOnNavigation: posts
  // CACHE_URLS on every pushState, i.e. an extra server render per route
  // change whose result no runtime route keeps.
  return (
    <>
      {children}
      {pwaEnabled === true ? (
        <SerwistProvider
          swUrl="/serwist/sw.js"
          disable={false}
          reloadOnOnline={false}
          cacheOnNavigation={false}
        >
          {null}
        </SerwistProvider>
      ) : null}
    </>
  )
}
