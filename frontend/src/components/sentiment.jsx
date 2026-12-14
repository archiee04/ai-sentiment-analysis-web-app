// Sentiment-specific components: badges, status pills and the full result card.

export const SENTIMENT_STYLES = {
  Positive: { badge: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20', bar: 'bg-emerald-500', dot: 'bg-emerald-500', hex: '#10b981', icon: '▲' },
  Negative: { badge: 'bg-rose-50 text-rose-700 ring-rose-600/20', bar: 'bg-rose-500', dot: 'bg-rose-500', hex: '#f43f5e', icon: '▼' },
  Neutral: { badge: 'bg-amber-50 text-amber-700 ring-amber-600/20', bar: 'bg-amber-400', dot: 'bg-amber-400', hex: '#f59e0b', icon: '●' },
}

export function SentimentBadge({ sentiment }) {
  const style = SENTIMENT_STYLES[sentiment] ?? SENTIMENT_STYLES.Neutral
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${style.badge}`}>
      <span className="text-[9px]">{style.icon}</span>
      {sentiment}
    </span>
  )
}

const STATUS_STYLES = {
  pending: 'bg-sky-50 text-sky-700 ring-sky-600/20',
  completed: 'bg-slate-50 text-slate-600 ring-slate-500/20',
  failed: 'bg-rose-50 text-rose-700 ring-rose-600/20',
}

export function StatusPill({ status }) {
  const label = { pending: 'Analysis pending', completed: 'Analyzed', failed: 'Analysis failed' }[status] ?? status
  return (
    <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${STATUS_STYLES[status] ?? STATUS_STYLES.completed}`}>
      {label}
    </span>
  )
}

export function ConfidenceBar({ value, sentiment }) {
  const style = SENTIMENT_STYLES[sentiment] ?? SENTIMENT_STYLES.Neutral
  const clamped = Math.max(0, Math.min(100, Number(value) || 0))
  return (
    <div>
      <div className="mb-1 flex justify-between text-xs text-slate-500">
        <span>Model confidence</span>
        <span className="font-semibold text-slate-700">{clamped}%</span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-slate-100">
        <div className={`h-full rounded-full transition-all duration-700 ${style.bar}`} style={{ width: `${clamped}%` }} />
      </div>
    </div>
  )
}

/** Full analysis result. `result` is a SentimentResult (or an Analysis). */
export function ResultCard({ result, compact = false }) {
  if (!result) return null
  return (
    <div className="animate-fade-in space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <SentimentBadge sentiment={result.sentiment} />
        {result.emotion && (
          <span className="rounded-full bg-violet-50 px-2.5 py-0.5 text-xs font-medium capitalize text-violet-700 ring-1 ring-inset ring-violet-600/20">
            {result.emotion}
          </span>
        )}
      </div>
      <ConfidenceBar value={result.confidence} sentiment={result.sentiment} />
      <Section label="Explanation">{result.explanation}</Section>
      {result.key_phrases?.length > 0 && (
        <div>
          <p className="mb-1.5 text-xs font-medium uppercase tracking-wide text-slate-400">Key phrases</p>
          <div className="flex flex-wrap gap-1.5">
            {result.key_phrases.map((phrase) => (
              <span key={phrase} className="rounded-lg bg-slate-100 px-2 py-1 text-xs text-slate-700">
                {phrase}
              </span>
            ))}
          </div>
        </div>
      )}
      {!compact && <Section label="Recommendation">{result.recommendation}</Section>}
      {!compact && (
        <p className="border-t border-slate-100 pt-3 text-xs text-slate-400">
          Confidence is the model&apos;s self-reported estimate, not a calibrated probability.
          {result.model && <> · Model: {result.model}</>}
        </p>
      )}
    </div>
  )
}

function Section({ label, children }) {
  if (!children) return null
  return (
    <div>
      <p className="mb-1 text-xs font-medium uppercase tracking-wide text-slate-400">{label}</p>
      <p className="text-sm leading-relaxed text-slate-700">{children}</p>
    </div>
  )
}
