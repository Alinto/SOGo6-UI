import OfflineModuleGate from '@/features/offline/components/offline-module-gate'
import { SETTINGS_SCROLL_ROOT_ATTRIBUTE } from '@/features/user-settings/settings-groups'
import React from 'react'

export async function generateMetadata() {
  const { zoneMetadata } = await import('@/lib/i18n/zone-metadata')
  return zoneMetadata('settings.string')
}

export default function Layout({ children }: { children: React.ReactNode }) {
  const scrollRoot = { [SETTINGS_SCROLL_ROOT_ATTRIBUTE]: '' }
  return (
    <OfflineModuleGate target="settings">
      {/* The settings pages scroll here; their sections are anchors in it. */}
      <div
        {...scrollRoot}
        className="relative h-[calc(100vh-var(--header-height))] overflow-y-auto"
      >
        {children}
      </div>
    </OfflineModuleGate>
  )
}
