'use client'

import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { useNewMailNotificationPreferences } from '@/features/mails/hooks/use-new-mail-notification-preferences'
import { setNewMailNotificationPreferences } from '@/features/mails/utils/new-mail-notification-preferences'
import { useTranslations } from 'next-intl'
import { memo, useState } from 'react'

type Permission = NotificationPermission | 'unsupported'

function readPermission(): Permission {
  return typeof window !== 'undefined' && 'Notification' in window
    ? Notification.permission
    : 'unsupported'
}

/**
 * Device side of new mail notifications (see NewMailNotifications): the
 * browser permission, which needs a user gesture, and hiding the content.
 * Turning notifications on is the "Enable Notifications" preference.
 */
function NewMailNotificationsSettings() {
  const t = useTranslations('US_GENERAL')
  const { hideContent } = useNewMailNotificationPreferences()
  // The logged-in tree only renders in the browser, where the API exists.
  const [permission, setPermission] = useState<Permission>(readPermission)

  const requestPermission = async () => {
    setPermission(await Notification.requestPermission())
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">
          {t('mail_notifications.title.string')}
        </CardTitle>
        <CardDescription>
          {t('mail_notifications.description.string')}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div role="status">
          {permission === 'default' && (
            <Button
              type="button"
              variant="outline"
              onClick={() => void requestPermission()}
            >
              {t('mail_notifications.allow.string')}
            </Button>
          )}
          {permission === 'granted' && (
            <p className="text-muted-foreground text-sm">
              {t('mail_notifications.allowed.string')}
            </p>
          )}
          {permission === 'denied' && (
            <p className="text-destructive text-sm">
              {t('mail_notifications.blocked.string')}
            </p>
          )}
          {permission === 'unsupported' && (
            <p className="text-muted-foreground text-sm">
              {t('mail_notifications.unsupported.string')}
            </p>
          )}
        </div>
        <div className="flex items-center justify-between gap-4">
          <div className="space-y-1">
            <Label htmlFor="new-mail-notifications-hide-content">
              {t('mail_notifications.hide_content.string')}
            </Label>
            <p
              id="new-mail-notifications-hide-content-description"
              className="text-muted-foreground text-sm"
            >
              {t('mail_notifications.hide_content_description.string')}
            </p>
          </div>
          <Switch
            id="new-mail-notifications-hide-content"
            aria-describedby="new-mail-notifications-hide-content-description"
            checked={hideContent}
            disabled={permission === 'unsupported'}
            onCheckedChange={(checked) =>
              setNewMailNotificationPreferences({ hideContent: checked })
            }
          />
        </div>
      </CardContent>
    </Card>
  )
}

export default memo(NewMailNotificationsSettings)
