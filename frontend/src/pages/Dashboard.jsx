import { useCallback, useEffect, useState } from 'react'
import { getErrorMessage, getStats } from '../api/endpoints'
import SentimentChart from '../components/SentimentChart'
import StatCard from '../components/StatCard'
import { SentimentBadge, StatusPill } from '../components/sentiment'
import { Button, Card, EmptyState, ErrorAlert, LoadingBlock, PageHeader, formatDate } from '../components/ui'

export default function Dashboard() {
  const [stats, setStats] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      setStats(await getStats())
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  return (
    <div>
      <PageHeader
        title="Overview"
        subtitle="Feedback volume and AI sentiment at a glance."
        action={<Button variant="secondary" onClick={load} loading={loading}>Refresh</Button>}
      />
      <ErrorAlert message={error} onRetry={load} />
      {loading && !stats && <LoadingBlock />}
      {stats && (
        <div className="mt-2 space-y-6">
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <StatCard label="Total feedback" value={stats.total_feedback} />
            <StatCard label="Analyzed" value={stats.analyzed} accent="from-emerald-400 to-teal-500" />
            <StatCard label="Pending" value={stats.pending} accent="from-sky-400 to-indigo-500" />
            <StatCard label="Failed" value={stats.failed} accent="from-rose-400 to-pink-500" hint={stats.failed ? 'Retry from Feedback History' : undefined} />
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
            <Card className="lg:col-span-2">
              <h2 className="mb-4 text-sm font-semibold text-slate-900">Sentiment distribution</h2>
              <SentimentChart counts={stats.sentiment_counts} />
            </Card>

            <Card className="lg:col-span-3">
              <h2 className="mb-4 text-sm font-semibold text-slate-900">Recent feedback</h2>
              {stats.recent_feedback?.length ? (
                <ul className="divide-y divide-slate-100">
                  {stats.recent_feedback.map((f) => (
                    <li key={f.id} className="flex items-start justify-between gap-3 py-3">
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-slate-800">{f.name}</p>
                        <p className="truncate text-sm text-slate-500">{f.message}</p>
                        <p className="mt-0.5 text-xs text-slate-400">{formatDate(f.created_at)}</p>
                      </div>
                      {f.analysis ? <SentimentBadge sentiment={f.analysis.sentiment} /> : <StatusPill status={f.analysis_status} />}
                    </li>
                  ))}
                </ul>
              ) : (
                <EmptyState title="No feedback yet" description="Submissions will appear here." />
              )}
            </Card>
          </div>

          <Card>
            <h2 className="mb-4 text-sm font-semibold text-slate-900">Recent analyzer runs</h2>
            {stats.recent_analyses?.length ? (
              <ul className="divide-y divide-slate-100">
                {stats.recent_analyses.map((a) => (
                  <li key={a.id} className="flex items-start justify-between gap-3 py-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm text-slate-700">{a.text}</p>
                      <p className="mt-0.5 text-xs text-slate-400">
                        {formatDate(a.created_at)} · {a.confidence}% confidence · {a.emotion}
                      </p>
                    </div>
                    <SentimentBadge sentiment={a.sentiment} />
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState title="No analyses yet" description="Try the AI Analyzer." />
            )}
          </Card>
        </div>
      )}
    </div>
  )
}
