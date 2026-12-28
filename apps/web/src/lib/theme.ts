export type AppThemeId = 'emerald' | 'violet' | 'copper'

export type ThemeOption = {
  id: AppThemeId
  label: string
  tagline: string
  primary: string
  accent: string
  rail: string
}

export const THEME_OPTIONS: ThemeOption[] = [
  {
    id: 'emerald',
    label: 'Forest Emerald',
    tagline: 'Deep pine + mint + warm ivory',
    primary: '#0f6b56',
    accent: '#34d399',
    rail: '#0d1c18'
  },
  {
    id: 'violet',
    label: 'Royal Violet',
    tagline: 'Obsidian plum + soft pearl',
    primary: '#6d28d9',
    accent: '#a78bfa',
    rail: '#141122'
  },
  {
    id: 'copper',
    label: 'Burnished Copper',
    tagline: 'Graphite + warm gold',
    primary: '#c2590c',
    accent: '#fbbf24',
    rail: '#181716'
  }
]

const GLOBAL_THEME_KEY = 'transportos-theme'

function userKey(email: string) {
  return `transportos-theme:${email.trim().toLowerCase()}`
}

export function isValidTheme(value: string | null | undefined): value is AppThemeId {
  return value === 'emerald' || value === 'violet' || value === 'copper'
}

export function applyTheme(theme: AppThemeId) {
  document.documentElement.dataset.theme = theme
}

export function getThemeForUser(email?: string | null): AppThemeId {
  if (email) {
    const saved = localStorage.getItem(userKey(email))
    if (isValidTheme(saved)) return saved
  }
  const fallback = localStorage.getItem(GLOBAL_THEME_KEY)
  return isValidTheme(fallback) ? fallback : 'emerald'
}

export function setThemeForUser(theme: AppThemeId, email?: string | null) {
  localStorage.setItem(GLOBAL_THEME_KEY, theme)
  if (email && email.trim()) {
    localStorage.setItem(userKey(email), theme)
  }
  applyTheme(theme)
}
