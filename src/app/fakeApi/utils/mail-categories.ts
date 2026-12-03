// Built-in mail labels, same as the server default (SOGO_U_MAIL_CATEGORIES).
// The name is the IMAP keyword set on mails, and a translation key:
// US_MAIL_CATEGORY_LABELS labels.<name>.
const BUILT_IN_COLORS: Record<string, string> = {
  $label1: '#ff0000',
  $label2: '#ff9900',
  $label3: '#009900',
  $label4: '#3333ff',
  $label5: '#993399',
}

export const DEFAULT_MAIL_CATEGORIES = Object.entries(BUILT_IN_COLORS).map(
  ([name, color]) => ({ name, color, is_default: true, label: '' })
)
