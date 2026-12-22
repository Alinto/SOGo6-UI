import '@testing-library/jest-dom'
import { render, screen, within } from '@testing-library/react'

import InputSkeleton from '@/components/ui/skeletons/inputs'
import LoadingRegion from '@/components/ui/skeletons/loading-region'
import SkeletonDetail from '@/components/ui/skeletons/skeleton-detail'
import SkeletonForm from '@/components/ui/skeletons/skeleton-form'
import SkeletonList from '@/components/ui/skeletons/skeleton-list'
import SkeletonTable from '@/components/ui/skeletons/skeleton-table'
import Spinner from '@/components/ui/spinner'

jest.mock('next-intl', () => ({
  useTranslations: () => (key: string) => key,
}))

const blocks = (container: HTMLElement) =>
  container.querySelectorAll('[data-slot="skeleton"]')

describe('LoadingRegion', () => {
  it('announces the loading outside the busy region', async () => {
    render(
      <LoadingRegion>
        <div data-testid="content" />
      </LoadingRegion>
    )
    const status = screen.getByRole('status')
    expect(
      await within(status).findByText('loading.string')
    ).toBeInTheDocument()
    expect(status.closest('[aria-busy]')).toBeNull()
    expect(
      screen.getByTestId('content').closest('[aria-busy]')
    ).toHaveAttribute('aria-busy', 'true')
  })

  it('uses the given label', async () => {
    render(<LoadingRegion label="Fetching">x</LoadingRegion>)
    expect(await screen.findByText('Fetching')).toBeInTheDocument()
  })

  it('delays the skeleton unless immediate', () => {
    const { rerender } = render(<LoadingRegion>x</LoadingRegion>)
    expect(screen.getByText('x')).toHaveClass('animate-skeleton-in')
    rerender(<LoadingRegion immediate>x</LoadingRegion>)
    expect(screen.getByText('x')).not.toHaveClass('animate-skeleton-in')
  })
})

describe('SkeletonList', () => {
  it('renders the requested rows', () => {
    const { container } = render(<SkeletonList rows={4} />)
    expect(container.querySelectorAll('li')).toHaveLength(4)
  })

  it('draws a checkbox, an avatar, two lines and a meta block per row', () => {
    const { container } = render(<SkeletonList rows={1} checkbox meta />)
    expect(blocks(container)).toHaveLength(5)
  })

  it('draws a single line without avatar', () => {
    const { container } = render(
      <SkeletonList rows={1} avatar={false} text="single" />
    )
    expect(blocks(container)).toHaveLength(1)
  })

  it('is stable between renders (no random widths)', () => {
    const first = render(<SkeletonList rows={6} />).container.innerHTML
    const second = render(<SkeletonList rows={6} />).container.innerHTML
    expect(first).toBe(second)
  })
})

describe('SkeletonTable', () => {
  it('renders one line per row', () => {
    const { container } = render(<SkeletonTable rows={3} />)
    expect(container.querySelectorAll('.divide-y > div')).toHaveLength(3)
  })

  it('can drop title, toolbar and pagination', () => {
    const { container } = render(
      <SkeletonTable
        rows={1}
        columns={1}
        actions={false}
        title={false}
        toolbar={false}
        pagination={false}
      />
    )
    // header cell + one cell
    expect(blocks(container)).toHaveLength(2)
  })
})

describe('SkeletonForm', () => {
  it('renders settings rows with a switch', () => {
    const { container } = render(<SkeletonForm sections={[2]} />)
    expect(container.querySelectorAll('.rounded-full')).toHaveLength(2)
  })

  it('renders labelled fields', () => {
    const { container } = render(
      <SkeletonForm layout="fields" sections={[3]} titles={false} />
    )
    expect(container.querySelectorAll('.h-9.w-full')).toHaveLength(3)
  })
})

describe('SkeletonDetail', () => {
  it('renders a toolbar, an avatar and the sections', () => {
    const { container } = render(
      <SkeletonDetail avatar toolbar={3} sections={[1, 2]} />
    )
    expect(container.querySelectorAll('.border-t')).toHaveLength(2)
    expect(container.querySelectorAll('.h-8.w-8.rounded-full')).toHaveLength(3)
    expect(container.querySelectorAll('.h-16.w-16')).toHaveLength(1)
  })
})

describe('InputSkeleton', () => {
  it('renders an input-sized block', () => {
    const { container } = render(<InputSkeleton />)
    expect(container.firstChild).toHaveClass('h-9 w-full')
  })
})

describe('Spinner', () => {
  it('is decorative without a label', () => {
    const { container } = render(<Spinner />)
    expect(container.firstChild).toHaveAttribute('aria-hidden', 'true')
    expect(container.firstChild).toHaveClass('h-4 w-4 animate-spin')
    expect(screen.queryByRole('status')).toBeNull()
  })

  it('announces its label', async () => {
    render(<Spinner size="lg" label="Saving" />)
    expect(await screen.findByText('Saving')).toBeInTheDocument()
  })

  it('keeps extra classes', () => {
    const { container } = render(<Spinner className="mr-2" />)
    expect(container.firstChild).toHaveClass('mr-2')
  })
})
