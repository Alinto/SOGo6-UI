// Copies the static files the shell needs next to the compiled code:
// the setup page and the app icon (taken from the web app, not duplicated).
import { cpSync, mkdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const dist = join(root, 'dist')

mkdirSync(join(dist, 'setup'), { recursive: true })
cpSync(join(root, 'assets', 'setup'), join(dist, 'setup'), { recursive: true })
cpSync(
  join(root, '..', 'public', 'icons', 'icon-192.png'),
  join(dist, 'icon.png')
)
