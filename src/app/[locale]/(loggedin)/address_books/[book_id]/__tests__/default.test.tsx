import Default from '../default'
import Page from '../page'

// The list slot default (full reload of a contact URL) is the book page
// itself: same entries context, counts and read-only banner.
describe('AddressBook [book_id] Default', () => {
  it('renders the same component as the book page', () => {
    expect(Default).toBe(Page)
  })
})
