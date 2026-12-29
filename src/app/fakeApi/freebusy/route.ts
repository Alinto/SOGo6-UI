import { NextResponse } from 'next/server'

function fmtCompactUtc(d: Date): string {
  return d
    .toISOString()
    .replace(/[-:]/g, '')
    .replace(/\.\d{3}Z$/, 'Z')
}

/** `base` = UTC midnight of a calendar day; sets wall-clock time in UTC. */
function makeHour(base: Date, hour: number, minute = 0): Date {
  const d = new Date(base)
  d.setUTCHours(hour, minute, 0, 0)
  return d
}

export async function POST(request: Request) {
  const body = await request.json()
  const { target_uids } = body as {
    target_uids: string[]
    start?: string
    end?: string
    start_date_time?: string
    end_date_time?: string
  }
  const start = body.start_date_time ?? body.start
  const end = body.end_date_time ?? body.end

  if (
    !start ||
    !end ||
    !Array.isArray(target_uids) ||
    target_uids.length === 0
  ) {
    return NextResponse.json(
      {
        data: null,
        error_code: 'INVALID_REQUEST',
        error_msg:
          'target_uids, start_date_time and end_date_time are required',
      },
      { status: 400 }
    )
  }

  await new Promise((resolve) => setTimeout(resolve, 600))

  const rangeStart = new Date(start)
  const rangeEnd = new Date(end)

  if (Number.isNaN(rangeStart.getTime()) || Number.isNaN(rangeEnd.getTime())) {
    return NextResponse.json(
      {
        data: null,
        error_code: 'INVALID_REQUEST',
        error_msg: 'Invalid start_date_time or end_date_time',
      },
      { status: 400 }
    )
  }
  type Period = {
    start: string
    end: string
    type: string
    title: string | null
  }
  /** Hours taken by the 1st, 2nd and other attendees, on odd and even days. */
  const patterns: [number, number, string][][][] = [
    [
      [
        [9, 11.5, 'busy'],
        [14, 16, 'tentative'],
      ],
      [[16, 18, 'busy']],
    ],
    [
      [
        [10, 13, 'busy'],
        [15, 17.5, 'busy'],
      ],
      [[13, 14, 'busy']],
    ],
    [
      [
        [8.5, 10, 'tentative'],
        [13, 14, 'busy'],
      ],
      [[9, 12, 'busy']],
    ],
  ]

  const attendees: Record<string, { periods: Period[] }> = {}
  target_uids.forEach((uid, index) => {
    const pattern = patterns[Math.min(index, patterns.length - 1)]
    const periods: Period[] = []
    const day = new Date(rangeStart)
    day.setUTCHours(0, 0, 0, 0)
    for (; day < rangeEnd; day.setUTCDate(day.getUTCDate() + 1)) {
      if (day.getUTCDay() === 0 || day.getUTCDay() === 6) continue
      for (const [from, to, type] of pattern[(day.getUTCDate() + 1) % 2]) {
        periods.push({
          start: fmtCompactUtc(makeHour(day, 0, from * 60)),
          end: fmtCompactUtc(makeHour(day, 0, to * 60)),
          type,
          title: null,
        })
      }
    }
    attendees[uid] = { periods }
  })

  return NextResponse.json({
    data: {
      start: fmtCompactUtc(rangeStart),
      end: fmtCompactUtc(rangeEnd),
      attendees,
      is_available: false,
    },
    error_code: null,
    error_msg: null,
  })
}
