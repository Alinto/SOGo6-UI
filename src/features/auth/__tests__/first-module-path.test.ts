import {
  DEFAULT_POST_LOGIN_PATH,
  getFirstModulePath,
} from '../first-module-path'

describe('getFirstModulePath', () => {
  it.each([
    ['mail', '/u/0/INBOX'],
    ['calendar', '/calendars'],
    ['contact', '/address_books'],
    ['last', DEFAULT_POST_LOGIN_PATH],
    ['unknown', DEFAULT_POST_LOGIN_PATH],
    [undefined, DEFAULT_POST_LOGIN_PATH],
    [null, DEFAULT_POST_LOGIN_PATH],
  ])('maps the default view %p to %s', (firstModule, path) => {
    expect(getFirstModulePath(firstModule)).toBe(path)
  })
})
