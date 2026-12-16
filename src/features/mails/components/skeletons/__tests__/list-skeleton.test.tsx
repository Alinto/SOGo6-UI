import '@testing-library/jest-dom'
import { render } from '@testing-library/react'
import MailListSkeleton from '../list-skeleton'

describe('MailListSkeleton Component', () => {
  it('renders one placeholder row per mail of a page', () => {
    const { container } = render(<MailListSkeleton />)
    expect(container.querySelectorAll('li')).toHaveLength(16)
  })

  it('draws no toolbar: the layout renders the real one', () => {
    const { container } = render(<MailListSkeleton />)
    expect(container.firstChild?.nodeName).toBe('UL')
  })
})
