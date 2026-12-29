import { act, renderHook } from '@testing-library/react'
import {
  COLLAPSED_LABEL_COUNT,
  useCollapsedLabels,
} from '../use-collapsed-labels'

const names = (count: number) =>
  Array.from({ length: count }, (_, index) => `label${index + 1}`)

const render = (labels: string[], checked: string[] = []) =>
  renderHook(
    (props: { checked: string[] }) =>
      useCollapsedLabels(labels, (label) => props.checked.includes(label)),
    { initialProps: { checked } }
  )

describe('useCollapsedLabels', () => {
  it('shows a short list in full, without a button', () => {
    const labels = names(COLLAPSED_LABEL_COUNT)
    const { result } = render(labels)
    expect(result.current.visibleLabels).toEqual(labels)
    expect(result.current.canFold).toBe(false)
  })

  it('does not fold a single label', () => {
    const labels = names(COLLAPSED_LABEL_COUNT + 1)
    const { result } = render(labels)
    expect(result.current.visibleLabels).toEqual(labels)
    expect(result.current.canFold).toBe(false)
  })

  it('folds a long list, and unfolds it on demand', () => {
    const labels = names(COLLAPSED_LABEL_COUNT + 4)
    const { result } = render(labels)
    expect(result.current.visibleLabels).toEqual(names(COLLAPSED_LABEL_COUNT))
    expect(result.current.hiddenCount).toBe(4)

    act(() => result.current.toggleExpanded())
    expect(result.current.visibleLabels).toEqual(labels)
    expect(result.current.canFold).toBe(true)

    act(() => result.current.toggleExpanded())
    expect(result.current.visibleLabels).toEqual(names(COLLAPSED_LABEL_COUNT))
  })

  it('keeps the checked labels shown, in their place', () => {
    const { result } = render(names(COLLAPSED_LABEL_COUNT + 4), ['label8'])
    expect(result.current.visibleLabels).toEqual([
      ...names(COLLAPSED_LABEL_COUNT),
      'label8',
    ])
    expect(result.current.hiddenCount).toBe(3)
  })
})
