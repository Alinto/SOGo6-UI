/**
 * Text widths cycled through skeleton rows, so a list of placeholders looks
 * like real content (ragged lines) while staying identical between renders
 * (no random widths: no hydration mismatch, stable snapshots).
 */
const PRIMARY_WIDTHS = ['w-3/5', 'w-2/5', 'w-1/2', 'w-2/3', 'w-1/3', 'w-3/4']
const SECONDARY_WIDTHS = ['w-1/3', 'w-1/2', 'w-1/4', 'w-2/5', 'w-1/3', 'w-1/5']

export const primaryWidth = (index: number) =>
  PRIMARY_WIDTHS[index % PRIMARY_WIDTHS.length]

export const secondaryWidth = (index: number) =>
  SECONDARY_WIDTHS[index % SECONDARY_WIDTHS.length]
