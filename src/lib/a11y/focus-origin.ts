const cameFrom = new WeakMap<Element, Element | null>()
let movedSinceInput = false

if (typeof document !== 'undefined') {
  const options = { capture: true, passive: true }
  document.addEventListener(
    'focusin',
    (event) => {
      movedSinceInput = true
      const { target, relatedTarget } = event
      if (!(target instanceof Element)) return
      cameFrom.set(
        target,
        relatedTarget instanceof Element ? relatedTarget : null
      )
    },
    options
  )
  const handleInput = () => {
    movedSinceInput = false
  }
  for (const type of ['keydown', 'pointerdown', 'click']) {
    document.addEventListener(type, handleInput, options)
  }
}

/** What had the focus before it moved into the container, if it is in there. */
export function getFocusOrigin(container: Element): Element | null {
  const seen = new Set<Element>()
  let element = document.activeElement
  while (element && container.contains(element)) {
    if (seen.has(element)) return null
    seen.add(element)
    element = cameFrom.get(element) ?? null
  }
  return element
}

/** False when the last key or click left the focus where it was. */
export function hasFocusMovedSinceInput(): boolean {
  return movedSinceInput
}
