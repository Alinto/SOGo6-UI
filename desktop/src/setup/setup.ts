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
    showError(initialError)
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
