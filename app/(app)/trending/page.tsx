'use client'

import { useState, useEffect } from 'react'

type Status = 'ingediend' | 'in_beoordeling' | 'onderzoek_gestart' | 'publicatie_gepland' | 'gepubliceerd'

type Cluster = {
  thema: string
  questions: { id: string; vraag: string; context: string | null }[]
  status: Status
  totalVotes: number
  totalSubmissions: number
  representativeId: string
}

const STATUS_CONFIG: Record<Status, { label: string; bg: string; text: string; dot: string }> = {
  ingediend:           { label: 'Ingediend',           bg: 'bg-slate-100',   text: 'text-slate-600',  dot: 'bg-slate-400'  },
  in_beoordeling:      { label: 'In beoordeling',      bg: 'bg-amber-50',    text: 'text-amber-700',  dot: 'bg-amber-400'  },
  onderzoek_gestart:   { label: 'Onderzoek gestart',   bg: 'bg-blue-50',     text: 'text-blue-700',   dot: 'bg-blue-500'   },
  publicatie_gepland:  { label: 'Publicatie gepland',  bg: 'bg-violet-50',   text: 'text-violet-700', dot: 'bg-violet-500' },
  gepubliceerd:        { label: 'Gepubliceerd',         bg: 'bg-green-50',    text: 'text-green-700',  dot: 'bg-green-500'  },
}

export default function TrendingPage() {
  const [clusters, setClusters] = useState<Cluster[]>([])
  const [loading, setLoading] = useState(true)
  const [activeCategory, setActiveCategory] = useState('Alle')
  const [voted, setVoted] = useState<Record<string, boolean>>({})

  useEffect(() => {
    fetch('/api/trending')
      .then(r => r.json())
      .then(({ clusters }) => { setClusters(clusters ?? []); setLoading(false) })
      .catch(() => setLoading(false))
  }, [])

  const handleVote = async (cluster: Cluster) => {
    if (voted[cluster.thema] || !cluster.representativeId) return
    setVoted(v => ({ ...v, [cluster.thema]: true }))
    setClusters(prev => prev.map(c =>
      c.thema === cluster.thema ? { ...c, totalVotes: c.totalVotes + 1 } : c
    ))
    await fetch(`/api/questions/${cluster.representativeId}/vote`, { method: 'POST' })
  }

  const categories = ['Alle', ...clusters.map(c => c.thema)]
  const filtered = activeCategory === 'Alle' ? clusters : clusters.filter(c => c.thema === activeCategory)

  return (
    <div className="flex flex-col min-h-screen">
      {/* Header */}
      <div className="bg-white px-5 pt-14 pb-5 border-b border-slate-100">
        <h1 className="text-[26px] font-bold text-slate-900 tracking-tight mb-1">Trending onderzoeken</h1>
        <p className="text-slate-500 text-sm">
          Vragen die leven onder lezers — stem op wat jij onderzocht wil zien.
        </p>
      </div>

      {/* Category filter */}
      <div className="bg-white border-b border-slate-100 sticky top-0 z-10">
        <div className="flex gap-2 overflow-x-auto px-5 py-3 no-scrollbar">
          {categories.map(cat => (
            <button
              key={cat}
              onClick={() => setActiveCategory(cat)}
              className={`shrink-0 px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all duration-150 ${
                activeCategory === cat
                  ? 'bg-blue-900 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 px-5 py-4 space-y-3">
        {loading && (
          <div className="flex justify-center pt-20">
            <div className="w-8 h-8 border-2 border-blue-900 border-t-transparent rounded-full animate-spin" />
          </div>
        )}

        {!loading && filtered.length === 0 && (
          <div className="text-center py-16 text-slate-400">
            <p className="text-4xl mb-3">🔍</p>
            <p className="text-sm font-medium">Nog geen vragen in deze categorie</p>
          </div>
        )}

        {!loading && filtered.map((cluster, index) => {
          const status = STATUS_CONFIG[cluster.status as Status] ?? STATUS_CONFIG.ingediend
          const hasVoted = voted[cluster.thema] ?? false

          return (
            <div
              key={cluster.thema}
              className="bg-white rounded-2xl border border-slate-100 p-4 shadow-[0_1px_3px_rgba(0,0,0,0.04)]"
            >
              <div className="flex items-start justify-between gap-3 mb-3">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                    #{index + 1}
                  </span>
                  <span className="text-[10px] bg-blue-50 text-blue-700 px-2.5 py-1 rounded-full font-semibold">
                    {cluster.thema}
                  </span>
                </div>
                <div className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full ${status.bg} shrink-0`}>
                  <span className={`w-1.5 h-1.5 rounded-full ${status.dot}`} />
                  <span className={`text-[10px] font-semibold ${status.text}`}>{status.label}</span>
                </div>
              </div>

              {/* Show up to 2 example questions */}
              <div className="space-y-1.5 mb-4">
                {cluster.questions.slice(0, 2).map(q => (
                  <p key={q.id} className="text-sm font-semibold text-slate-800 leading-snug">
                    {q.vraag}
                  </p>
                ))}
                {cluster.questions.length > 2 && (
                  <p className="text-xs text-slate-400 font-medium">
                    +{cluster.questions.length - 2} vergelijkbare vragen
                  </p>
                )}
              </div>

              <div className="flex items-center justify-between">
                <span className="text-xs text-slate-400 font-medium">
                  {cluster.totalSubmissions} {cluster.totalSubmissions === 1 ? 'inzending' : 'inzendingen'}
                </span>
                <button
                  onClick={() => handleVote(cluster)}
                  disabled={hasVoted}
                  className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-all duration-150 active:scale-95 ${
                    hasVoted
                      ? 'bg-blue-900 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    className="w-3.5 h-3.5"
                    fill={hasVoted ? 'currentColor' : 'none'}
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={hasVoted ? 0 : 2}
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 10.5 12 3m0 0 7.5 7.5M12 3v18" />
                  </svg>
                  <span className="tabular-nums">{cluster.totalVotes.toLocaleString('nl')}</span>
                </button>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
