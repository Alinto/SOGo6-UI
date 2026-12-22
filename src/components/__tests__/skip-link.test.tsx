import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { SkipLink } from '../skip-link'

describe('SkipLink', () => {
  it('moves the focus to the main content', async () => {
    render(
      <>
        <SkipLink />
        <main id="main-content">Content</main>
      </>
    )
    await userEvent.tab()
    await userEvent.keyboard('{Enter}')
    expect(screen.getByRole('main')).toHaveFocus()
  })
})
