import { progressChangeBody, statusChangeBody } from '../task-status'

describe('statusChangeBody', () => {
  it('completes at 100% with a completion date', () => {
    const body = statusChangeBody('completed', 20)
    expect(body.percent_complete).toBe(100)
    expect(body.completed_at).toEqual(expect.any(String))
  })

  it('keeps or seeds the progress when starting', () => {
    expect(statusChangeBody('in_process', 40).percent_complete).toBe(40)
    expect(statusChangeBody('in_process', 0).percent_complete).toBe(10)
  })

  it('resets progress for to do and cancelled', () => {
    expect(statusChangeBody('needs_action', 60)).toEqual({
      status: 'needs_action',
      percent_complete: 0,
      completed_at: null,
    })
    expect(statusChangeBody('cancelled', 60).percent_complete).toBe(0)
  })
})

describe('progressChangeBody', () => {
  it('only saves the progress below 100%', () => {
    expect(progressChangeBody(60)).toEqual({ percent_complete: 60 })
  })

  it('completes the task at 100%', () => {
    expect(progressChangeBody(100)).toEqual(
      expect.objectContaining({
        status: 'completed',
        percent_complete: 100,
        completed_at: expect.any(String),
      })
    )
  })
})
