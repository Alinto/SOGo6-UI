import { spawnSync } from 'node:child_process'

type EnvSource = Record<string, string | undefined>

function readGitSha(): string {
  try {
    const git = spawnSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf-8' })
    return git.stdout?.trim() ?? ''
  } catch {
    return ''
  }
}

/**
 * Revision of the precached HTML documents (`/~offline`, login). It must
 * change on every deploy or installed workers keep serving HTML that points
 * to deleted chunks. Docker builds have no `.git`: pass `SOURCE_VERSION`, and
 * without it fall back to a value unique to this build (the SW route is
 * `force-static`, so it is evaluated once at build time).
 */
export function swPrecacheRevision(
  env: EnvSource = process.env,
  gitSha: () => string = readGitSha,
  now: () => number = Date.now,
  random: () => number = Math.random
): string {
  const fromEnv =
    env.SOURCE_VERSION?.trim() ||
    env.GIT_COMMIT?.trim() ||
    env.VERCEL_GIT_COMMIT_SHA?.trim()
  if (fromEnv) return fromEnv
  const sha = gitSha()
  if (sha) return sha
  return `build-${now().toString(36)}-${random().toString(36).slice(2, 10)}`
}
