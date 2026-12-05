import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { getTokens } from '../lib/auth'
import {
  clearChatHistory,
  coachAvailable,
  CoachError,
  fetchCoachStatus,
  fetchWeeklyInsight,
  loadChatHistory,
  saveChatHistory,
  sendCoachMessage,
  type CoachInsight,
  type CoachTurn,
} from '../lib/coach'
import { formatDate } from '../lib/dateUtils'

const SUGGESTIONS = [
  'How has my sleep been lately?',
  'Any patterns in my blood pressure?',
  'What small habit should I focus on this week?',
]

const card = 'rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900'

function errorText(err: unknown): string {
  return err instanceof Error ? err.message : 'Something went wrong.'
}

function Paragraphs({ text }: { text: string }) {
  return (
    <>
      {text.split(/\n+/).map((line, i) => (
        <p key={i} className={i > 0 ? 'mt-2' : undefined}>
          {line}
        </p>
      ))}
    </>
  )
}

export default function Coach() {
  const signedIn = coachAvailable() && Boolean(getTokens())
  const [turns, setTurns] = useState<CoachTurn[]>(() => loadChatHistory())
  const [input, setInput] = useState('')
  const [sending, setSending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [remaining, setRemaining] = useState<number | null>(null)
  const [limit, setLimit] = useState<number | null>(null)
  const [insight, setInsight] = useState<CoachInsight | null>(null)
  const [insightLoading, setInsightLoading] = useState(false)
  const bottomRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!signedIn) return
    fetchCoachStatus()
      .then((s) => {
        setRemaining(s.remaining)
        setLimit(s.limit)
        setInsight(s.insight)
      })
      .catch((err) => setError(errorText(err)))
  }, [signedIn])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
  }, [turns, sending])

  if (!signedIn) {
    return (
      <div className="flex max-w-2xl flex-col gap-4">
        <h1 className="text-2xl font-semibold text-slate-900 dark:text-slate-50">Cyclewise Coach</h1>
        <div className={card}>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            {coachAvailable()
              ? 'Cyclewise Coach needs an account so your messages can be answered securely. Sign in from Settings to start.'
              : 'Cyclewise Coach needs the cloud backend. Deploy it and set the VITE_API_URL, VITE_USER_POOL_ID and VITE_USER_POOL_CLIENT_ID variables.'}
          </p>
          {coachAvailable() && (
            <Link
              to="/settings"
              className="mt-3 inline-block rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
            >
              Go to Settings
            </Link>
          )}
        </div>
      </div>
    )
  }

  const outOfMessages = remaining === 0

  const send = async (text: string) => {
    const message = text.trim()
    if (!message || sending || outOfMessages) return
    setError(null)
    setInput('')
    const history = turns.slice(-6)
    const next: CoachTurn[] = [...turns, { role: 'user', text: message }]
    setTurns(next)
    saveChatHistory(next)
    setSending(true)
    try {
      const res = await sendCoachMessage(message, history)
      const withReply: CoachTurn[] = [...next, { role: 'assistant', text: res.reply, flagged: res.flagged }]
      setTurns(withReply)
      saveChatHistory(withReply)
      setRemaining(res.remaining)
      setLimit(res.limit)
    } catch (err) {
      if (err instanceof CoachError && err.status === 429) setRemaining(0)
      setError(errorText(err))
    } finally {
      setSending(false)
    }
  }

  const onSubmit = (e: FormEvent) => {
    e.preventDefault()
    void send(input)
  }

  const loadInsight = async () => {
    setInsightLoading(true)
    setError(null)
    try {
      setInsight(await fetchWeeklyInsight())
    } catch (err) {
      setError(errorText(err))
    } finally {
      setInsightLoading(false)
    }
  }

  const insightFresh = insight && Date.now() - new Date(insight.createdAt).getTime() < 7 * 86400000

  return (
    <div className="flex max-w-3xl flex-col gap-5">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900 dark:text-slate-50">Cyclewise Coach</h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Lifestyle tips based on what you log. Not medical advice: it won't diagnose or change medication, so ask your
          doctor about those.
        </p>
      </div>

      <section className={card}>
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-semibold text-slate-900 dark:text-slate-50">This week's insight</h2>
          {!insightFresh && (
            <button
              type="button"
              onClick={loadInsight}
              disabled={insightLoading}
              className="rounded-lg bg-indigo-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-60"
            >
              {insightLoading ? 'Thinking…' : insight ? 'Refresh for this week' : 'Get my insight'}
            </button>
          )}
        </div>
        {insight ? (
          <div className="mt-3 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
            <Paragraphs text={insight.text} />
            <p className="mt-3 text-xs text-slate-400">
              Written {formatDate(insight.createdAt.slice(0, 10))}
              {insightFresh ? ' · a new one unlocks after 7 days' : ''}
            </p>
          </div>
        ) : (
          <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
            One summary a week of your patterns, plus two small habits to try.
          </p>
        )}
      </section>

      <section className={`${card} flex flex-col gap-3`}>
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-semibold text-slate-900 dark:text-slate-50">Ask the coach</h2>
          <div className="flex items-center gap-3 text-xs text-slate-400">
            {remaining !== null && limit !== null && (
              <span>
                {remaining} of {limit} messages left this month
              </span>
            )}
            {turns.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  clearChatHistory()
                  setTurns([])
                }}
                className="underline hover:text-slate-600 dark:hover:text-slate-200"
              >
                Clear chat
              </button>
            )}
          </div>
        </div>

        <div className="flex max-h-[28rem] flex-col gap-3 overflow-y-auto">
          {turns.length === 0 && (
            <div className="flex flex-wrap gap-2">
              {SUGGESTIONS.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => void send(s)}
                  disabled={sending || outOfMessages}
                  className="rounded-full border border-slate-200 px-3 py-1.5 text-sm text-slate-600 hover:bg-slate-100 disabled:opacity-60 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  {s}
                </button>
              ))}
            </div>
          )}
          {turns.map((t, i) => (
            <div
              key={i}
              className={`max-w-[85%] rounded-xl px-3.5 py-2.5 text-sm leading-relaxed ${
                t.role === 'user'
                  ? 'self-end bg-indigo-600 text-white'
                  : t.flagged === 'emergency'
                    ? 'self-start border border-red-300 bg-red-50 text-red-900 dark:border-red-800 dark:bg-red-950/50 dark:text-red-200'
                    : 'self-start bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-200'
              }`}
            >
              <Paragraphs text={t.text} />
            </div>
          ))}
          {sending && (
            <div className="self-start rounded-xl bg-slate-100 px-3.5 py-2.5 text-sm text-slate-500 dark:bg-slate-800 dark:text-slate-400">
              Thinking…
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        {error && <p className="text-sm text-red-600 dark:text-red-400">{error}</p>}

        <form onSubmit={onSubmit} className="flex gap-2">
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            maxLength={500}
            disabled={outOfMessages}
            placeholder={outOfMessages ? 'Monthly limit reached, resets on the 1st' : 'Ask about your sleep, readings, habits…'}
            className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none disabled:opacity-60 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
          />
          <button
            type="submit"
            disabled={sending || !input.trim() || outOfMessages}
            className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-60"
          >
            Send
          </button>
        </form>
        <p className="text-xs text-slate-400">
          In an emergency, call your local emergency number. The coach sees a summary of your last 30 days of logs.
        </p>
      </section>
    </div>
  )
}
