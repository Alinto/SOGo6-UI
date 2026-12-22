import { focusIfLost, makeFocusable } from '../focus'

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

describe('makeFocusable', () => {
  const focusMain = () => {
    add('<main id="main"><p id="text"></p></main><button id="other"></button>')
    const main = byId('main') as HTMLElement
    makeFocusable(main).focus()
    return main
  }

  it('gives the focus until the user goes elsewhere', () => {
    const main = focusMain()
    expect(main).toHaveFocus()
    byId('other')?.focus()
    expect(main).not.toHaveAttribute('tabindex')
  })

  it('stops at the first click, so that the keyboard scrolls the content', () => {
    const main = focusMain()
    byId('text')?.dispatchEvent(new Event('pointerdown', { bubbles: true }))
    expect(main).not.toHaveAttribute('tabindex')
  })

  it('keeps the focus when the window loses it', () => {
    const main = focusMain()
    main.dispatchEvent(new Event('blur'))
    expect(main).toHaveFocus()
    expect(main).toHaveAttribute('tabindex', '-1')
  })

  it('leaves an element that has its own tabindex', () => {
    add('<div id="own" tabindex="0"></div>')
    makeFocusable(byId('own') as HTMLElement).focus()
    byId('own')?.blur()
    expect(byId('own')).toHaveAttribute('tabindex', '0')
  })
})
