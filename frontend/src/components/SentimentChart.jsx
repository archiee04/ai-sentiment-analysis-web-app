import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts'
import { SENTIMENT_STYLES } from './sentiment'
import { EmptyState } from './ui'

const ORDER = ['Positive', 'Neutral', 'Negative']

export default function SentimentChart({ counts }) {
  const data = ORDER.map((name) => ({ name, value: counts?.[name] ?? 0 }))
  const total = data.reduce((sum, d) => sum + d.value, 0)

  if (total === 0) {
    return <EmptyState title="No analyzed feedback yet" description="Sentiment distribution appears once feedback is analyzed." />
  }

  return (
    <div className="flex flex-col items-center gap-4 sm:flex-row">
      <div className="relative h-48 w-48 shrink-0">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie data={data} dataKey="value" nameKey="name" innerRadius="65%" outerRadius="100%" paddingAngle={2} stroke="none">
              {data.map((d) => (
                <Cell key={d.name} fill={SENTIMENT_STYLES[d.name].hex} />
              ))}
            </Pie>
            <Tooltip formatter={(value, name) => [`${value} (${Math.round((value / total) * 100)}%)`, name]} />
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-2xl font-semibold text-slate-900">{total}</span>
          <span className="text-xs text-slate-400">analyzed</span>
        </div>
      </div>
      <ul className="w-full space-y-2">
        {data.map((d) => (
          <li key={d.name} className="flex items-center justify-between rounded-lg px-3 py-2 text-sm hover:bg-slate-50">
            <span className="flex items-center gap-2 text-slate-600">
              <span className={`h-2.5 w-2.5 rounded-full ${SENTIMENT_STYLES[d.name].dot}`} />
              {d.name}
            </span>
            <span className="font-medium text-slate-900">
              {d.value} <span className="text-xs font-normal text-slate-400">({Math.round((d.value / total) * 100)}%)</span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}
