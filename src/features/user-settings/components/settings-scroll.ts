'use client'

import { useSyncExternalStore } from 'react'
import { SETTINGS_SCROLL_ROOT_ATTRIBUTE } from '../settings-groups'

/*
 * Which section of a settings group page is on screen. The page writes it
 * while scrolling, the sidebar reads it to highlight the matching link.
 */

export interface ActiveSettingsSection {
  /** Group page path, without locale: /user_settings/mail */
  page: string
  section: string
}

let active: ActiveSettingsSection | null = null
const listeners = new Set<() => void>()

export function setActiveSettingsSection(page: string, section: string) {
  if (active?.page === page && active.section === section) return
  active = { page, section }
  listeners.forEach((listener) => listener())
}

export function clearActiveSettingsSection() {
  if (!active) return
  active = null
  listeners.forEach((listener) => listener())
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

const getSnapshot = () => active
const getServerSnapshot = () => null

export function useActiveSettingsSection() {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot)
}

export function getSettingsScrollRoot(from?: Element | null): HTMLElement {
  const root =
    from?.closest<HTMLElement>(`[${SETTINGS_SCROLL_ROOT_ATTRIBUTE}]`) ??
    document.querySelector<HTMLElement>(`[${SETTINGS_SCROLL_ROOT_ATTRIBUTE}]`)
  return root ?? document.documentElement
}

export function prefersReducedMotion() {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )
}

/*
 * A click on a sidebar link scrolls smoothly to the section. While that
 * scroll runs, the scroll spy must not move the highlight through every
 * section on the way, nor away from a short last section the page cannot
 * bring to the top.
 */
let lockedUntil = 0

export function isScrollSpyLocked() {
  return Date.now() < lockedUntil
}

export function unlockScrollSpy() {
  lockedUntil = 0
}

/**
 * Scrolls to a section of the current group page, moves the keyboard focus
 * to it and puts its anchor in the URL. Returns false if it is not on the page.
 */
export function scrollToSettingsSection(
  page: string,
  section: string,
  { smooth = true }: { smooth?: boolean } = {}
) {
  const target = document.getElementById(section)
  if (!target) return false

  lockedUntil = Date.now() + 1500
  setActiveSettingsSection(page, section)
  // Scroll the settings area only: scrollIntoView would also scroll the page
  // (hiding the app header) when the section cannot reach the top, e.g. the
  // last one.
  const root = getSettingsScrollRoot(target)
  const margin = parseFloat(getComputedStyle(target).scrollMarginTop) || 0
  root.scrollTo({
    top:
      target.getBoundingClientRect().top -
      (root === document.documentElement
        ? 0
        : root.getBoundingClientRect().top) +
      root.scrollTop -
      margin,
    behavior: smooth && !prefersReducedMotion() ? 'smooth' : 'auto',
  })
  target.focus({ preventScroll: true })

  const url = `${window.location.pathname}${window.location.search}#${section}`
  window.history.replaceState(window.history.state, '', url)
  return true
}

/**
 * Back to the top of the current group page, first section active, anchor
 * removed from the URL. The settings area is shared by every group page
 * (layout), so it keeps its scroll position when the page changes.
 */
export function scrollSettingsToTop(
  page: string,
  firstSection: string | undefined,
  { smooth = true }: { smooth?: boolean } = {}
) {
  const root = getSettingsScrollRoot()
  if (firstSection) {
    lockedUntil = Date.now() + 1500
    setActiveSettingsSection(page, firstSection)
  }
  root.scrollTo({
    top: 0,
    behavior: smooth && !prefersReducedMotion() ? 'smooth' : 'auto',
  })
  if (window.location.hash) {
    const url = `${window.location.pathname}${window.location.search}`
    window.history.replaceState(window.history.state, '', url)
  }
}
