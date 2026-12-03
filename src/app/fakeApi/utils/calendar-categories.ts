// Built-in calendar categories, same as the server default (SOGO_U_CALENDAR_CATEGORIES).
// The name is a translation key: USER_SETTINGS calendars labels.<name>.
const BUILT_IN_COLORS: Record<string, string> = {
  Customer: '#f8d800',
  Calls: '#0396ff',
  Favorites: '#ea5455',
  Meeting: '#7367f0',
  Ideas: '#32ccbc',
  Miscellaneous: '#f6416c',
  Birthday: '#28c76f',
  Anniversary: '#9f44d3',
  Vacation: '#623aa2',
  Travel: '#f55555',
  Projects: '#8c1bab',
  Suppliers: '#9708cc',
  Gifts: '#736efe',
  Clients: '#e96d71',
  Issues: '#3677ff',
  Business: '#fa016d',
  Holidays: '#0e197d',
  Personal: '#de4313',
  Status: '#002661',
  Competition: '#6018dc',
  FollowUp: '#d939cd',
  PublicHoliday: '#e80505',
}

export const DEFAULT_CALENDAR_CATEGORIES = Object.entries(BUILT_IN_COLORS).map(
  ([name, color]) => ({ name, color, is_default: true })
)
