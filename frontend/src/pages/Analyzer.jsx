import { useCallback, useEffect, useState } from 'react'
import { analyzeText, getErrorMessage, listAnalyses } from '../api/endpoints'
import { ResultCard, SentimentBadge } from '../components/sentiment'
import { Button, Card, EmptyState, ErrorAlert, PageHeader, formatDate } from '../components/ui'

const MAX_LENGTH = 2000
const EXAMPLES = [
  'The delivery was fast and the support team was incredibly helpful!',
  'The app keeps crashing whenever I try to pay. Really frustrating.',
  'It works. Nothing special, but it does the job.',
  'Great design, but the checkout is painfully slow.',
]

export default function Analyzer() {
  const [text, setText] = useState('')
  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [history, setHistory] = useState([])

  const loadHistory = useCallback(async () => {
    try {
      setHistory(await listAnalyses({ limit: 10 }))
    } catch {
      // History is secondary; the analyzer still works without it.
    }
  }, [])

  useEffect(() => {
    loadHistory()
  }, [loadHistory])

  async function handleAnalyze(event) {
    event.preventDefault()
    const trimmed = text.trim()
    if (!trimmed) {
      setError('Enter some text to analyze.')
      return
    }
    setLoading(true)
    setError('')
    try {
      const analysis = await analyzeText(trimmed)
      setResult(analysis)
      loadHistory()
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div>
      <PageHeader title="AI sentiment analyzer" subtitle="Paste any sentence, review or customer message." />
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <form onSubmit={handleAnalyze} className="space-y-4">
            <div>
              <textarea
                rows={7}
                maxLength={MAX_LENGTH}
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="e.g. The product is great but delivery took two weeks…"
                className="w-full resize-y rounded-xl border border-slate-200 px-3.5 py-3 text-sm shadow-sm outline-none transition placeholder:text-slate-400 focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100"
              />
              <div className="mt-1 flex justify-end text-xs text-slate-400">
                {text.length}/{MAX_LENGTH}
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              {EXAMPLES.map((example) => (
                <button
                  key={example}
                  type="button"
                  onClick={() => setText(example)}
                  className="rounded-full border border-slate-200 px-3 py-1 text-xs text-slate-600 transition hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700"
                >
                  {example.length > 34 ? `${example.slice(0, 34)}…` : example}
                </button>
              ))}
            </div>
            <ErrorAlert message={error} />
            <Button type="submit" loading={loading} disabled={!text.trim()} className="w-full">
              {loading ? 'Analyzing…' : 'Analyze sentiment'}
            </Button>
          </form>
        </Card>

        <Card className="bg-gradient-to-br from-white to-indigo-50/40">
          <h2 className="mb-4 text-sm font-semibold text-slate-900">Result</h2>
          {loading ? (
            <div className="space-y-3">
              {[60, 100, 80, 90].map((w) => (
                <div key={w} className="h-4 animate-pulse rounded bg-slate-100" style={{ width: `${w}%` }} />
              ))}
            </div>
          ) : result ? (
            <ResultCard result={result} />
          ) : (
            <EmptyState title="No result yet" description="Your analysis will appear here." />
          )}
        </Card>
      </div>

      <Card className="mt-6">
        <h2 className="mb-4 text-sm font-semibold text-slate-900">Analysis history</h2>
        {history.length ? (
          <ul className="divide-y divide-slate-100">
            {history.map((a) => (
              <li key={a.id}>
                <button
                  onClick={() => setResult(a)}
                  className="flex w-full items-start justify-between gap-3 rounded-lg px-2 py-3 text-left transition hover:bg-slate-50"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm text-slate-700">{a.text}</p>
                    <p className="mt-0.5 text-xs text-slate-400">
                      {formatDate(a.created_at)} · {a.confidence}% · {a.emotion}
                    </p>
                  </div>
                  <SentimentBadge sentiment={a.sentiment} />
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState title="No analyses yet" description="Previous analyses will be listed here." />
        )}
      </Card>
    </div>
  )
}
