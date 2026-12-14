import { useState } from 'react'
import Analyzer from './pages/Analyzer'
import Dashboard from './pages/Dashboard'
import FeedbackHistory from './pages/FeedbackHistory'
import SubmitFeedback from './pages/SubmitFeedback'

const TABS = [
  { id: 'dashboard', label: 'Overview', icon: '◧' },
  { id: 'submit', label: 'Submit Feedback', icon: '✎' },
  { id: 'analyzer', label: 'AI Analyzer', icon: '✦' },
  { id: 'history', label: 'Feedback History', icon: '☰' },
]

export default function App() {
  const [active, setActive] = useState('dashboard')

  return (
    <div className="min-h-screen lg:flex">
      {/* Sidebar on desktop, horizontal tabs on mobile */}
      <aside className="sticky top-0 z-10 border-b border-slate-200 bg-white/80 backdrop-blur lg:h-screen lg:w-64 lg:shrink-0 lg:border-b-0 lg:border-r">
        <div className="flex items-center gap-2.5 px-5 py-4 lg:py-6">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-600 to-violet-600 text-sm font-bold text-white shadow-sm">
            S
          </div>
          <div>
            <p className="text-sm font-semibold text-slate-900">Sentiment AI</p>
            <p className="text-xs text-slate-400">Feedback intelligence</p>
          </div>
        </div>
        <nav className="flex gap-1 overflow-x-auto px-3 pb-3 lg:flex-col lg:px-3">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActive(tab.id)}
              className={`flex shrink-0 items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium transition ${
                active === tab.id
                  ? 'bg-gradient-to-r from-indigo-50 to-violet-50 text-indigo-700 ring-1 ring-indigo-100'
                  : 'text-slate-500 hover:bg-slate-50 hover:text-slate-800'
              }`}
            >
              <span className="w-4 text-center">{tab.icon}</span>
              {tab.label}
            </button>
          ))}
        </nav>
      </aside>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-8">
        {active === 'dashboard' && <Dashboard />}
        {active === 'submit' && <SubmitFeedback />}
        {active === 'analyzer' && <Analyzer />}
        {active === 'history' && <FeedbackHistory />}
      </main>
    </div>
  )
}
