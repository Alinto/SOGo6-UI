/** `X-Pagination` header carrying `pagination`, as the backend sends it. */
export function paginationHeaders(pagination: object) {
  return { 'X-Pagination': JSON.stringify(pagination) }
}

/** Route params may arrive encoded or not; decoding an email twice is safe. */
export function decodeOwnerParam(value: string): string {
  try {
    return decodeURIComponent(value)
  } catch {
    return value
  }
}
