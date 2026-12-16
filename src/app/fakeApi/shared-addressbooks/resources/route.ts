import { paginationHeaders } from '@/app/fakeApi/utils/shared-owners'
import { NextRequest, NextResponse } from 'next/server'

const RESOURCES = [
  {
    us_uid: 'ldap_ex',
    uid: 'room-a',
    name: 'Room A',
    email: 'room-a@example.org',
    description: '2nd floor, 12 seats',
    kind: 'location',
    max_bookings: 1,
  },
  {
    us_uid: 'ldap_ex',
    uid: 'room-b',
    name: 'Room B',
    email: 'room-b@example.org',
    description: 'Ground floor, 40 seats',
    kind: 'location',
    max_bookings: -1,
  },
  {
    us_uid: 'ldap_ex',
    uid: 'projector',
    name: 'Projector',
    email: 'projector@example.org',
    description: '',
    kind: 'equipment',
    max_bookings: 0,
  },
]

/**
 * GET /fakeApi/shared-addressbooks/resources?page=&page_size=&search=
 * Paginated resources (rooms, equipment...) that can be invited to an event;
 * `search` matches the uid, name or address. Totals are in `X-Pagination`.
 */
export async function GET(req: NextRequest) {
  const params = req.nextUrl.searchParams
  const search = params.get('search')?.trim().toLowerCase() ?? ''
  const page = Math.max(1, Number(params.get('page')) || 1)
  const pageSize = Math.max(1, Number(params.get('page_size')) || 20)
  const matching = RESOURCES.filter(
    (resource) =>
      !search ||
      [resource.uid, resource.name, resource.email].some((value) =>
        value.toLowerCase().includes(search)
      )
  )
  const resources = matching.slice((page - 1) * pageSize, page * pageSize)
  return NextResponse.json(
    { data: { resources }, error_code: 'S000000', error_msg: 'No Error' },
    {
      headers: paginationHeaders({
        total: matching.length,
        total_pages: Math.ceil(matching.length / pageSize),
        first_page: 1,
        last_page: Math.max(1, Math.ceil(matching.length / pageSize)),
        page,
      }),
    }
  )
}
