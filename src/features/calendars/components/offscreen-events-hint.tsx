'use client'

import { Button } from '@/components/ui/button'
import { getLastInput } from '@/lib/a11y/last-input'
import { cn } from '@/lib/utils'
import { ArrowDown, ArrowUp } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { memo, useCallback, useEffect, useState, type RefObject } from 'react'

interface OffscreenEventsHintProps {
  /** Element holding the time grid. */
  gridRef: RefObject<HTMLElement | null>
  /** Anything that changes the blocks drawn: events, view and date. */
  contentKey: string
}

interface HiddenEvents {
  above: number
  below: number
}

const NONE: HiddenEvents = { above: 0, below: 0 }
/** Room left over the event scrolled to. */
const SCROLL_MARGIN = 24

/** Time-grid scroll area and its blocks out of the visible hours. */
function measure(grid: HTMLElement | null) {
  const area = grid?.querySelector<HTMLElement>('.rbc-time-content')
  if (!area) return null
  const view = area.getBoundingClientRect()
  const blocks = Array.from(
    area.querySelectorAll<HTMLElement>('.rbc-day-slot .rbc-event')
  ).map((block) => {
    const { top, bottom } = block.getBoundingClientRect()
    return { block, top, bottom }
  })
  return {
    area,
    view,
    above: blocks.filter((item) => item.bottom <= view.top + 4),
    below: blocks.filter((item) => item.top >= view.bottom - 4),
  }
}

/**
 * Tells that events exist before or after the hours on screen, and scrolls
 * to the closest one.
 */
function OffscreenEventsHint({
  gridRef,
  contentKey,
}: OffscreenEventsHintProps) {
  const t = useTranslations('CALENDARS.grid')
  const [hidden, setHidden] = useState<HiddenEvents>(NONE)

  const update = useCallback(() => {
    const result = measure(gridRef.current)
    const next = result
      ? { above: result.above.length, below: result.below.length }
      : NONE
    setHidden((current) =>
      current.above === next.above && current.below === next.below
        ? current
        : next
    )
  }, [gridRef])

  useEffect(() => {
    // After the library has placed the blocks and set the first scroll.
    const timer = window.setTimeout(update, 50)
    const area = gridRef.current?.querySelector('.rbc-time-content')
    area?.addEventListener('scroll', update, { passive: true })
    window.addEventListener('resize', update)
    return () => {
      window.clearTimeout(timer)
      area?.removeEventListener('scroll', update)
      window.removeEventListener('resize', update)
    }
  }, [contentKey, gridRef, update])

  const scrollTo = (side: 'above' | 'below') => {
    const result = measure(gridRef.current)
    if (!result || result[side].length === 0) return
    const target =
      side === 'above'
        ? Math.max(...result.above.map((item) => item.top))
        : Math.min(...result.below.map((item) => item.top))
    // The button goes away with its events: on to the first one reached.
    if (getLastInput() === 'other') {
      const next = result[side].find((item) => item.top === target)
      next?.block.focus({ preventScroll: true })
    }
    const smooth = !window.matchMedia('(prefers-reduced-motion: reduce)')
      .matches
    result.area.scrollBy({
      top: target - result.view.top - SCROLL_MARGIN,
      behavior: smooth ? 'smooth' : 'auto',
    })
  }

  const pill = (side: 'above' | 'below', className: string) => {
    const count = hidden[side]
    if (count === 0) return null
    const Icon = side === 'above' ? ArrowUp : ArrowDown
    return (
      <Button
        type="button"
        variant="secondary"
        size="sm"
        className={cn(
          'absolute left-1/2 z-20 h-7 -translate-x-1/2 gap-1 rounded-full border px-3 text-xs shadow-md',
          className
        )}
        onClick={() => scrollTo(side)}
      >
        <Icon aria-hidden="true" className="size-3" />
        {side === 'above'
          ? t('eventsBefore.string', { count })
          : t('eventsAfter.string', { count })}
      </Button>
    )
  }

  return (
    <>
      {pill('above', 'top-32')}
      {pill('below', 'bottom-3')}
    </>
  )
}

export default memo(OffscreenEventsHint)
