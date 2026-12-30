'use client'

import { cn } from '@/lib/utils'
import * as DropdownMenuPrimitive from '@radix-ui/react-dropdown-menu'
import { Monitor, Moon, Sun } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { useTheme } from 'next-themes'
import { memo } from 'react'
import { toggleVariants } from './ui/toggle'

/**
 * Light / dark / auto choice inside a dropdown menu. Menu entries, not plain
 * buttons: a menu only lets the keyboard reach its own entries.
 */
function ThemeMenuItems() {
  const { setTheme, theme } = useTheme()
  const t = useTranslations('HEADER')

  const modes = [
    { value: 'light', label: t('theme.light.string'), Icon: Sun },
    { value: 'dark', label: t('theme.dark.string'), Icon: Moon },
    { value: 'system', label: t('theme.system.string'), Icon: Monitor },
  ]

  return (
    <DropdownMenuPrimitive.RadioGroup
      value={theme}
      onValueChange={setTheme}
      aria-label={t('theme.title.string')}
      className="flex items-center gap-1"
    >
      {modes.map(({ value, label, Icon }) => (
        <DropdownMenuPrimitive.RadioItem
          key={value}
          value={value}
          aria-label={label}
          title={label}
          // The menu stays open, to see the result and change again.
          onSelect={(event) => event.preventDefault()}
          className={cn(
            toggleVariants({ size: 'sm' }),
            'data-[state=checked]:bg-accent data-[state=checked]:text-accent-foreground outline-hidden'
          )}
        >
          <Icon className="h-4 w-4" aria-hidden />
        </DropdownMenuPrimitive.RadioItem>
      ))}
    </DropdownMenuPrimitive.RadioGroup>
  )
}

export default memo(ThemeMenuItems)
