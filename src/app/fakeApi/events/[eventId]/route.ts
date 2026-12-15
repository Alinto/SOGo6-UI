import {
  findEventByKey,
  readDelta,
  writeDelta,
} from '@/app/fakeApi/utils/calendar-events-store'
import type { CalendarEvent } from '@/features/calendars/calendars-types'
import { NextRequest, NextResponse } from 'next/server'

/**
 * GET /fakeApi/events/[eventId]
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ eventId: string }> }
) {
  const { eventId } = await params
  const found = findEventByKey(request, eventId)
  if (!found) {
    return NextResponse.json({ error: 'Event not found' }, { status: 404 })
  }
  return NextResponse.json(found.event)
}

/**
 * PATCH /fakeApi/events/[eventId]
 * A `calendar_key` naming another calendar moves the event there under a new
 * key, like the real API (which moves the whole series).
 */
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ eventId: string }> }
) {
  const { eventId } = await params
  const { calendar_key: targetCalendarKey, ...body } = await request.json()

  const found = findEventByKey(request, eventId)
  if (!found) {
    return NextResponse.json({ error: 'Event not found' }, { status: 404 })
  }

  const isMove =
    typeof targetCalendarKey === 'string' &&
    targetCalendarKey !== found.calendarId
  const newId = isMove ? crypto.randomUUID() : eventId
  const calendarId = isMove ? targetCalendarKey : found.calendarId

  const updatedEvent: CalendarEvent = {
    ...found.event,
    ...body,
    id: newId,
    calendar_id: calendarId,
    ...(isMove ? { key: newId, calendar_key: calendarId } : {}),
    updated_at: new Date().toISOString(),
    sequence: (found.event.sequence ?? 0) + 1,
  }

  const delta = readDelta(request)
  if (isMove) {
    delete delta.upserts[eventId]
    if (!delta.deletedIds.includes(eventId)) delta.deletedIds.push(eventId)
  }
  delta.upserts[newId] = updatedEvent

  const response = NextResponse.json(updatedEvent)
  writeDelta(response, delta, request)
  return response
}

/**
 * DELETE /fakeApi/events/[eventId]
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ eventId: string }> }
) {
  const { eventId } = await params

  const found = findEventByKey(request, eventId)
  if (!found) {
    return NextResponse.json({ error: 'Event not found' }, { status: 404 })
  }

  const delta = readDelta(request)
  delete delta.upserts[eventId]
  if (!delta.deletedIds.includes(eventId)) {
    delta.deletedIds.push(eventId)
  }

  const response = NextResponse.json(
    { success: true, deleted_id: eventId },
    { status: 200 }
  )
  writeDelta(response, delta, request)
  return response
}

/**
 * OPTIONS /fakeApi/events/[eventId]
 */
export async function OPTIONS() {
  return NextResponse.json(
    { allow: ['GET', 'PATCH', 'DELETE'] },
    { status: 200 }
  )
}
