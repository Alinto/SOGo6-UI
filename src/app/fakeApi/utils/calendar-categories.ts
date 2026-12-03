// Built-in calendar categories, same as the server default (SOGO_U_CALENDAR_CATEGORIES).
// The name is a translation key: USER_SETTINGS calendars labels.<name>.
const BUILT_IN_COLORS: Record<string, string> = {
  CAL_CUSTOMER: '#f8d800',
  CAL_CALLS: '#0396ff',
  CAL_FAVORITES: '#ea5455',
  CAL_MEETING: '#7367f0',
  CAL_IDEAS: '#32ccbc',
  CAL_MISCELLANEOUS: '#f6416c',
  CAL_BIRTHDAY: '#28c76f',
  CAL_ANNIVERSARY: '#9f44d3',
  CAL_VACATION: '#623aa2',
  CAL_TRAVEL: '#f55555',
  CAL_PROJECTS: '#8c1bab',
  CAL_SUPPLIERS: '#9708cc',
  CAL_GIFTS: '#736efe',
  CAL_CLIENTS: '#e96d71',
  CAL_ISSUES: '#3677ff',
  CAL_BUSINESS: '#fa016d',
  CAL_HOLIDAYS: '#0e197d',
  CAL_PERSONAL: '#de4313',
  CAL_STATUS: '#002661',
  CAL_COMPETITION: '#6018dc',
  CAL_FOLLOW_UP: '#d939cd',
  CAL_PUBLIC_HOLIDAY: '#e80505',
}

export const DEFAULT_CALENDAR_CATEGORIES = Object.entries(BUILT_IN_COLORS).map(
  ([name, color]) => ({ name, color, is_default: true })
)
