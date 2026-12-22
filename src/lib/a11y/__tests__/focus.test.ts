import { focusIfLost } from '../focus'

const add = (html: string) => {
  document.body.innerHTML = html
}
const byId = (id: string) => document.getElementById(id)

describe('focusIfLost', () => {
  beforeEach(() => {
    jest.useFakeTimers()
    // The last action was made with the keyboard.
    document.dispatchEvent(new KeyboardEvent('keydown'))
  })
  afterEach(() => jest.useRealTimers())

  it('focuses the target when nothing has the focus', () => {
    add('<button id="target"></button>')
    focusIfLost(() => byId('target'))
    jest.runAllTimers()
    expect(byId('target')).toHaveFocus()
  })

  it('never takes the focus from another element', () => {
    add('<button id="target"></button><input id="other" />')
    byId('other')?.focus()
    focusIfLost(() => byId('target'))
    jest.runAllTimers()
    expect(byId('other')).toHaveFocus()
  })

  it('leaves a button that got disabled', () => {
    add('<button id="next"></button><button id="target"></button>')
    byId('next')?.focus()
    byId('next')?.setAttribute('disabled', '')
    focusIfLost(() => byId('target'))
    jest.runAllTimers()
    expect(byId('target')).toHaveFocus()
  })

  it('waits until the dialog above closes', () => {
    add(
      '<button id="target"></button><div role="dialog" id="dialog"><button id="in"></button></div>'
    )
    byId('in')?.focus()
    focusIfLost(() => byId('target'))
    jest.advanceTimersByTime(5000)
    expect(byId('in')).toHaveFocus()

    byId('dialog')?.remove()
    jest.advanceTimersByTime(100)
    expect(byId('target')).toHaveFocus()
  })

  it('does nothing after a mouse action, to change nothing on screen', () => {
    add('<button id="target"></button>')
    const press = new Event('pointerdown', { bubbles: true })
    Object.assign(press, { pointerType: 'mouse' })
    document.body.dispatchEvent(press)
    document.body.click()
    focusIfLost(() => byId('target'))
    jest.runAllTimers()
    expect(byId('target')).not.toHaveFocus()
  })

  it('works after a click made by a screen reader (no pointer)', () => {
    add('<button id="target"></button>')
    const press = new Event('pointerdown', { bubbles: true })
    Object.assign(press, { pointerType: 'mouse' })
    document.body.dispatchEvent(press)
    document.body.click()
    document.body.click()
    focusIfLost(() => byId('target'))
    jest.runAllTimers()
    expect(byId('target')).toHaveFocus()
  })
})
