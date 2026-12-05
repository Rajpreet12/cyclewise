export type ThemePreference = 'light' | 'dark' | 'system'

const KEY = 'health-app:theme'

export function getThemePreference(): ThemePreference {
  const raw = localStorage.getItem(KEY)
  return raw === 'light' || raw === 'dark' ? raw : 'system'
}

export function applyTheme(pref: ThemePreference) {
  const root = document.documentElement
  root.classList.remove('light', 'dark')
  if (pref === 'system') {
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches
    root.classList.add(prefersDark ? 'dark' : 'light')
  } else {
    root.classList.add(pref)
  }
}

export function setThemePreference(pref: ThemePreference) {
  if (pref === 'system') {
    localStorage.removeItem(KEY)
  } else {
    localStorage.setItem(KEY, pref)
  }
  applyTheme(pref)
}

export function initTheme() {
  applyTheme(getThemePreference())
}
