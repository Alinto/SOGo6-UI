import { getLastInput } from './last-input'

const RETRY_MS = 50
const GIVE_UP_MS = 1000

const FOCUSABLE =
  'a[href], button:not(:disabled), input:not(:disabled):not([type="hidden"]), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])'

/** Not the compose window: it leaves the page usable (`aria-modal="false"`). */
const DIALOG = '[role="dialog"]:not([aria-modal="false"]), [role="alertdialog"]'
const LAYER = `${DIALOG}, [role="menu"]`

export function firstFocusableIn(element: Element): HTMLElement | null {
  return element.matches(FOCUSABLE)
    ? (element as HTMLElement)
    : element.querySelector<HTMLElement>(FOCUSABLE)
}

/**
 * Lets a container that is no control take the focus, only until the user
 * clicks or leaves. With a permanent `tabindex`, each click in its content
 * would focus it, and the keyboard would no longer scroll the area inside.
 */
export function makeFocusable<T extends HTMLElement>(element: T): T {
  if (element.hasAttribute('tabindex')) return element
  element.setAttribute('tabindex', '-1')

  const restore = () => {
    element.removeAttribute('tabindex')
    element.removeEventListener('blur', handleBlur)
    element.removeEventListener('pointerdown', restore)
  }
  const handleBlur = () => {
    // The window lost the focus, not the element.
    if (document.activeElement !== element) restore()
  }
  element.addEventListener('blur', handleBlur)
  element.addEventListener('pointerdown', restore)
  return element
}

function isFocusLost(target: Element | null) {
  const active = document.activeElement
  if (!active || active === document.body || !active.isConnected) return true
  // Firefox keeps the focus on a button that gets disabled, but it is useless.
  if (active.matches(':disabled')) return true
  // A dialog takes the focus itself when its focused element goes away.
  return target !== null && active.matches(DIALOG) && active.contains(target)
}

/** Focus in a dialog or menu above the target: wait until it closes. */
function isInLayerAbove(target: Element | null) {
  const layer = document.activeElement?.closest(LAYER)
  return Boolean(layer && target && !layer.contains(target))
}

/**
 * Mouse users do not need their focus back, and it would show (row buttons
 * appear on focus). On a touch screen, a field would open the keyboard.
 */
export function isFocusUnwanted(target: HTMLElement | null) {
  const input = getLastInput()
  if (input === 'touch') return Boolean(target?.matches('input, textarea'))
  return input === 'mouse'
}

/**
 * Moves the focus to `getTarget()` if the focused element went away (removed
 * row, closed dialog, disabled button), never if the user is somewhere else.
 * The target may show up a little later. Returns a function that cancels.
 */
export function focusIfLost(getTarget: () => HTMLElement | null | undefined) {
  let timer: ReturnType<typeof setTimeout>
  let waited = 0

  const attempt = () => {
    const target = getTarget() ?? null
    if (isInLayerAbove(target)) {
      timer = setTimeout(attempt, RETRY_MS)
      return
    }
    if (!isFocusLost(target) || isFocusUnwanted(target)) return
    target?.focus()
    if (target && document.activeElement === target) return
    waited += RETRY_MS
    if (waited < GIVE_UP_MS) timer = setTimeout(attempt, RETRY_MS)
  }

  timer = setTimeout(attempt, 0)
  return () => clearTimeout(timer)
}
