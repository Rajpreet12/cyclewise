import { useState } from 'react'
import { getThemePreference, setThemePreference, type ThemePreference } from '../lib/theme'

function resolvedIsDark(pref: ThemePreference): boolean {
  if (pref === 'dark') return true
  if (pref === 'light') return false
  return window.matchMedia('(prefers-color-scheme: dark)').matches
}

export default function ThemeToggle() {
  const [pref, setPref] = useState<ThemePreference>(() => getThemePreference())
  const isDark = resolvedIsDark(pref)

  const toggle = () => {
    const next: ThemePreference = isDark ? 'light' : 'dark'
    setThemePreference(next)
    setPref(next)
  }

  return (
    <button
      onClick={toggle}
      title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      className="flex h-8 w-8 items-center justify-center rounded-lg text-lg text-slate-500 transition hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
    >
      {isDark ? '🌙' : '🌞'}
    </button>
  )
}
