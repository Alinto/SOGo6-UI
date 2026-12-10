import '@testing-library/jest-dom'
import { render, screen } from '@testing-library/react'
import type { ReactElement } from 'react'
import SettingsBlock, { getQueryErrorStatus } from '../settings-block'
import { SettingsSection } from '../settings-page-layout'
import { SettingsBlockContext } from '../settings-save-context'

function renderInGroupPage(ui: ReactElement) {
  return render(
    <SettingsBlockContext.Provider value={{ id: 'filters', title: 'Filters' }}>
      {ui}
    </SettingsBlockContext.Provider>
  )
}

describe('SettingsBlock', () => {
  it('is an anchor target titled by its sidebar entry', () => {
    renderInGroupPage(
      <SettingsBlock description="Sort incoming mail">
        <p>content</p>
      </SettingsBlock>
    )
    const section = screen.getByRole('region', { name: 'Filters' })
    expect(section).toHaveAttribute('id', 'filters')
    expect(section).toHaveAttribute('tabindex', '-1')
    expect(
      screen.getByRole('heading', { level: 2, name: 'Filters' })
    ).toBeInTheDocument()
    expect(screen.getByText('Sort incoming mail')).toBeInTheDocument()
    expect(screen.getByText('content')).toBeInTheDocument()
  })

  it('accepts its own id and title outside a group page', () => {
    render(
      <SettingsBlock id="labels" title="Labels">
        <p>content</p>
      </SettingsBlock>
    )
    expect(screen.getByRole('region', { name: 'Labels' })).toHaveAttribute(
      'id',
      'labels'
    )
  })

  it('shows the skeleton while loading, and no actions', () => {
    renderInGroupPage(
      <SettingsBlock
        isLoading
        skeleton={<p>loading</p>}
        actions={<button type="button">Add</button>}
      >
        <p>content</p>
      </SettingsBlock>
    )
    expect(screen.getByText('loading')).toBeInTheDocument()
    expect(screen.queryByText('content')).not.toBeInTheDocument()
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })

  it('shows the load error instead of the content', () => {
    renderInGroupPage(
      <SettingsBlock error={{ status: 500 }} loadFailedMessage="Load failed">
        <p>content</p>
      </SettingsBlock>
    )
    expect(screen.getByRole('alert')).toHaveTextContent('Load failed')
    expect(screen.queryByText('content')).not.toBeInTheDocument()
  })

  it('falls back to the generic load error message', () => {
    renderInGroupPage(<SettingsBlock error={{ status: 500 }} />)
    expect(screen.getByRole('alert')).toHaveTextContent(
      'errors.load_failed.string'
    )
  })

  it('explains a feature disabled by the server (403)', () => {
    renderInGroupPage(
      <SettingsBlock
        error={{ status: 403 }}
        featureDisabledMessage="Disabled by your administrator"
        loadFailedMessage="Load failed"
      />
    )
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Disabled by your administrator'
    )
  })

  it('makes its settings cards h3 under its h2', () => {
    renderInGroupPage(
      <SettingsBlock>
        <SettingsSection title="Reading">
          <p>row</p>
        </SettingsSection>
      </SettingsBlock>
    )
    expect(
      screen.getByRole('heading', { level: 3, name: 'Reading' })
    ).toBeInTheDocument()
  })
})

describe('getQueryErrorStatus', () => {
  it('reads the HTTP status of an RTK Query error', () => {
    expect(getQueryErrorStatus({ status: 403 })).toBe(403)
    expect(getQueryErrorStatus(new Error('x'))).toBeUndefined()
    expect(getQueryErrorStatus(null)).toBeUndefined()
  })
})
