import '@testing-library/jest-dom'
import { calendarsMessagesT } from '../calendars-intl-mock'

describe('calendarsMessagesT', () => {
  describe('key resolution', () => {
    it('resolves a top-level CALENDARS key', () => {
      expect(calendarsMessagesT('loading.string')).toBe('Loading...')
    })

    it('resolves a nested dotted key', () => {
      expect(calendarsMessagesT('eventForm.attendees.no_data.string')).toBe(
        'No availability data'
      )
    })

    it('returns the key when the path is missing', () => {
      expect(calendarsMessagesT('missing.path.here')).toBe('missing.path.here')
    })
  })

  describe('interpolation', () => {
    it('replaces placeholders with provided values', () => {
      expect(
        calendarsMessagesT('grid.openDay.string', {
          day: 'Monday',
        })
      ).toBe('Open Monday')
    })

    it('returns the raw message when no values are passed', () => {
      expect(calendarsMessagesT('grid.openDay.string')).toBe('Open {day}')
    })

    it('replaces multiple placeholders in one message', () => {
      jest.isolateModules(() => {
        jest.doMock('@/messages/en/calendars.json', () => ({
          CALENDARS: { page: { string: 'Page {page} of {total}' } },
        }))
        const { calendarsMessagesT: translate } = jest.requireActual<
          typeof import('../calendars-intl-mock')
        >('../calendars-intl-mock')
        expect(translate('page.string', { page: 2, total: 5 })).toBe(
          'Page 2 of 5'
        )
      })
    })
  })
})
