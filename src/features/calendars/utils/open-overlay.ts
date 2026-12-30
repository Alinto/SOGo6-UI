const OVERLAY_SELECTOR =
  '[role="dialog"], [role="alertdialog"], [role="menu"], [role="listbox"], .rbc-overlay'

/**
 * True while a dialog, popover, menu or the "more events" list is open.
 * One that is closing (Radix `data-state="closed"`) no longer counts.
 */
export function hasOpenOverlay(): boolean {
  return Array.from(
    document.querySelectorAll<HTMLElement>(OVERLAY_SELECTOR)
  ).some((element) => element.dataset.state !== 'closed')
}
