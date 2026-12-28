/** Route params may arrive encoded or not; decoding an email twice is safe. */
export function decodeOwnerParam(value: string): string {
  try {
    return decodeURIComponent(value)
  } catch {
    return value
  }
}
