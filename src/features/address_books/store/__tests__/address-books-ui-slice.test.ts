import '@testing-library/jest-dom'
import reducer, {
  clearLabelFilter,
  closeForm,
  closeListForm,
  openCreateForm,
  openCreateListForm,
  openEditForm,
  openEditListForm,
  retainLabelFilter,
  selectBookRights,
  setBookRights,
  setPage,
  setPageSize,
  setSearchQuery,
  setSortBy,
  toggleLabelFilter,
  toggleSortOrder,
} from '../address-books-ui-slice'

describe('addressBooksUiSlice', () => {
  describe('initial state', () => {
    it('has default values', () => {
      const state = reducer(undefined, { type: '@@INIT' })
      expect(state.isFormOpen).toBe(false)
      expect(state.searchQuery).toBe('')
      expect(state.sortOrder).toBe('asc')
      expect(state.sortBy).toBe('display_name')
      expect(state.page).toBe(1)
      expect(state.pageSize).toBe(50)
    })
  })

  describe('pagination and sorting', () => {
    it('resets page when search query changes', () => {
      let state = reducer(undefined, setPage(3))
      state = reducer(state, setSearchQuery('alice'))
      expect(state.searchQuery).toBe('alice')
      expect(state.page).toBe(1)
    })

    it('updates page, page size, and sort field', () => {
      let state = reducer(undefined, setPage(2))
      expect(state.page).toBe(2)
      state = reducer(state, setPageSize(25))
      expect(state.pageSize).toBe(25)
      expect(state.page).toBe(1)
      state = reducer(state, setSortBy('last_name'))
      expect(state.sortBy).toBe('last_name')
      expect(state.page).toBe(1)
    })

    it('resets page when sort order toggles', () => {
      let state = reducer(undefined, setPage(4))
      state = reducer(state, toggleSortOrder())
      expect(state.sortOrder).toBe('desc')
      expect(state.page).toBe(1)
    })
  })

  describe('setSearchQuery', () => {
    it('updates search query', () => {
      const state = reducer(undefined, setSearchQuery('alice'))
      expect(state.searchQuery).toBe('alice')
    })
  })

  describe('toggleSortOrder', () => {
    it('toggles between asc and desc', () => {
      let state = reducer(undefined, toggleSortOrder())
      expect(state.sortOrder).toBe('desc')
      state = reducer(state, toggleSortOrder())
      expect(state.sortOrder).toBe('asc')
    })
  })

  describe('form actions', () => {
    it('openCreateForm opens form with optional prefill', () => {
      const state = reducer(
        undefined,
        openCreateForm({
          bookId: 'work',
          prefill: { firstName: 'Alice', emails: ['alice@example.com'] },
        })
      )
      expect(state.isFormOpen).toBe(true)
      expect(state.formBookId).toBe('work')
      expect(state.prefillContact?.firstName).toBe('Alice')
      expect(state.openContactAfterCreate).toBe(true)
    })

    it('openCreateForm can stay on the current page after creation', () => {
      let state = reducer(
        undefined,
        openCreateForm({ bookId: 'work', openContactAfterCreate: false })
      )
      expect(state.openContactAfterCreate).toBe(false)

      state = reducer(state, closeForm())
      expect(state.openContactAfterCreate).toBe(true)
    })

    it('openEditForm sets editing contact', () => {
      const state = reducer(
        undefined,
        openEditForm({ contactId: 'c-1', bookId: 'work' })
      )
      expect(state.isFormOpen).toBe(true)
      expect(state.editingContactId).toBe('c-1')
      expect(state.formBookId).toBe('work')
    })

    it('closeForm resets form state', () => {
      let state = reducer(
        undefined,
        openEditForm({ contactId: 'c-1', bookId: 'work' })
      )
      state = reducer(state, closeForm())
      expect(state.isFormOpen).toBe(false)
      expect(state.editingContactId).toBeNull()
      expect(state.prefillContact).toBeNull()
    })
  })

  describe('distribution list form actions', () => {
    it('openCreateListForm opens list form with members', () => {
      const state = reducer(
        undefined,
        openCreateListForm({
          bookId: 'work',
          members: [{ email: 'a@example.com', displayName: 'Alice' }],
        })
      )
      expect(state.isListFormOpen).toBe(true)
      expect(state.prefillListMembers).toHaveLength(1)
    })

    it('openEditListForm sets editing list id', () => {
      const state = reducer(
        undefined,
        openEditListForm({ listId: 'list-1', bookId: 'work' })
      )
      expect(state.isListFormOpen).toBe(true)
      expect(state.editingListId).toBe('list-1')
    })

    it('closeListForm resets list form state', () => {
      let state = reducer(
        undefined,
        openEditListForm({ listId: 'list-1', bookId: 'work' })
      )
      state = reducer(state, closeListForm())
      expect(state.isListFormOpen).toBe(false)
      expect(state.editingListId).toBeNull()
    })
  })

  describe('book rights', () => {
    const rights = {
      can_view: true,
      can_create_objects: false,
      can_edit_objects: true,
      can_erase_objects: false,
    }

    it('starts without any known rights', () => {
      const state = reducer(undefined, { type: '@@INIT' })
      expect(state.rightsByBook).toEqual({})
    })

    it('stores rights per book', () => {
      let state = reducer(undefined, setBookRights({ bookId: 'a', rights }))
      state = reducer(
        state,
        setBookRights({
          bookId: 'b',
          rights: { ...rights, can_erase_objects: true },
        })
      )
      expect(state.rightsByBook.a).toEqual(rights)
      expect(state.rightsByBook.b.can_erase_objects).toBe(true)
    })

    it('removes the entry when a reload carries no rights', () => {
      let state = reducer(undefined, setBookRights({ bookId: 'a', rights }))
      state = reducer(state, setBookRights({ bookId: 'a' }))
      expect(state.rightsByBook).toEqual({})
    })

    it('selects the rights of a book', () => {
      const state = reducer(undefined, setBookRights({ bookId: 'a', rights }))
      expect(selectBookRights({ addressBooksUi: state }, 'a')).toEqual(rights)
      expect(selectBookRights({ addressBooksUi: state }, 'zzz')).toBeUndefined()
      expect(selectBookRights({ addressBooksUi: state }, null)).toBeUndefined()
    })
  })
})

describe('label filter', () => {
  const onPage = (page: number) =>
    reducer(reducer(undefined, { type: '@@INIT' }), setPage(page))

  it('starts empty', () => {
    expect(reducer(undefined, { type: '@@INIT' }).labelFilter).toEqual([])
  })

  it('checks and unchecks a label, back to the first page', () => {
    let state = reducer(onPage(3), toggleLabelFilter('CONTACT_FRIEND'))
    expect(state.labelFilter).toEqual(['CONTACT_FRIEND'])
    expect(state.page).toBe(1)
    state = reducer(state, toggleLabelFilter('Perso'))
    expect(state.labelFilter).toEqual(['CONTACT_FRIEND', 'Perso'])
    state = reducer(state, toggleLabelFilter('CONTACT_FRIEND'))
    expect(state.labelFilter).toEqual(['Perso'])
  })

  it('clears every label', () => {
    const state = reducer(
      reducer(onPage(2), toggleLabelFilter('Perso')),
      clearLabelFilter()
    )
    expect(state.labelFilter).toEqual([])
    expect(state.page).toBe(1)
  })

  it('drops the labels removed from the preferences, compared without case', () => {
    let state = reducer(undefined, toggleLabelFilter('Perso'))
    state = reducer(state, toggleLabelFilter('Gone'))
    state = reducer(state, setPage(4))
    state = reducer(state, retainLabelFilter(['PERSO', 'CONTACT_VIP']))
    expect(state.labelFilter).toEqual(['Perso'])
    expect(state.page).toBe(1)
  })

  it('keeps the state as is when every label still exists', () => {
    const state = reducer(
      reducer(undefined, toggleLabelFilter('Perso')),
      setPage(2)
    )
    expect(reducer(state, retainLabelFilter(['Perso']))).toBe(state)
  })
})

describe('label filter', () => {
  const onPage3 = () => reducer(undefined, setPage(3))

  it('starts empty', () => {
    expect(reducer(undefined, { type: '@@INIT' }).labelFilter).toEqual([])
  })

  it('checks and unchecks a label, back to the first page', () => {
    let state = reducer(onPage3(), toggleLabelFilter('CONTACT_FRIEND'))
    expect(state.labelFilter).toEqual(['CONTACT_FRIEND'])
    expect(state.page).toBe(1)
    state = reducer(state, toggleLabelFilter('Perso'))
    expect(state.labelFilter).toEqual(['CONTACT_FRIEND', 'Perso'])
    state = reducer(state, toggleLabelFilter('CONTACT_FRIEND'))
    expect(state.labelFilter).toEqual(['Perso'])
  })

  it('clears every label', () => {
    let state = reducer(undefined, toggleLabelFilter('Perso'))
    state = reducer(reducer(state, setPage(2)), clearLabelFilter())
    expect(state.labelFilter).toEqual([])
    expect(state.page).toBe(1)
  })

  it('drops the labels removed from the preferences (without case)', () => {
    let state = reducer(undefined, toggleLabelFilter('perso'))
    state = reducer(state, toggleLabelFilter('Gone'))
    state = reducer(reducer(state, setPage(2)), retainLabelFilter(['Perso']))
    expect(state.labelFilter).toEqual(['perso'])
    expect(state.page).toBe(1)
  })

  it('keeps the state when every label still exists', () => {
    const state = reducer(
      reducer(undefined, toggleLabelFilter('Perso')),
      setPage(2)
    )
    expect(reducer(state, retainLabelFilter(['Perso']))).toBe(state)
  })
})
