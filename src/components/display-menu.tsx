'use client'

import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { cn } from '@/lib/utils'
import { Contrast, Monitor, Moon, Sun } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { useTheme } from 'next-themes'
import { memo } from 'react'

/**
 * Icon button opening the theme choice (light, dark, system) and the
 * accessibility themes (dyslexia, colour blindness) in one menu.
 * The themes are exclusive (one next-themes value), hence one radio group.
 */
function DisplayMenu({ className }: { className?: string }) {
  const { theme, setTheme } = useTheme()
  const t = useTranslations('HEADER')

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          type="button"
          variant="outline"
          size="icon"
          aria-label={t('theme.display.string')}
          title={t('theme.display.string')}
          className={cn('bg-card size-11 sm:size-10', className)}
        >
          <Contrast className="size-4" aria-hidden />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-60">
        <DropdownMenuRadioGroup value={theme} onValueChange={setTheme}>
          <DropdownMenuLabel className="text-muted-foreground text-xs">
            {t('theme.title.string')}
          </DropdownMenuLabel>
          <DropdownMenuRadioItem value="light" className="gap-2">
            <Sun className="size-4" aria-hidden />
            {t('theme.light.string')}
          </DropdownMenuRadioItem>
          <DropdownMenuRadioItem value="dark" className="gap-2">
            <Moon className="size-4" aria-hidden />
            {t('theme.dark.string')}
          </DropdownMenuRadioItem>
          <DropdownMenuRadioItem value="system" className="gap-2">
            <Monitor className="size-4" aria-hidden />
            {t('theme.system.string')}
          </DropdownMenuRadioItem>
          <DropdownMenuSeparator />
          <DropdownMenuLabel className="text-muted-foreground text-xs">
            {t('theme.accessibility.string')}
          </DropdownMenuLabel>
          <DropdownMenuRadioItem value="dyslexia">
            {t('theme.dyslexia.string')}
          </DropdownMenuRadioItem>
          <DropdownMenuRadioItem value="protanopia">
            {t('theme.protanopia.string')}
          </DropdownMenuRadioItem>
          <DropdownMenuRadioItem value="deuteranopia">
            {t('theme.deuteranopia.string')}
          </DropdownMenuRadioItem>
          <DropdownMenuRadioItem value="tritanopia">
            {t('theme.tritanopia.string')}
          </DropdownMenuRadioItem>
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

export default memo(DisplayMenu)
