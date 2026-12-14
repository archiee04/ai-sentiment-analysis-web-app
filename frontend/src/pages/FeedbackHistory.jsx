import { useCallback, useEffect, useState } from 'react'
import { getErrorMessage, listFeedback, retryFeedbackAnalysis } from '../api/endpoints'
import { ResultCard, SentimentBadge, StatusPill } from '../components/sentiment'
import { Button, Card, EmptyState, ErrorAlert, LoadingBlock, PageHeader, formatDate } from '../components/ui'

const PAGE_SIZE = 10

export default function FeedbackHistory() {
  const [page, setPage] = useState({ items: [], total: 0 })
  const [skip, setSkip] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [retrying, setRetrying] = useState(null)
  const [expanded, setExpanded] = useState(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      setPage(await listFeedback({ limit: PAGE_SIZE, skip }))
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }, [skip])

  useEffect(() => {
    load()
  }, [load])

  async function handleRetry(id) {
    setRetrying(id)
    setError('')
    try {
      const updated = await retryFeedbackAnalysis(id)
      setPage((prev) => ({ ...prev, items: prev.items.map((f) => (f.id === id ? updated : f)) }))
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setRetrying(null)
    }
  }

  const pageNumber = Math.floor(skip / PAGE_SIZE) + 1
  const pageCount = Math.max(1, Math.ceil(page.total / PAGE_SIZE))

  return (
    <div>
      <PageHeader
        title="Feedback history"
        subtitle={`${page.total} submission${page.total === 1 ? '' : 's'}, newest first.`}
        action={<Button variant="secondary" onClick={load} loading={loading}>Refresh</Button>}
      />
      <ErrorAlert message={error} onRetry={load} />
      {loading && !page.items.length ? (
        <LoadingBlock />
      ) : !page.items.length ? (
        <Card>
          <EmptyState title="No feedback yet" description="Submitted feedback will appear here." />
        </Card>
      ) : (
        <div className="mt-2 space-y-3">
          {page.items.map((f) => (
            <Card key={f.id} className="animate-fade-in">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-x-2 text-sm">
                    <span className="font-medium text-slate-900">{f.name}</span>
                    <span className="text-slate-400">{f.email}</span>
                  </div>
                  <p className="mt-0.5 text-xs text-slate-400">{formatDate(f.created_at)}</p>
                </div>
                <div className="flex items-center gap-2">
                  {f.analysis && <SentimentBadge sentiment={f.analysis.sentiment} />}
                  <StatusPill status={f.analysis_status} />
                </div>
              </div>
              <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-slate-700">{f.message}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {f.analysis && (
                  <Button variant="secondary" className="px-3 py-1.5 text-xs" onClick={() => setExpanded(expanded === f.id ? null : f.id)}>
                    {expanded === f.id ? 'Hide analysis' : 'View analysis'}
                  </Button>
                )}
                {f.analysis_status !== 'completed' && (
                  <Button variant="secondary" className="px-3 py-1.5 text-xs" loading={retrying === f.id} onClick={() => handleRetry(f.id)}>
                    Retry analysis
                  </Button>
                )}
              </div>
              {expanded === f.id && f.analysis && (
                <div className="mt-4 rounded-xl bg-slate-50 p-4">
                  <ResultCard result={f.analysis} />
                </div>
              )}
            </Card>
          ))}
          <div className="flex items-center justify-between pt-2 text-sm text-slate-500">
            <Button variant="secondary" disabled={skip === 0 || loading} onClick={() => setSkip(Math.max(0, skip - PAGE_SIZE))}>
              ← Previous
            </Button>
            <span>
              Page {pageNumber} of {pageCount}
            </span>
            <Button variant="secondary" disabled={skip + PAGE_SIZE >= page.total || loading} onClick={() => setSkip(skip + PAGE_SIZE)}>
              Next →
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
