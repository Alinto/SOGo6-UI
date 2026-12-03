import assert from 'node:assert/strict'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, describe, it } from 'node:test'
import { DEFAULT_CONFIG, loadConfig, parseConfig, saveConfig } from '../config'

describe('parseConfig', () => {
  it('keeps valid values and normalizes the server URL', () => {
    assert.deepEqual(
      parseConfig({
        serverUrl: 'mail.example.com/x',
        closeToTray: false,
        hardwareAcceleration: false,
      }),
      {
        serverUrl: 'https://mail.example.com',
        closeToTray: false,
        hardwareAcceleration: false,
      }
    )
  })

  it('drops invalid values', () => {
    assert.deepEqual(
      parseConfig({
        serverUrl: 'http://mail.example.com',
        closeToTray: 'yes',
        hardwareAcceleration: 'auto',
      }),
      DEFAULT_CONFIG
    )
    assert.deepEqual(parseConfig(null), DEFAULT_CONFIG)
  })
})

describe('loadConfig / saveConfig', () => {
  const dir = mkdtempSync(join(tmpdir(), 'sogo-desktop-'))
  after(() => rmSync(dir, { recursive: true, force: true }))

  it('round-trips a config', () => {
    const file = join(dir, 'nested', 'config.json')
    const config = {
      serverUrl: 'https://mail.example.com',
      closeToTray: true,
      hardwareAcceleration: null,
    }
    saveConfig(file, config)
    assert.deepEqual(loadConfig(file), config)
  })

  it('falls back to defaults on a missing or broken file', () => {
    assert.deepEqual(loadConfig(join(dir, 'missing.json')), DEFAULT_CONFIG)
    const broken = join(dir, 'broken.json')
    writeFileSync(broken, '{not json')
    assert.deepEqual(loadConfig(broken), DEFAULT_CONFIG)
  })
})
