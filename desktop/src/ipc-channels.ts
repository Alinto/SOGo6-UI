/** IPC channel names shared by the main process and the preloads. */
export const IPC = {
  setUnreadCount: 'desktop:set-unread-count',
  notifyNewMail: 'desktop:notify-new-mail',
  focusWindow: 'desktop:focus-window',
  openMailto: 'desktop:open-mailto',
  mailtoReady: 'desktop:mailto-ready',
  setupSubmit: 'setup:submit',
  setupInfo: 'setup:info',
  setupRetry: 'setup:retry',
} as const
