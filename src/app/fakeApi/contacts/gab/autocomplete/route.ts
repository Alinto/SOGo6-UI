import type { ApiContactSuggestion } from '@/features/address_books/address-books-api-types'
import { NextResponse } from 'next/server'

const DIRECTORY = { key: 'ldap', name: 'Directory' }

const DIRECTORY_USERS: ApiContactSuggestion[] = [
  {
    type: 'contact',
    contact_key: 'jdupont',
    email: 'jean.dupont@sogo.eu',
    name: 'Jean Dupont',
    address_book: DIRECTORY,
  },
  {
    type: 'contact',
    contact_key: 'mleblanc',
    email: 'marie.leblanc@sogo.eu',
    name: 'Marie Leblanc',
    address_book: DIRECTORY,
  },
  {
    type: 'contact',
    contact_key: 'pmartin',
    email: 'pierre.martin@sogo.eu',
    name: 'Pierre Martin',
    address_book: DIRECTORY,
  },
  {
    type: 'contact',
    contact_key: 'srobert',
    email: 'sophie.robert@sogo.eu',
    name: 'Sophie Robert',
    address_book: DIRECTORY,
  },
  // Owners of the fake shared calendars / address books (uid = email), so
  // the subscribe dialogs find them.
  ...(
    [
      ['team-lead@example.com', 'Team Lead'],
      ['admin@example.com', 'Administrator'],
      ['otter-fan@example.org', 'Otter Fan'],
    ] as const
  ).map(
    ([email, name]): ApiContactSuggestion => ({
      type: 'contact',
      contact_key: email,
      email,
      name,
      address_book: DIRECTORY,
    })
  ),
]

/** Resources (rooms, equipment...) of the directory, with their details. */
const DIRECTORY_RESOURCES: ApiContactSuggestion[] = (
  [
    ['room-a', 'Room A', '2nd floor, 12 seats', 'location', 1],
    ['room-b', 'Room B', 'Ground floor, 40 seats', 'location', -1],
    ['projector', 'Projector', '', 'equipment', 0],
  ] as const
).map(
  ([uid, name, description, kind, maxBookings]): ApiContactSuggestion => ({
    type: 'contact',
    contact_key: uid,
    email: `${uid}@example.org`,
    name,
    address_book: DIRECTORY,
    resource: { description, kind, max_bookings: maxBookings },
  })
)

/**
 * GET /fakeApi/contacts/gab/autocomplete?q=&type=
 * Directory entries only (no personal contacts, no distribution lists).
 * `type`: 'user' the users only, 'resource' the resources only (with their
 * `resource` details), omitted both (the resources without details).
 */
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const q = (searchParams.get('q') ?? '').toLowerCase().trim()
  const type = searchParams.get('type')

  await new Promise((r) => setTimeout(r, 200))

  const entries =
    type === 'resource'
      ? DIRECTORY_RESOURCES
      : type === 'user'
        ? DIRECTORY_USERS
        : [
            ...DIRECTORY_USERS,
            ...DIRECTORY_RESOURCES.map(
              ({ resource: _resource, ...rest }) => rest
            ),
          ]
  const suggestions =
    q.length < 2
      ? []
      : entries.filter(
          (entry) =>
            entry.name?.toLowerCase().includes(q) ||
            entry.email?.toLowerCase().includes(q) ||
            entry.contact_key?.toLowerCase().includes(q)
        )

  return NextResponse.json({
    data: { suggestions },
    error_code: null,
    error_msg: null,
  })
}
