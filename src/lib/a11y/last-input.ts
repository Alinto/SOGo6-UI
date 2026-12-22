type Input = 'mouse' | 'touch' | 'other'

let lastInput: Input = 'other'
let clickFollowsPointer = false

if (typeof document !== 'undefined') {
  const options = { capture: true, passive: true }
  document.addEventListener(
    'pointerdown',
    (event) => {
      lastInput = event.pointerType === 'mouse' ? 'mouse' : 'touch'
      clickFollowsPointer = true
    },
    options
  )
  document.addEventListener(
    'keydown',
    () => {
      lastInput = 'other'
      clickFollowsPointer = false
    },
    options
  )
  document.addEventListener(
    'click',
    () => {
      // A click without a pointer comes from a screen reader or voice control.
      if (!clickFollowsPointer) lastInput = 'other'
      clickFollowsPointer = false
    },
    options
  )
}

/** What the user last acted with; `other`: keyboard or assistive technology. */
export function getLastInput(): Input {
  return lastInput
}
