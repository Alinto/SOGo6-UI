'use client'

import { useTranslations } from 'next-intl'
import {
  memo,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ComponentType,
} from 'react'
import type { SettingsGroupId } from '../settings-groups'
import { useNavGroups } from '../sidebar/content'
import { SettingsPageHeader, SettingsPageShell } from './settings-page-layout'
import SettingsSaveBar from './settings-save-bar'
import SettingsSectionNav from './settings-section-nav'
import {
  SettingsBlockContext,
  SettingsSaveContext,
  createSettingsSaveStore,
  type SettingsBlockInfo,
} from './settings-save-context'
import {
  clearActiveSettingsSection,
  getSettingsScrollRoot,
  isScrollSpyLocked,
  scrollSettingsToTop,
  scrollToSettingsSection,
  setActiveSettingsSection,
  unlockScrollSpy,
} from './settings-scroll'

interface SettingsGroupPageProps {
  group: SettingsGroupId
  description?: string
  /** Component of each section, by section id. Each renders a SettingsBlock. */
  sections: Record<string, ComponentType>
}

// A section is "current" once its top passes this line, measured from the
// top of the scrolling area.
const SPY_OFFSET = 96

/** Sections on screen, followed while scrolling (scroll spy). */
function useScrollSpy(
  page: string,
  sectionIds: string[],
  anchor: React.RefObject<HTMLElement | null>
) {
  useEffect(() => {
    if (sectionIds.length === 0) return
    const root = getSettingsScrollRoot(anchor.current)
    const scroller: HTMLElement | Window =
      root === document.documentElement ? window : root
    let frame = 0

    const update = () => {
      frame = 0
      if (isScrollSpyLocked()) return
      const top =
        root === document.documentElement ? 0 : root.getBoundingClientRect().top
      let current = sectionIds[0]
      for (const id of sectionIds) {
        const element = document.getElementById(id)
        if (
          element &&
          element.getBoundingClientRect().top - top <= SPY_OFFSET
        ) {
          current = id
        }
      }
      // At the very bottom, the last sections may never reach the line.
      if (
        root.scrollTop > 0 &&
        root.scrollTop + root.clientHeight >= root.scrollHeight - 2
      ) {
        current = sectionIds[sectionIds.length - 1]
      }
      setActiveSettingsSection(page, current)
    }

    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update)
    }
    // Scrolling by hand ends the lock a sidebar click put on the spy.
    const onUserScroll = () => {
      unlockScrollSpy()
      schedule()
    }

    update()
    scroller.addEventListener('scroll', schedule, { passive: true })
    root.addEventListener('wheel', onUserScroll, { passive: true })
    root.addEventListener('touchmove', onUserScroll, { passive: true })
    return () => {
      if (frame) cancelAnimationFrame(frame)
      scroller.removeEventListener('scroll', schedule)
      root.removeEventListener('wheel', onUserScroll)
      root.removeEventListener('touchmove', onUserScroll)
    }
  }, [page, sectionIds, anchor])

  useEffect(() => () => clearActiveSettingsSection(), [])
}

/*
 * Opening /user_settings/mail#filters: the sections above load their data
 * after the first paint and grow, so the target is kept at the top until the
 * page settles or the user scrolls.
 */
const SETTLE_MS = 1500
const MAX_PIN_MS = 15000

function useInitialAnchor(
  page: string,
  sectionIds: string[],
  content: React.RefObject<HTMLElement | null>
) {
  const handled = useRef(false)

  useEffect(() => {
    if (handled.current || sectionIds.length === 0) return
    const id = decodeURIComponent(window.location.hash.slice(1))
    if (!id) {
      // No section asked: start at the top, not where the previous group
      // page was scrolled to.
      handled.current = true
      scrollSettingsToTop(page, undefined, { smooth: false })
      return
    }
    // The sections the server enables come with the profile: wait for it.
    if (!sectionIds.includes(id)) return
    handled.current = true

    const root = getSettingsScrollRoot(content.current)
    const pin = () => scrollToSettingsSection(page, id, { smooth: false })
    pin()

    // Keep the section pinned while the sections above it load (their height
    // changes): until every section has loaded and the layout has settled,
    // the user scrolls, or MAX_PIN_MS.
    let stopped = false
    let settleTimer = 0
    const settleLater = () => {
      window.clearTimeout(settleTimer)
      settleTimer = window.setTimeout(() => {
        if (content.current?.querySelector('[data-settings-skeleton]')) {
          settleLater()
        } else {
          stop()
        }
      }, SETTLE_MS)
    }
    settleLater()
    const observer = new ResizeObserver(() => {
      if (stopped) return
      pin()
      settleLater()
    })
    if (content.current) observer.observe(content.current)

    const stop = () => {
      if (stopped) return
      stopped = true
      window.clearTimeout(settleTimer)
      observer.disconnect()
      unlockScrollSpy()
      events.forEach((name) => root.removeEventListener(name, stop))
    }
    const events = ['wheel', 'touchstart', 'keydown', 'pointerdown'] as const
    events.forEach((name) =>
      root.addEventListener(name, stop, { passive: true })
    )
    const timer = window.setTimeout(stop, MAX_PIN_MS)
    return () => {
      window.clearTimeout(timer)
      // Unmounted before settling (React strict mode runs effects twice):
      // the next run takes over.
      if (!stopped) handled.current = false
      stop()
    }
  }, [page, sectionIds, content])

  // Back and forward between anchors.
  useEffect(() => {
    const onHashChange = () => {
      const id = decodeURIComponent(window.location.hash.slice(1))
      if (sectionIds.includes(id)) scrollToSettingsSection(page, id)
    }
    window.addEventListener('hashchange', onHashChange)
    return () => window.removeEventListener('hashchange', onHashChange)
  }, [page, sectionIds])
}

/**
 * A settings group page: a second navigation column listing the sections of
 * the group, then the group title, one section per entry of that column, in
 * the same order, and a single save bar for all of them.
 */
function SettingsGroupPage({
  group,
  description,
  sections,
}: SettingsGroupPageProps) {
  const t = useTranslations()
  const navGroup = useNavGroups().find((candidate) => candidate.id === group)
  const [store] = useState(createSettingsSaveStore)
  const contentRef = useRef<HTMLDivElement>(null)

  const page = navGroup?.url ?? ''
  const items = useMemo(
    () => (navGroup?.items ?? []).filter((item) => item.id in sections),
    [navGroup, sections]
  )
  const sectionIds = useMemo(() => items.map((item) => item.id), [items])
  const blocks = useMemo(
    () =>
      items.map((item) => ({
        info: { id: item.id, title: t(item.title) } as SettingsBlockInfo,
        Component: sections[item.id],
      })),
    [items, sections, t]
  )

  useScrollSpy(page, sectionIds, contentRef)
  useInitialAnchor(page, sectionIds, contentRef)

  const showSection = useCallback(
    (id: string) => {
      scrollToSettingsSection(page, id)
    },
    [page]
  )

  if (!navGroup) return null
  const title = t(navGroup.title)

  return (
    <SettingsSaveContext.Provider value={store}>
      <div className="flex min-h-full flex-col lg:flex-row">
        <SettingsSectionNav page={page} label={title} items={items} />
        <div className="min-w-0 flex-1">
          <SettingsPageShell>
            <SettingsPageHeader title={title} description={description} />
            <div ref={contentRef} className="flex flex-col gap-14">
              {blocks.map(({ info, Component }) => (
                <SettingsBlockContext.Provider key={info.id} value={info}>
                  <Component />
                </SettingsBlockContext.Provider>
              ))}
            </div>
            <SettingsSaveBar onShowSection={showSection} />
          </SettingsPageShell>
        </div>
      </div>
    </SettingsSaveContext.Provider>
  )
}

export default memo(SettingsGroupPage)
