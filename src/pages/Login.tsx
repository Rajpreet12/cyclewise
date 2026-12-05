import { useState } from 'react'
import { signUp, confirmSignUp, signIn, resendCode } from '../lib/auth'
import { pullFromCloud } from '../lib/sync'

type Mode = 'signIn' | 'signUp' | 'confirm'

export default function Login({ onSignedIn, onSkip }: { onSignedIn: () => void; onSkip: () => void }) {
  const [mode, setMode] = useState<Mode>('signIn')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [code, setCode] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [info, setInfo] = useState<string | null>(null)

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setError(null)
    try {
      await signIn(email, password)
      await pullFromCloud()
      onSignedIn()
    } catch (err) {
      const name = (err as { name?: string })?.name
      if (name === 'UserNotConfirmedException') {
        setMode('confirm')
        setInfo('Enter the verification code sent to your email to finish signing up.')
      } else {
        setError((err as Error).message || 'Sign in failed')
      }
    } finally {
      setBusy(false)
    }
  }

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setError(null)
    try {
      await signUp(email, password)
      setMode('confirm')
      setInfo('Check your email for a verification code.')
    } catch (err) {
      setError((err as Error).message || 'Sign up failed')
    } finally {
      setBusy(false)
    }
  }

  const handleConfirm = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setError(null)
    try {
      await confirmSignUp(email, code)
      await signIn(email, password)
      await pullFromCloud()
      onSignedIn()
    } catch (err) {
      setError((err as Error).message || 'Verification failed')
    } finally {
      setBusy(false)
    }
  }

  const handleResend = async () => {
    setError(null)
    try {
      await resendCode(email)
      setInfo('New code sent — check your email.')
    } catch (err) {
      setError((err as Error).message || 'Could not resend code')
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#0D1B2A] p-4">
      <div className="w-full max-w-sm rounded-2xl border border-slate-800 bg-slate-900 p-6 shadow-xl">
        <div className="mb-6 flex flex-col items-center gap-1 text-center">
          <span className="text-3xl">🌸</span>
          <h1 className="text-xl font-semibold text-slate-50">Cyclewise</h1>
          <p className="text-sm text-slate-400">Cycle and PCOS tracking that's honest about what it can predict</p>
        </div>

        {error && <div className="mb-4 rounded-lg bg-rose-900/30 px-3 py-2 text-sm text-rose-300">{error}</div>}
        {info && !error && <div className="mb-4 rounded-lg bg-[#3ABFBF]/10 px-3 py-2 text-sm text-[#3ABFBF]">{info}</div>}

        {mode === 'confirm' ? (
          <form onSubmit={handleConfirm} className="flex flex-col gap-3">
            <label className="flex flex-col gap-1 text-sm">
              <span className="text-slate-400">Verification code</span>
              <input
                type="text"
                inputMode="numeric"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                required
                autoFocus
                className="rounded-lg border border-slate-700 bg-transparent px-3 py-2 text-sm text-slate-50"
              />
            </label>
            <button
              type="submit"
              disabled={busy}
              className="rounded-lg bg-[#3ABFBF] px-4 py-2 text-sm font-medium text-[#0D1B2A] hover:opacity-90 disabled:opacity-50"
            >
              {busy ? 'Verifying…' : 'Verify & sign in'}
            </button>
            <button type="button" onClick={handleResend} className="text-xs text-slate-400 hover:text-slate-200">
              Resend code
            </button>
          </form>
        ) : (
          <form onSubmit={mode === 'signIn' ? handleSignIn : handleSignUp} className="flex flex-col gap-3">
            <label className="flex flex-col gap-1 text-sm">
              <span className="text-slate-400">Email</span>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                autoFocus
                className="rounded-lg border border-slate-700 bg-transparent px-3 py-2 text-sm text-slate-50"
              />
            </label>
            <label className="flex flex-col gap-1 text-sm">
              <span className="text-slate-400">Password</span>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={8}
                className="rounded-lg border border-slate-700 bg-transparent px-3 py-2 text-sm text-slate-50"
              />
            </label>
            <button
              type="submit"
              disabled={busy}
              className="rounded-lg bg-[#3ABFBF] px-4 py-2 text-sm font-medium text-[#0D1B2A] hover:opacity-90 disabled:opacity-50"
            >
              {busy ? 'Please wait…' : mode === 'signIn' ? 'Sign in' : 'Create account'}
            </button>
          </form>
        )}

        {mode !== 'confirm' && (
          <button
            onClick={() => {
              setMode(mode === 'signIn' ? 'signUp' : 'signIn')
              setError(null)
              setInfo(null)
            }}
            className="mt-4 w-full text-center text-xs text-slate-400 hover:text-slate-200"
          >
            {mode === 'signIn' ? "Don't have an account? Sign up" : 'Already have an account? Sign in'}
          </button>
        )}

        <button onClick={onSkip} className="mt-2 w-full text-center text-xs text-slate-500 hover:text-slate-300">
          Continue without an account (local only, no cloud sync)
        </button>
      </div>
    </div>
  )
}
