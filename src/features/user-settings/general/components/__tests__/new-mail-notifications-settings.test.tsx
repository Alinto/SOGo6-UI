import { getNewMailNotificationPreferences } from '@/features/mails/utils/new-mail-notification-preferences'
import NewMailNotificationsSettings from '@/features/user-settings/general/components/new-mail-notifications-settings'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

jest.mock('next-intl', () => ({
  useTranslations: () => (key: string) => key,
}))

const requestPermission = jest.fn()

function setPermission(permission: NotificationPermission | null) {
  if (permission === null) {
    delete (window as { Notification?: unknown }).Notification
    return
  }
  Object.defineProperty(window, 'Notification', {
    value: { permission, requestPermission },
    configurable: true,
    writable: true,
  })
}

const hideSwitch = () =>
  screen.getByRole('switch', {
    name: 'mail_notifications.hide_content.string',
  })

beforeEach(() => {
  window.localStorage.clear()
  requestPermission.mockReset()
})

describe('NewMailNotificationsSettings', () => {
  it('asks the browser for the permission', async () => {
    setPermission('default')
    requestPermission.mockResolvedValue('granted')
    render(<NewMailNotificationsSettings />)

    await userEvent.click(
      screen.getByRole('button', { name: 'mail_notifications.allow.string' })
    )

    expect(requestPermission).toHaveBeenCalled()
    await waitFor(() =>
      expect(
        screen.getByText('mail_notifications.allowed.string')
      ).toBeInTheDocument()
    )
  })

  it('saves the choice to hide the content on this device', async () => {
    setPermission('granted')
    render(<NewMailNotificationsSettings />)

    expect(hideSwitch()).not.toBeChecked()
    await userEvent.click(hideSwitch())
    expect(hideSwitch()).toBeChecked()
    expect(getNewMailNotificationPreferences().hideContent).toBe(true)
  })

  it('explains a blocked permission', () => {
    setPermission('denied')
    render(<NewMailNotificationsSettings />)
    expect(
      screen.getByText('mail_notifications.blocked.string')
    ).toBeInTheDocument()
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })

  it('explains a browser without notifications', () => {
    setPermission(null)
    render(<NewMailNotificationsSettings />)
    expect(hideSwitch()).toBeDisabled()
    expect(
      screen.getByText('mail_notifications.unsupported.string')
    ).toBeInTheDocument()
  })
})
