import { createSlice, PayloadAction } from '@reduxjs/toolkit'

export type MailLayoutMode = 'full' | 'split'
/** comfortable: taller rows with the message preview; compact: one line. */
export type MailListDensity = 'comfortable' | 'compact'

export const MAIL_LAYOUT_STORAGE_KEY = 'sogo_mail_layout'
export const MAIL_DENSITY_STORAGE_KEY = 'sogo_mail_density'

interface MailLayoutState {
  mode: MailLayoutMode
  density: MailListDensity
  selectedMailIds: string[]
}

const initialState: MailLayoutState = {
  mode: 'full',
  density: 'comfortable',
  selectedMailIds: [],
}

function saveToStorage(key: string, value: string) {
  if (typeof window === 'undefined') return
  try {
    localStorage.setItem(key, value)
  } catch {
    // ignore write errors
  }
}

const mailLayoutSlice = createSlice({
  name: 'mailLayout',
  initialState,
  reducers: {
    setMailLayout(state, action: PayloadAction<MailLayoutMode>) {
      state.mode = action.payload
      saveToStorage(MAIL_LAYOUT_STORAGE_KEY, action.payload)
    },
    setMailDensity(state, action: PayloadAction<MailListDensity>) {
      state.density = action.payload
      saveToStorage(MAIL_DENSITY_STORAGE_KEY, action.payload)
    },
    /** Applies the choices saved in this browser, once mounted (reading the
     *  storage in the initial state would break the server rendering). */
    restoreMailLayoutPreferences(
      state,
      action: PayloadAction<{
        mode?: MailLayoutMode
        density?: MailListDensity
      }>
    ) {
      if (action.payload.mode) state.mode = action.payload.mode
      if (action.payload.density) state.density = action.payload.density
    },
    setSelectedMails(state, action: PayloadAction<string[]>) {
      state.selectedMailIds = action.payload
    },
    clearSelectedMails(state) {
      state.selectedMailIds = []
    },
  },
})

export const {
  setMailLayout,
  setMailDensity,
  restoreMailLayoutPreferences,
  setSelectedMails,
  clearSelectedMails,
} = mailLayoutSlice.actions
export default mailLayoutSlice.reducer
