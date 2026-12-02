'use client'
import { FIRST_MODULES } from '@/features/user-settings/store/user-preferences-api-types'
import { z, ZodObject, ZodType } from 'zod'
import { GeneralSettings } from '../../store/user-preferences-types'

type GeneralSettingsSchema = ZodObject<{
  [K in keyof Partial<GeneralSettings>]: K extends keyof GeneralSettings
    ? ZodType<GeneralSettings[K]>
    : never
}>

const schema = z.object({
  language: z.string(),
  timezone: z.string(),
  shortDateStyle: z.string(),
  longDateStyle: z.string(),
  timeStyle: z.string(),
  defaultView: z.enum(FIRST_MODULES),
  enableNotifications: z.boolean(),
  avatarEnabled: z.boolean(),
}) satisfies GeneralSettingsSchema

export { schema }
