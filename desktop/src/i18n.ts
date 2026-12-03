const fr = {
  open: 'Ouvrir SOGo',
  newMessage: 'Nouveau message',
  setDefaultMailClient: 'Définir comme client mail par défaut',
  changeServer: 'Changer de serveur…',
  quit: 'Quitter',
  tooltip: 'SOGo',
  tooltipUnread: (n: number) => `SOGo : ${n} non lu${n > 1 ? 's' : ''}`,
  newMailTitle: 'SOGo',
  newMailBody: (n: number) =>
    n > 1 ? `${n} nouveaux messages` : '1 nouveau message',
  hardwareAcceleration: 'Accélération matérielle',
  restartMessage: 'Le changement sera appliqué au prochain démarrage de SOGo.',
  restartNow: 'Redémarrer maintenant',
  later: 'Plus tard',
}

type Strings = typeof fr

const en: Strings = {
  open: 'Open SOGo',
  newMessage: 'New message',
  setDefaultMailClient: 'Set as default mail client',
  changeServer: 'Change server…',
  quit: 'Quit',
  tooltip: 'SOGo',
  tooltipUnread: (n: number) => `SOGo: ${n} unread`,
  newMailTitle: 'SOGo',
  newMailBody: (n: number) => (n > 1 ? `${n} new messages` : '1 new message'),
  hardwareAcceleration: 'Hardware acceleration',
  restartMessage: 'The change applies the next time SOGo starts.',
  restartNow: 'Restart now',
  later: 'Later',
}

/** Shell strings in the OS locale (the web UI keeps its own language). */
export function stringsFor(locale: string): Strings {
  return locale.toLowerCase().startsWith('fr') ? fr : en
}
