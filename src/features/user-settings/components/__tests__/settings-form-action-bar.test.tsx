import '@testing-library/jest-dom'
import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { ComponentProps, FormEvent } from 'react'
import SettingsFormActionBar from '../settings-form-action-bar'
import {
  SettingsBlockContext,
  SettingsSaveContext,
  createSettingsSaveStore,
} from '../settings-save-context'

describe('SettingsFormActionBar', () => {
  const defaultProps = {
    onReset: jest.fn(),
    disableReset: false,
    disableSubmit: false,
    resetLabel: 'Reset',
    submitLabel: 'Save',
    visible: true,
  }

  beforeEach(() => {
    jest.clearAllMocks()
  })

  it('renders reset and submit buttons with labels', () => {
    render(<SettingsFormActionBar {...defaultProps} />)
    expect(screen.getByRole('button', { name: 'Reset' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Save' })).toBeInTheDocument()
  })

  it('returns null when not visible', () => {
    const { container } = render(
      <SettingsFormActionBar {...defaultProps} visible={false} />
    )
    expect(container).toBeEmptyDOMElement()
  })

  it('calls onReset when reset is clicked', async () => {
    const user = userEvent.setup()
    const onReset = jest.fn()
    render(<SettingsFormActionBar {...defaultProps} onReset={onReset} />)
    await user.click(screen.getByRole('button', { name: 'Reset' }))
    expect(onReset).toHaveBeenCalledTimes(1)
  })

  it('disables buttons when disableReset or disableSubmit is true', () => {
    render(
      <SettingsFormActionBar {...defaultProps} disableReset disableSubmit />
    )
    expect(screen.getByRole('button', { name: 'Reset' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Save' })).toBeDisabled()
  })

  it('disables both buttons and sets aria-busy when loading', () => {
    render(<SettingsFormActionBar {...defaultProps} isLoading />)
    const submit = screen.getByRole('button', { name: 'Save' })
    expect(screen.getByRole('button', { name: 'Reset' })).toBeDisabled()
    expect(submit).toBeDisabled()
    expect(submit).toHaveAttribute('aria-busy', 'true')
  })

  it('renders optional hint text', () => {
    render(<SettingsFormActionBar {...defaultProps} hint="Unsaved changes" />)
    expect(screen.getByText('Unsaved changes')).toBeInTheDocument()
  })
})

describe('SettingsFormActionBar inside a settings group page', () => {
  const baseProps = {
    disableReset: false,
    resetLabel: 'Reset',
    submitLabel: 'Save',
  }

  function renderRegistered(
    props: Partial<ComponentProps<typeof SettingsFormActionBar>> = {},
    onSubmit = jest.fn((event: FormEvent) => event.preventDefault())
  ) {
    const store = createSettingsSaveStore()
    const onReset = jest.fn()
    const view = render(
      <SettingsSaveContext.Provider value={store}>
        <SettingsBlockContext.Provider
          value={{ id: 'filters', title: 'Filters' }}
        >
          <form onSubmit={onSubmit}>
            <SettingsFormActionBar
              {...baseProps}
              onReset={onReset}
              disableSubmit={false}
              visible
              {...props}
            />
          </form>
        </SettingsBlockContext.Provider>
      </SettingsSaveContext.Provider>
    )
    return { store, onReset, onSubmit, view }
  }

  it('shows no bar of its own', () => {
    renderRegistered()
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })

  it('hands its state and section to the page save bar', () => {
    const { store } = renderRegistered({ isLoading: true })
    expect(store.getSnapshot()).toEqual([
      expect.objectContaining({
        sectionId: 'filters',
        sectionTitle: 'Filters',
        dirty: true,
        saving: true,
        canSubmit: false,
      }),
    ])
  })

  it('lets the page bar submit and reset the form', () => {
    const { store, onReset, onSubmit } = renderRegistered()
    const [entry] = store.getSnapshot()
    act(() => entry.submit())
    expect(onSubmit).toHaveBeenCalledTimes(1)
    act(() => entry.reset())
    expect(onReset).toHaveBeenCalledTimes(1)
  })

  it('unregisters when the form goes away', () => {
    const { store, view } = renderRegistered()
    view.unmount()
    expect(store.getSnapshot()).toEqual([])
  })
})
