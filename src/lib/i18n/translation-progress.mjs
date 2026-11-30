import fs from 'node:fs'
import path from 'node:path'

const NOTES = ['description', 'context']

/** Paths of the texts of a message tree, without the notes to translators. */
export function textKeys(node, prefix = '') {
  return Object.entries(node).flatMap(([key, value]) => {
    if (value && typeof value === 'object') {
      return textKeys(value, `${prefix}${key}.`)
    }
    return NOTES.includes(key) && 'string' in node ? [] : [`${prefix}${key}`]
  })
}

/** Share of the reference texts that are translated; 100 only when all are. */
export function translationPercent(reference, translated) {
  const keys = textKeys(reference)
  if (keys.length === 0) return 100
  const known = new Set(textKeys(translated))
  const done = keys.filter((key) => known.has(key)).length
  return done === keys.length
    ? 100
    : Math.min(99, Math.round((done / keys.length) * 100))
}

function readMessages(dir) {
  return fs
    .readdirSync(dir, { recursive: true })
    .filter((file) => file.endsWith('.json'))
    .reduce(
      (all, file) =>
        Object.assign(all, JSON.parse(fs.readFileSync(path.join(dir, file)))),
      {}
    )
}

/** `{ en: 100, fr: 9 }`, computed when the app is built (see next.config). */
export function translationProgress(root = 'src/messages', reference = 'en') {
  if (!fs.existsSync(path.join(root, reference))) return {}
  const base = readMessages(path.join(root, reference))
  return Object.fromEntries(
    fs
      .readdirSync(root, { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .map(({ name }) => [
        name,
        translationPercent(base, readMessages(path.join(root, name))),
      ])
  )
}
