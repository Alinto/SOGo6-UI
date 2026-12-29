import { act, renderHook } from '@testing-library/react'
import { useTaskLabelsDraft } from '../use-task-labels-draft'

type Save = { labels: string[]; resolve: () => void; reject: () => void }

function setup() {
  const saves: Save[] = []
  const onSave = jest.fn(
    (_taskKey: string, labels: string[]) =>
      new Promise<void>((resolve, reject) => {
        saves.push({ labels, resolve, reject: () => reject(new Error('no')) })
      })
  )
  const hook = renderHook(
    ({ taskKey, server }) => useTaskLabelsDraft(taskKey, server, onSave),
    { initialProps: { taskKey: 't1', server: [] as string[] } }
  )
  return { ...hook, saves, onSave }
}

describe('useTaskLabelsDraft', () => {
  it('shows a change at once and saves the changes one after the other', async () => {
    const { result, saves, onSave } = setup()
    act(() => result.current.setLabels(['A']))
    expect(result.current.labels).toEqual(['A'])
    act(() => result.current.setLabels(['A', 'B']))
    act(() => result.current.setLabels(['A', 'B', 'C']))
    expect(result.current.labels).toEqual(['A', 'B', 'C'])
    expect(onSave).toHaveBeenCalledTimes(1)

    await act(async () => saves[0].resolve())
    // Only the last choice is worth saving.
    expect(saves.map((save) => save.labels)).toEqual([['A'], ['A', 'B', 'C']])
  })

  it('keeps the choice over an older list, then follows the server again', async () => {
    const { result, rerender, saves } = setup()
    act(() => result.current.setLabels(['A', 'B']))
    rerender({ taskKey: 't1', server: ['A'] })
    expect(result.current.labels).toEqual(['A', 'B'])
    await act(async () => saves[0].resolve())
    expect(result.current.labels).toEqual(['A', 'B'])
    rerender({ taskKey: 't1', server: ['A', 'B'] })
    rerender({ taskKey: 't1', server: ['C'] })
    expect(result.current.labels).toEqual(['C'])
  })

  it('goes back to the server labels when the save fails', async () => {
    const { result, saves } = setup()
    act(() => result.current.setLabels(['A']))
    await act(async () => saves[0].reject())
    expect(result.current.labels).toEqual([])
  })

  it('does not show the labels of a task on another one', async () => {
    const { result, rerender, saves, onSave } = setup()
    act(() => result.current.setLabels(['A']))
    act(() => result.current.setLabels(['A', 'B']))
    rerender({ taskKey: 't2', server: ['Z'] })
    expect(result.current.labels).toEqual(['Z'])
    await act(async () => saves[0].resolve())
    expect(onSave).toHaveBeenLastCalledWith('t1', ['A', 'B'])
  })
})
