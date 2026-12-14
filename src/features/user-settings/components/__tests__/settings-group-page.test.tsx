import '@testing-library/jest-dom'
import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'

jest.mock('../../sidebar/content', () => ({
  useNavGroups: () => [
    {
      id: 'mail',
      title: 'US_SIDEBAR.groups.mail.string',
      url: '/user_settings/mail',
      items: [
        { id: 'general', title: 'general', url: '', icon: () => null },
        { id: 'filters', title: 'filters', url: '', icon: () => null },
        // Enabled in the sidebar but without a component: not rendered
        { id: 'missing', title: 'missing', url: '', icon: () => null },
      ],
    },
  ],
}))

import SettingsBlock from '../settings-block'
import SettingsFormActionBar from '../settings-form-action-bar'
import SettingsGroupPage from '../settings-group-page'
import {
  clearActiveSettingsSection,
  useActiveSettingsSection,
} from '../settings-scroll'

function General() {
  return (
    <SettingsBlock>
      <p>general content</p>
    </SettingsBlock>
  )
}

/** A section with a form that can be changed, like the real ones. */
function Filters() {
  const [dirty, setDirty] = useState(false)
  return (
    <SettingsBlock>
      <form onSubmit={(event) => event.preventDefault()}>
        <button type="button" onClick={() => setDirty(true)}>
          change
        </button>
        <SettingsFormActionBar
          visible={dirty}
          onReset={() => setDirty(false)}
          disableReset={!dirty}
          disableSubmit={!dirty}
          resetLabel="reset"
          submitLabel="save"
        />
      </form>
    </SettingsBlock>
  )
}

// Hidden by the server: in the components but not in the sidebar
function Vacation() {
  return <SettingsBlock>vacation</SettingsBlock>
}

const SECTIONS = { filters: Filters, general: General, vacation: Vacation }

function ActiveSection() {
  return <output>{useActiveSettingsSection()?.section ?? 'none'}</output>
}

describe('SettingsGroupPage', () => {
  const scrollTo = jest.fn()

  beforeAll(() => {
    Element.prototype.scrollTo = scrollTo
  })

  beforeEach(() => {
    scrollTo.mockClear()
    window.history.replaceState(null, '', '/')
    act(() => clearActiveSettingsSection())
  })

  it('shows the group title and its description', () => {
    render(
      <SettingsGroupPage group="mail" description="About mail" sections={{}} />
    )
    expect(
      screen.getByRole('heading', {
        level: 1,
        name: 'US_SIDEBAR.groups.mail.string',
      })
    ).toBeInTheDocument()
    expect(screen.getByText('About mail')).toBeInTheDocument()
  })

  it('renders the enabled sections in sidebar order, titled like the sidebar', () => {
    render(<SettingsGroupPage group="mail" sections={SECTIONS} />)
    const regions = screen.getAllByRole('region')
    expect(regions.map((region) => region.id)).toEqual(['general', 'filters'])
    expect(
      screen.getByRole('heading', { level: 2, name: 'filters' })
    ).toBeInTheDocument()
    expect(screen.queryByText('vacation')).not.toBeInTheDocument()
  })

  it('reports the section at the top of the screen as current', () => {
    // jsdom has no layout: General is on screen, Filters further down.
    const tops: Record<string, number> = { general: 0, filters: 900 }
    const spy = jest
      .spyOn(Element.prototype, 'getBoundingClientRect')
      .mockImplementation(function (this: Element) {
        return { top: tops[this.id] ?? 0 } as DOMRect
      })
    render(
      <>
        <SettingsGroupPage group="mail" sections={SECTIONS} />
        <ActiveSection />
      </>
    )
    expect(screen.getByRole('status')).toHaveTextContent('general')
    spy.mockRestore()
  })

  it('opens at the top when the URL names no section', () => {
    // The settings area keeps the scroll of the previous group page.
    render(<SettingsGroupPage group="mail" sections={SECTIONS} />)
    expect(scrollTo).toHaveBeenCalledWith(
      expect.objectContaining({ top: 0 })
    )
  })

  it('keeps an anchor whose section is not enabled yet', () => {
    window.history.replaceState(null, '', '/#vacation')
    render(<SettingsGroupPage group="mail" sections={SECTIONS} />)
    expect(scrollTo).not.toHaveBeenCalled()
    expect(window.location.hash).toBe('#vacation')
  })

  it('opens on the section named in the URL', () => {
    window.history.replaceState(null, '', '/user_settings/mail#filters')
    render(
      <>
        <SettingsGroupPage group="mail" sections={SECTIONS} />
        <ActiveSection />
      </>
    )
    // Only the settings area scrolls, not the whole page
    expect(scrollTo).toHaveBeenCalled()
    expect(scrollTo.mock.contexts[0]).toBe(document.documentElement)
    expect(screen.getByRole('region', { name: 'filters' })).toHaveFocus()
    expect(screen.getByRole('status')).toHaveTextContent('filters')
  })

  it('shows one save bar when a section has unsaved changes', async () => {
    render(<SettingsGroupPage group="mail" sections={SECTIONS} />)
    expect(
      screen.queryByRole('button', { name: 'actions.save.string' })
    ).not.toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: 'change' }))

    expect(
      screen.getByRole('button', { name: 'actions.save.string' })
    ).toBeInTheDocument()

    await userEvent.click(
      screen.getByRole('button', { name: 'actions.discard.string' })
    )

    expect(
      screen.queryByRole('button', { name: 'actions.save.string' })
    ).not.toBeInTheDocument()
  })
})
