/** The Android app around these pages. Undefined in an ordinary browser. */
type Phone = {
  load: () => string
  loadBefore: () => string
  keep: () => void
  store: (text: string) => boolean
  share: (name: string, text: string) => void
  save: (name: string, text: string) => void
  plan: (save: boolean) => void
  awake: (on: boolean) => void
  buzz: () => void
  theme: (dark: boolean) => void
  hasHealth: () => boolean
  healthRead: () => void
  healthAsk: () => void
  healthSettings: () => void
}

/** on: shares now. off: could share, but is not allowed to. cannot: never shares this. */
type Sharing = "on" | "off" | "cannot" | "missing"
/** What Health Connect told us. Days without numbers are left out. */
export type HealthNews = {
  steps: boolean
  food: boolean
  samsung: Sharing
  healthify: Sharing
  failed?: boolean
  days: Record<string, { steps?: number; kcal?: number }>
}

declare global {
  interface Window {
    Phone?: Phone
    phoneBack?: () => boolean
    phoneHealth?: (news: HealthNews) => void
  }
}

export const phone = window.Phone

/** The phone's back button closes an open panel before it changes the screen. */
window.phoneBack = () => {
  const open = document.querySelector(
    "[role=dialog][data-state=open], [role=alertdialog][data-state=open]"
  )
  if (!open) return false
  open.dispatchEvent(
    new KeyboardEvent("keydown", { key: "Escape", bubbles: true })
  )
  return true
}
