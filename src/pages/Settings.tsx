import { useRef, useState } from 'react'
import { clearAllData, exportAllData, getSettings, importAllDataAndSync, saveSettings } from '../lib/storage'
import { decryptJSON, encryptJSON, isEncryptedEnvelope, type EncryptedEnvelope } from '../lib/crypto'
import { getTokens, signOut } from '../lib/auth'
import { cloudSyncEnabled } from '../lib/awsConfig'
import type { Sex } from '../types'

export default function Settings() {
  const [settings, setSettings] = useState(() => getSettings())
  const [message, setMessage] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const tokens = getTokens()

  const updateSex = (sex: Sex) => {
    const next = { ...settings, sex }
    setSettings(next)
    saveSettings(next)
    setMessage('Preferences saved')
    setTimeout(() => setMessage(null), 2000)
  }

  const handleExport = async () => {
    const passphrase = prompt('Set a passphrase to encrypt this backup. You will need it to restore the file — write it down somewhere safe, it cannot be recovered.')
    if (!passphrase) return
    const confirmPassphrase = prompt('Re-enter the passphrase to confirm:')
    if (confirmPassphrase !== passphrase) {
      setMessage('Passphrases did not match — export cancelled')
      setTimeout(() => setMessage(null), 3000)
      return
    }

    const envelope = await encryptJSON(passphrase, exportAllData())
    const blob = new Blob([JSON.stringify(envelope)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `health-data-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    URL.revokeObjectURL(url)
    setMessage('Encrypted backup downloaded')
    setTimeout(() => setMessage(null), 3000)
  }

  const handleImportFile = (file: File) => {
    const reader = new FileReader()
    reader.onload = async () => {
      const raw = String(reader.result)
      try {
        const parsed: unknown = JSON.parse(raw)
        if (isEncryptedEnvelope(parsed)) {
          const passphrase = prompt('Enter the passphrase for this backup:')
          if (!passphrase) return
          let plaintext: string
          try {
            plaintext = await decryptJSON(passphrase, parsed as EncryptedEnvelope)
          } catch {
            setMessage('Incorrect passphrase — could not decrypt backup')
            setTimeout(() => setMessage(null), 4000)
            return
          }
          importAllDataAndSync(plaintext)
        } else {
          // Backwards-compatible with older, unencrypted exports.
          importAllDataAndSync(raw)
        }
        setMessage('Data imported successfully. Refresh pages to see changes.')
        setSettings(getSettings())
      } catch {
        setMessage('Import failed — invalid file')
      }
      setTimeout(() => setMessage(null), 4000)
    }
    reader.readAsText(file)
  }

  const handleClear = () => {
    if (confirm('This will permanently delete all your tracked health data from this browser. Continue?')) {
      clearAllData()
      setMessage('All data cleared')
      setTimeout(() => setMessage(null), 2000)
    }
  }

  return (
    <div className="flex max-w-xl flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900 dark:text-slate-50">Settings</h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          All data is stored locally in this browser only — nothing is sent anywhere.
        </p>
      </div>

      {message && (
        <div className="rounded-lg bg-indigo-50 px-4 py-2 text-sm text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-300">{message}</div>
      )}

      {cloudSyncEnabled && (
        <section className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="mb-3 text-sm font-medium text-slate-700 dark:text-slate-300">Cloud sync</h2>
          {tokens ? (
            <>
              <p className="mb-3 text-xs text-slate-500 dark:text-slate-400">
                Signed in as <span className="font-medium text-slate-700 dark:text-slate-300">{tokens.email}</span> — your data
                syncs to AWS automatically.
              </p>
              <button
                onClick={() => {
                  signOut()
                  localStorage.removeItem('health-app:auth-skip')
                  location.reload()
                }}
                className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                Sign out
              </button>
            </>
          ) : (
            <>
              <p className="mb-3 text-xs text-slate-500 dark:text-slate-400">
                Not signed in — your data is staying on this device only.
              </p>
              <button
                onClick={() => {
                  localStorage.removeItem('health-app:auth-skip')
                  location.reload()
                }}
                className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
              >
                Sign in / create account
              </button>
            </>
          )}
        </section>
      )}

      <section className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
        <h2 className="mb-3 text-sm font-medium text-slate-700 dark:text-slate-300">Reference ranges</h2>
        <p className="mb-2 text-xs text-slate-500 dark:text-slate-400">
          Used to compute normal ranges for hemoglobin and uric acid.
        </p>
        <div className="flex gap-2">
          {(['female', 'male'] as Sex[]).map((s) => (
            <button
              key={s}
              onClick={() => updateSex(s)}
              className={`rounded-lg border px-4 py-2 text-sm font-medium capitalize transition ${
                settings.sex === s
                  ? 'border-indigo-600 bg-indigo-600 text-white'
                  : 'border-slate-300 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800'
              }`}
            >
              {s}
            </button>
          ))}
        </div>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
        <h2 className="mb-3 text-sm font-medium text-slate-700 dark:text-slate-300">Backup & restore</h2>
        <p className="mb-3 text-xs text-slate-500 dark:text-slate-400">
          Backups are encrypted (AES-256) with a passphrase you set — the file is unreadable without it. There's no way to recover
          a lost passphrase, so keep it somewhere safe. Older, unencrypted backups can still be imported.
        </p>
        <div className="flex flex-wrap gap-2">
          <button onClick={handleExport} className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700">
            Export encrypted backup
          </button>
          <button
            onClick={() => fileInputRef.current?.click()}
            className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            Import backup
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0]
              if (file) handleImportFile(file)
              e.target.value = ''
            }}
          />
        </div>
      </section>

      <section className="rounded-xl border border-rose-200 bg-white p-4 dark:border-rose-900/50 dark:bg-slate-900">
        <h2 className="mb-3 text-sm font-medium text-rose-700 dark:text-rose-400">Danger zone</h2>
        <button onClick={handleClear} className="rounded-lg border border-rose-300 px-4 py-2 text-sm font-medium text-rose-600 hover:bg-rose-50 dark:border-rose-800 dark:text-rose-400 dark:hover:bg-rose-900/20">
          Clear all data
        </button>
      </section>
    </div>
  )
}
