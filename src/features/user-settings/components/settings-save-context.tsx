'use client'

import { createContext, useContext, useSyncExternalStore } from 'react'

/*
 * A settings group page holds several forms, each saved through its own API
 * call. Instead of one save bar per form, every form registers its state here
 * and the page shows a single bar that saves or discards all changed forms.
 */

export interface SettingsSaveEntry {
  /** Section the form belongs to: its anchor and its title. */
  sectionId: string
  sectionTitle: string
  dirty: boolean
  saving: boolean
  canSubmit: boolean
  submit: () => void
  reset: () => void
}

export interface SettingsSaveStore {
  set: (key: string, entry: SettingsSaveEntry) => void
  remove: (key: string) => void
  subscribe: (listener: () => void) => () => void
  getSnapshot: () => readonly SettingsSaveEntry[]
}

const sameState = (a: SettingsSaveEntry, b: SettingsSaveEntry) =>
  a.sectionId === b.sectionId &&
  a.sectionTitle === b.sectionTitle &&
  a.dirty === b.dirty &&
  a.saving === b.saving &&
  a.canSubmit === b.canSubmit

export function createSettingsSaveStore(): SettingsSaveStore {
  const entries = new Map<string, SettingsSaveEntry>()
  const listeners = new Set<() => void>()
  let snapshot: readonly SettingsSaveEntry[] = []

  const publish = () => {
    snapshot = Array.from(entries.values())
    listeners.forEach((listener) => listener())
  }

  return {
    set(key, entry) {
      const previous = entries.get(key)
      entries.set(key, entry)
      // Callbacks change on every render: only a state change is news.
      if (!previous || !sameState(previous, entry)) publish()
    },
    remove(key) {
      if (entries.delete(key)) publish()
    },
    subscribe(listener) {
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    },
    getSnapshot: () => snapshot,
  }
}

export const SettingsSaveContext = createContext<SettingsSaveStore | null>(null)

export function useSettingsSaveStore() {
  return useContext(SettingsSaveContext)
}

const noEntries: readonly SettingsSaveEntry[] = []
const noSubscription = () => () => {}

export function useSettingsSaveEntries(store: SettingsSaveStore | null) {
  return useSyncExternalStore(
    store?.subscribe ?? noSubscription,
    store?.getSnapshot ?? (() => noEntries),
    store?.getSnapshot ?? (() => noEntries)
  )
}

/** The section a form is rendered in, set by SettingsBlock. */
export interface SettingsBlockInfo {
  id: string
  title: string
}

export const SettingsBlockContext = createContext<SettingsBlockInfo | null>(
  null
)

export function useSettingsBlock() {
  return useContext(SettingsBlockContext)
}
