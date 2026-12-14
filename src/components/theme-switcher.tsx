'use client'

import { ChevronDown, Monitor, Moon, Sun } from 'lucide-react'
import { useTheme } from 'next-themes'

import { cn } from '@/lib/utils'
import { useTranslations } from 'next-intl'
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from './ui/collapsible'
import { Toggle } from './ui/toggle'

interface ThemeSwitcherProps {
  /** Show the accessibility themes (dyslexia, colour blindness) under a toggle. */
  accessibilityThemes?: boolean
  className?: string
}

export function ThemeSwitcher({
  accessibilityThemes = true,
  className,
}: ThemeSwitcherProps) {
  const { setTheme, theme } = useTheme()
  const t = useTranslations('HEADER')

  const modes = (
    <div
      role="group"
      aria-label={t('theme.title.string')}
      className="flex items-center gap-1"
    >
      <Toggle
        aria-label={t('theme.light.string')}
        size={'sm'}
        pressed={theme === 'light'}
        onClick={() => setTheme('light')}
        title={t('theme.light.string')}
      >
        <Sun className="h-4 w-4" />
      </Toggle>
      <Toggle
        aria-label={t('theme.dark.string')}
        size={'sm'}
        pressed={theme === 'dark'}
        onClick={() => setTheme('dark')}
        title={t('theme.dark.string')}
      >
        <Moon className="h-4 w-4" />
      </Toggle>
      <Toggle
        aria-label={t('theme.system.string')}
        size={'sm'}
        pressed={theme === 'system'}
        onClick={() => setTheme('system')}
        title={t('theme.system.string')}
      >
        <Monitor className="h-4 w-4" />
      </Toggle>
    </div>
  )

  if (!accessibilityThemes) {
    return <div className={cn('flex items-center', className)}>{modes}</div>
  }

  return (
    <div className={cn('flex items-center justify-center gap-2', className)}>
      <Collapsible className="flex flex-col items-center gap-2">
        <div className="flex items-center gap-1">
          {modes}
          <CollapsibleTrigger
            className="text-muted-foreground hover:text-foreground focus-visible:ring-ring group cursor-pointer rounded-sm p-1 outline-none focus-visible:ring-2"
            aria-label={t('theme.accessibility.string')}
            title={t('theme.accessibility.string')}
          >
            <ChevronDown className="h-4 w-4 transition-transform group-data-[state=open]:rotate-180" />
          </CollapsibleTrigger>
        </div>
        <CollapsibleContent className="flex flex-col gap-2">
          <Toggle
            aria-label={t('theme.dyslexia.string')}
            size={'sm'}
            pressed={theme === 'dyslexia'}
            onClick={() => setTheme('dyslexia')}
            title={t('theme.dyslexia.string')}
          >
            {t('theme.dyslexia.string')}
          </Toggle>
          <Toggle
            aria-label={t('theme.tritanopia.string')}
            size={'sm'}
            pressed={theme === 'tritanopia'}
            onClick={() => setTheme('tritanopia')}
            title={t('theme.tritanopia.string')}
          >
            {t('theme.tritanopia.string')}
          </Toggle>
          <Toggle
            aria-label={t('theme.deuteranopia.string')}
            size={'sm'}
            pressed={theme === 'deuteranopia'}
            onClick={() => setTheme('deuteranopia')}
            title={t('theme.deuteranopia.string')}
          >
            {t('theme.deuteranopia.string')}
          </Toggle>
          <Toggle
            aria-label={t('theme.protanopia.string')}
            size={'sm'}
            pressed={theme === 'protanopia'}
            onClick={() => setTheme('protanopia')}
            title={t('theme.protanopia.string')}
          >
            {t('theme.protanopia.string')}
          </Toggle>
        </CollapsibleContent>
      </Collapsible>
    </div>
  )
}
