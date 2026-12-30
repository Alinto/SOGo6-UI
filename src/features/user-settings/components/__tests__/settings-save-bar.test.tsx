import { subscribeToAnnouncements } from '@/lib/a11y/announcer'
import '@testing-library/jest-dom'
import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import SettingsSaveBar from '../settings-save-bar'
import {
  SettingsSaveContext,
  createSettingsSaveStore,
  type SettingsSaveEntry,
} from '../settings-save-context'

const entry = (
  overrides: Partial<SettingsSaveEntry> = {}
): SettingsSaveEntry => ({
  sectionId: 'general',
  sectionTitle: 'General',
  dirty: false,
  saving: false,
  canSubmit: true,
  submit: jest.fn(),
  reset: jest.fn(),
  ...overrides,
})

function setup(entries: Record<string, SettingsSaveEntry>) {
  const store = createSettingsSaveStore()
  Object.entries(entries).forEach(([key, value]) => store.set(key, value))
  const onShowSection = jest.fn()
  render(
    <SettingsSaveContext.Provider value={store}>
      <SettingsSaveBar onShowSection={onShowSection} />
    </SettingsSaveContext.Provider>
  )
  return { store, onShowSection }
}

describe('SettingsSaveBar', () => {
  it('stays hidden while no form has changes', () => {
    setup({ a: entry() })
    expect(screen.queryByText('unsaved_changes.string')).toBeNull()
  })

  it('appears when a form changes and names its section', () => {
    const announced = jest.fn()
    const unsubscribe = subscribeToAnnouncements(announced)
    const { store } = setup({ a: entry() })
    act(() => store.set('a', entry({ dirty: true })))
    expect(screen.getByText('unsaved_changes.string')).toBeInTheDocument()
    expect(announced).toHaveBeenCalledWith('unsaved_changes.string', 'polite')
    unsubscribe()
    expect(
      screen.getByRole('button', { name: 'go_to_section.string' })
    ).toHaveTextContent('General')
  })

  it('saves every changed form that can be submitted', async () => {
    const changed = entry({ dirty: true })
    const invalid = entry({
      sectionId: 'filters',
      sectionTitle: 'Filters',
      dirty: true,
      canSubmit: false,
    })
    const untouched = entry({ sectionId: 'vacation', sectionTitle: 'Away' })
    setup({ a: changed, b: invalid, c: untouched })

    await userEvent.click(
      screen.getByRole('button', { name: 'actions.save.string' })
    )

    expect(changed.submit).toHaveBeenCalledTimes(1)
    expect(invalid.submit).not.toHaveBeenCalled()
    expect(untouched.submit).not.toHaveBeenCalled()
  })

  it('discards the changes of every changed form', async () => {
    const first = entry({ dirty: true })
    const second = entry({ sectionId: 'filters', dirty: true })
    const untouched = entry({ sectionId: 'vacation' })
    setup({ a: first, b: second, c: untouched })

    await userEvent.click(
      screen.getByRole('button', { name: 'actions.discard.string' })
    )

    expect(first.reset).toHaveBeenCalledTimes(1)
    expect(second.reset).toHaveBeenCalledTimes(1)
    expect(untouched.reset).not.toHaveBeenCalled()
  })

  it('lists a section once even if several of its forms changed', () => {
    setup({ a: entry({ dirty: true }), b: entry({ dirty: true }) })
    expect(
      screen.getAllByRole('button', { name: 'go_to_section.string' })
    ).toHaveLength(1)
  })

  it('takes the user to a changed section', async () => {
    const { onShowSection } = setup({
      a: entry({ sectionId: 'filters', sectionTitle: 'Filters', dirty: true }),
    })
    await userEvent.click(
      screen.getByRole('button', { name: 'go_to_section.string' })
    )
    expect(onShowSection).toHaveBeenCalledWith('filters')
  })

  it('disables both buttons while saving', () => {
    setup({ a: entry({ dirty: true, saving: true }) })
    expect(
      screen.getByRole('button', { name: 'actions.save.string' })
    ).toBeDisabled()
    expect(
      screen.getByRole('button', { name: 'actions.discard.string' })
    ).toBeDisabled()
  })
})
