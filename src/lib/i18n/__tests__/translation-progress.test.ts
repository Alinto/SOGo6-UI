import { textKeys, translationPercent } from '../translation-progress.mjs'

const en = { A: { x: { string: 'X', description: 'note' }, y: 'Y', z: 'Z' } }

describe('translation progress', () => {
  it('ignores the notes to translators', () => {
    expect(textKeys(en)).toEqual(['A.x.string', 'A.y', 'A.z'])
  })

  it('computes the translated share', () => {
    expect(translationPercent(en, en)).toBe(100)
    expect(translationPercent(en, { A: { y: 'Y' }, extra: 'E' })).toBe(33)
    expect(translationPercent(en, {})).toBe(0)
  })
})
