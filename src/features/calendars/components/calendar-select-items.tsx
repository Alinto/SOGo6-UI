import { SelectItem } from '@/components/ui/select'
import {
  DEFAULT_CALENDAR_COLOR,
  type Calendar,
} from '@/features/calendars/calendars-types'

/** Options of a calendar select: color dot and name. */
export function CalendarSelectItems({ calendars }: { calendars: Calendar[] }) {
  return calendars.map((calendar) => {
    const key = calendar.key ?? calendar.id
    if (!key) return null
    return (
      <SelectItem key={key} value={key}>
        <span className="flex items-center gap-2">
          <span
            aria-hidden="true"
            className="size-3 shrink-0 rounded-full"
            style={{
              backgroundColor: calendar.color ?? DEFAULT_CALENDAR_COLOR,
            }}
          />
          {calendar.name}
        </span>
      </SelectItem>
    )
  })
}
