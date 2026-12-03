import { pwaStartUrl } from '@/features/offline/pwa-start-url'
import { SHARE_TARGET_ACCEPT } from '@/features/offline/share/share-target-policy'
import { resolvePwaFlags } from '@/lib/env-route-payload'
import { getDefaultLocale } from '@/lib/i18n/config'
import type { MetadataRoute } from 'next'

// share_target / mailto: follow the container's PWA_ENABLED at request time.
export const dynamic = 'force-dynamic'

const PWA_THEME_COLOR = '#3b6868'
const PWA_BACKGROUND_COLOR = '#1a1d23'

export default function manifest(): MetadataRoute.Manifest {
  const startUrl = pwaStartUrl()
  const locale = getDefaultLocale()

  return {
    name: 'SOGo',
    short_name: 'SOGo',
    description: 'SOGo Webmail',
    // Already-installed PWAs keep their original start_url until reinstall.
    // Locale prefix avoids the `/` → `/en` redirect, which fails offline.
    start_url: startUrl,
    scope: '/',
    display: 'standalone',
    background_color: PWA_BACKGROUND_COLOR,
    theme_color: PWA_THEME_COLOR,
    lang: locale,
    icons: [
      {
        src: '/icons/icon-192.png',
        sizes: '192x192',
        type: 'image/png',
      },
      {
        src: '/icons/icon-512.png',
        sizes: '512x512',
        type: 'image/png',
      },
      {
        src: '/icons/icon-maskable-512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      },
    ],
    shortcuts: [
      {
        name: 'Inbox',
        short_name: 'Inbox',
        url: startUrl,
        icons: [{ src: '/icons/icon-192.png', sizes: '192x192' }],
      },
      {
        name: 'New mail',
        short_name: 'Compose',
        url: `${startUrl}?compose=1`,
        icons: [{ src: '/icons/icon-192.png', sizes: '192x192' }],
      },
    ],
    // OS share sheet / mailto: handler only while the PWA is enabled.
    ...(resolvePwaFlags().PWA_ENABLED
      ? {
          share_target: {
            action: `/${locale}/share`,
            method: 'POST',
            enctype: 'multipart/form-data',
            params: {
              title: 'title',
              text: 'text',
              url: 'url',
              files: [{ name: 'files', accept: SHARE_TARGET_ACCEPT }],
            },
          },
          protocol_handlers: [
            {
              protocol: 'mailto',
              url: `${startUrl}?compose=1&mailto=%s`,
            },
          ],
        }
      : {}),
  } as MetadataRoute.Manifest
}
