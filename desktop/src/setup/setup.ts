/**
 * Script of the local "server address" page. Plain browser script (no
 * import/export): it only talks to the main process through `window.sogoSetup`.
 */

interface SogoSetupApi {
  info(): Promise<{
    locale: string
    serverUrl: string | null
    error: string | null
  }>
  submit(url: string): Promise<{ ok: boolean; error?: string }>
  retry(): Promise<boolean>
}

;(() => {
  const api = (window as unknown as { sogoSetup: SogoSetupApi }).sogoSetup

  const texts = {
    fr: {
      title: 'Bienvenue dans SOGo',
      intro: "Indiquez l'adresse du webmail SOGo de votre organisation.",
      label: 'Adresse du serveur',
      submit: 'Continuer',
      checking: 'Vérification…',
      offlineTitle: 'Hors connexion',
      offlineIntro:
        'Cet ordinateur n’est pas connecté à Internet. SOGo s’ouvrira dès que la connexion reviendra.',
      retry: 'Réessayer',
      change: 'Changer de serveur',
      errors: {
        empty: "Saisissez l'adresse du serveur.",
        invalid: "Cette adresse n'est pas valide.",
        insecure: 'Seules les adresses https sont acceptées.',
        unreachable:
          'Le serveur ne répond pas. Vérifiez l’adresse et votre connexion.',
        not_sogo: 'Cette adresse ne correspond pas à un webmail SOGo.',
      } as Record<string, string>,
    },
    en: {
      title: 'Welcome to SOGo',
      intro: "Enter the address of your organization's SOGo webmail.",
      label: 'Server address',
      submit: 'Continue',
      checking: 'Checking…',
      offlineTitle: 'You are offline',
      offlineIntro:
        'This computer is not connected to the Internet. SOGo will open as soon as the connection is back.',
      retry: 'Try again',
      change: 'Change server',
      errors: {
        empty: 'Enter the server address.',
        invalid: 'This address is not valid.',
        insecure: 'Only https addresses are accepted.',
        unreachable:
          'The server does not respond. Check the address and your connection.',
        not_sogo: 'This address is not a SOGo webmail.',
      } as Record<string, string>,
    },
  }

  const byId = <T extends HTMLElement>(id: string) =>
    document.getElementById(id) as T

  const form = byId<HTMLFormElement>('form')
  const input = byId<HTMLInputElement>('url')
  const error = byId<HTMLParagraphElement>('error')
  const submit = byId<HTMLButtonElement>('submit')
  const offlineActions = byId<HTMLDivElement>('offline-actions')
  const retry = byId<HTMLButtonElement>('retry')
  const change = byId<HTMLButtonElement>('change')

  let t = texts.en

  const showError = (code: string | null | undefined) => {
    if (!code) {
      error.hidden = true
      error.textContent = ''
      input.removeAttribute('aria-invalid')
      return
    }
    error.textContent = t.errors[code] ?? t.errors.invalid
    error.hidden = false
    input.setAttribute('aria-invalid', 'true')
  }

  void api.info().then(({ locale, serverUrl, error: initialError }) => {
    const fr = locale.toLowerCase().startsWith('fr')
    t = fr ? texts.fr : texts.en
    document.documentElement.lang = fr ? 'fr' : 'en'
    byId('title').textContent = t.title
    byId('intro').textContent = t.intro
    byId('label').textContent = t.label
    submit.textContent = t.submit
    if (serverUrl) input.value = serverUrl
    retry.textContent = t.retry
    change.textContent = t.change
    if (initialError === 'offline') {
      showOffline()
      return
    }
    showError(initialError)
    input.focus()
  })

  const retryWhenOnline = () => void api.retry()

  // Offline start: no form, just "try again" (also on its own when the
  // connection is back) and a way to change the server anyway.
  const showOffline = () => {
    byId('title').textContent = t.offlineTitle
    byId('intro').textContent = t.offlineIntro
    form.hidden = true
    offlineActions.hidden = false
    window.addEventListener('online', retryWhenOnline, { once: true })
    retry.focus()
  }

  retry.addEventListener('click', () => void api.retry())

  change.addEventListener('click', () => {
    // The user is typing another address: do not reload behind them.
    window.removeEventListener('online', retryWhenOnline)
    byId('title').textContent = t.title
    byId('intro').textContent = t.intro
    offlineActions.hidden = true
    form.hidden = false
    input.focus()
  })

  form.addEventListener('submit', (event) => {
    event.preventDefault()
    showError(null)
    submit.disabled = true
    submit.textContent = t.checking
    void api
      .submit(input.value)
      .then((result) => {
        if (!result.ok) showError(result.error)
      })
      .catch(() => showError('unreachable'))
      .finally(() => {
        submit.disabled = false
        submit.textContent = t.submit
      })
  })
})()
