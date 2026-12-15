'use client'

import DisplayMenu from '@/components/display-menu'
import { SkipLink } from '@/components/skip-link'
import { SogoWordmark } from '@/components/sogo-wordmark'
import { memo, type ReactNode } from 'react'
import LoginLanguageSelect from './login-language-select'

/**
 * Login page frame: language and display menus in the header, the current
 * step in a centered card (full width without card on small screens).
 */
function LoginShell({ children }: { children: ReactNode }) {
  return (
    <>
      <SkipLink />
      <div className="bg-card sm:bg-page-sunken flex min-h-svh flex-col">
        <header className="flex items-center justify-end gap-2 px-4 py-3 sm:px-8 sm:py-5">
          <LoginLanguageSelect />
          <DisplayMenu />
        </header>
        <main
          id="main-content"
          className="flex flex-1 justify-center px-6 pt-6 pb-12 sm:items-center sm:pt-0"
        >
          <div
            data-testid="login-card"
            className="bg-card text-card-foreground w-full max-w-[400px] sm:rounded-2xl sm:border sm:p-10 sm:shadow-[0_1px_2px_rgb(16_24_40/0.04),0_12px_32px_rgb(16_24_40/0.06)]"
          >
            <SogoWordmark className="text-ring mb-7 h-[61px] w-28" />
            {children}
          </div>
        </main>
      </div>
    </>
  )
}

export default memo(LoginShell)
