/** First `mailto:` argument on a command line (Linux/Windows protocol launch). */
export function mailtoFromArgv(argv: readonly string[]): string | null {
  return argv.find((a) => /^mailto:/i.test(a)) ?? null
}

export function isMailtoUrl(url: string): boolean {
  return /^mailto:/i.test(url)
}
