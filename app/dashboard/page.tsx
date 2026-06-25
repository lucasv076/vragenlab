'use client'

import { useEffect, useState, useMemo } from 'react'
import { format } from 'date-fns'
import { nl } from 'date-fns/locale'
import type { Question } from '@/lib/supabase'

type Range = 'all' | 'week'
type Status = 'ingediend' | 'in_beoordeling' | 'onderzoek_gestart' | 'publicatie_gepland' | 'gepubliceerd'

type PodcastState =
  | { status: 'idle' }
  | { status: 'loading'; thema: string }
  | { status: 'done'; thema: string; script: string }

type Cluster = { thema: string; questions: Question[] }

const STATUS_OPTIONS: { value: Status; label: string; color: string }[] = [
  { value: 'ingediend',          label: 'Ingediend',          color: 'bg-slate-100 text-slate-600' },
  { value: 'in_beoordeling',     label: 'In beoordeling',     color: 'bg-amber-100 text-amber-700' },
  { value: 'onderzoek_gestart',  label: 'Onderzoek gestart',  color: 'bg-blue-100 text-blue-700'   },
  { value: 'publicatie_gepland', label: 'Publicatie gepland', color: 'bg-violet-100 text-violet-700'},
  { value: 'gepubliceerd',       label: 'Gepubliceerd',       color: 'bg-green-100 text-green-700' },
]

const STATUS_RANK: Record<Status, number> = {
  ingediend: 0, in_beoordeling: 1, onderzoek_gestart: 2, publicatie_gepland: 3, gepubliceerd: 4,
}

const THEMA_CONFIG: Record<string, { gradient: string; icon: string }> = {
  'Politiek':              { gradient: 'from-blue-900 to-blue-700',     icon: '🏛'  },
  'Economie':              { gradient: 'from-slate-800 to-slate-600',   icon: '📊'  },
  'Milieu':                { gradient: 'from-green-800 to-green-600',   icon: '🌿'  },
  'Technologie':           { gradient: 'from-violet-800 to-violet-600', icon: '💻'  },
  'Cultuur':               { gradient: 'from-amber-800 to-amber-600',   icon: '🎭'  },
  'Sport':                 { gradient: 'from-orange-800 to-orange-600', icon: '⚽'  },
  'Gezondheid':            { gradient: 'from-teal-800 to-teal-600',     icon: '🏥'  },
  'Internationaal':        { gradient: 'from-indigo-800 to-indigo-600', icon: '🌍'  },
  'Gaza & Midden-Oosten':  { gradient: 'from-red-900 to-red-700',       icon: '🌍'  },
  'Overig':                { gradient: 'from-gray-800 to-gray-600',     icon: '📰'  },
}

function parseScript(script: string): { label: string; content: string }[] {
  const parts = script.split(/(\[[A-Z]+\])/).filter(Boolean)
  const sections: { label: string; content: string }[] = []
  for (let i = 0; i < parts.length - 1; i += 2) {
    const label = parts[i].replace(/\[|\]/g, '')
    const content = parts[i + 1]?.trim() ?? ''
    if (content) sections.push({ label, content })
  }
  return sections
}

const SECTION_LABELS: Record<string, string> = {
  INTRO: 'Intro', KERN: 'Kern', ACHTERGROND: 'Achtergrond',
  FEITEN: 'Feiten', CONCLUSIE: 'Conclusie', OUTRO: 'Outro',
}

export default function DashboardPage() {
  const [questions, setQuestions] = useState<Question[]>([])
  const [loading, setLoading] = useState(true)
  const [range, setRange] = useState<Range>('all')
  const [podcast, setPodcast] = useState<PodcastState>({ status: 'idle' })
  const [tab, setTab] = useState<'clusters' | 'alle'>('clusters')
  const [publishCluster, setPublishCluster] = useState<Cluster | null>(null)
  const [clusterStatuses, setClusterStatuses] = useState<Record<string, Status>>({})
  const [statusSaving, setStatusSaving] = useState<Record<string, boolean>>({})

  useEffect(() => {
    setLoading(true)
    fetch(`/api/questions?range=${range}`)
      .then(r => r.json())
      .then(({ questions }) => {
        const qs: Question[] = questions ?? []
        setQuestions(qs)
        // Derive cluster statuses from questions
        const map: Record<string, Status> = {}
        const grouped: Record<string, Question[]> = {}
        qs.forEach(q => {
          const t = q.thema ?? 'Overig'
          if (!grouped[t]) grouped[t] = []
          grouped[t].push(q)
        })
        Object.entries(grouped).forEach(([thema, qs]) => {
          const best = qs.reduce((b, q) => {
            const s = (q.status ?? 'ingediend') as Status
            return STATUS_RANK[s] > STATUS_RANK[b] ? s : b
          }, 'ingediend' as Status)
          map[thema] = best
        })
        setClusterStatuses(map)
        setLoading(false)
      })
  }, [range])

  const clusters = useMemo((): Cluster[] => {
    const map: Record<string, Question[]> = {}
    questions.forEach(q => {
      const t = q.thema ?? 'Overig'
      if (!map[t]) map[t] = []
      map[t].push(q)
    })
    return Object.entries(map)
      .map(([thema, qs]) => ({ thema, questions: qs }))
      .sort((a, b) => b.questions.length - a.questions.length)
  }, [questions])

  const thisWeek = useMemo(() => {
    const cutoff = new Date(); cutoff.setDate(cutoff.getDate() - 7)
    return questions.filter(q => new Date(q.created_at) >= cutoff).length
  }, [questions])

  const topCluster = clusters[0]?.thema ?? '—'

  const handleStatusChange = async (thema: string, status: Status) => {
    setClusterStatuses(prev => ({ ...prev, [thema]: status }))
    setStatusSaving(prev => ({ ...prev, [thema]: true }))
    await fetch('/api/clusters', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ thema, status }),
    })
    setStatusSaving(prev => ({ ...prev, [thema]: false }))
  }

  const makePodcast = async (cluster: Cluster) => {
    setPodcast({ status: 'loading', thema: cluster.thema })
    try {
      const res = await fetch('/api/podcast', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          thema: cluster.thema,
          questions: cluster.questions.map(q => q.vraag + (q.context ? ` (${q.context})` : '')),
        }),
      })
      const { script, error } = await res.json()
      if (error) throw new Error(error)
      setPodcast({ status: 'done', thema: cluster.thema, script })
    } catch {
      setPodcast({ status: 'idle' })
      alert('Podcast genereren mislukt.')
    }
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 sticky top-0 z-10">
        <div className="max-w-5xl mx-auto px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-lg font-bold text-gray-900">Vragenlab — Redacteursdashboard</h1>
            <p className="text-xs text-gray-400">Vragen van jongeren (18–24)</p>
          </div>
          <div className="flex gap-1 bg-gray-100 rounded-lg p-1 text-sm self-start sm:self-auto">
            {(['all', 'week'] as Range[]).map(r => (
              <button key={r} onClick={() => setRange(r)}
                className={`px-3 py-1.5 rounded-md font-medium transition-colors ${
                  range === r ? 'bg-white shadow-sm text-gray-900' : 'text-gray-500 hover:text-gray-700'
                }`}
              >
                {r === 'all' ? 'Altijd' : 'Deze week'}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-6 py-6 space-y-6">
        {/* Stats */}
        <div className="grid grid-cols-3 gap-4">
          <StatCard label="Totaal vragen" value={String(questions.length)} />
          <StatCard label="Afgelopen 7 dagen" value={String(thisWeek)} />
          <StatCard label="Grootste cluster" value={topCluster} small />
        </div>

        {/* Tabs */}
        <div className="flex gap-1 bg-gray-100 rounded-lg p-1 w-fit">
          {[
            { id: 'clusters', label: `🗂 Clusters (${clusters.length})` },
            { id: 'alle', label: `📋 Alle vragen (${questions.length})` },
          ].map(t => (
            <button key={t.id} onClick={() => setTab(t.id as typeof tab)}
              className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                tab === t.id ? 'bg-white shadow-sm text-gray-900' : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="text-center py-20 text-gray-400 text-sm">Laden...</div>
        ) : questions.length === 0 ? (
          <EmptyState />
        ) : (
          <>
            {tab === 'clusters' && (
              <div className="space-y-4">
                {clusters.map(cluster => (
                  <ClusterCard
                    key={cluster.thema}
                    cluster={cluster}
                    status={clusterStatuses[cluster.thema] ?? 'ingediend'}
                    statusSaving={statusSaving[cluster.thema] ?? false}
                    onStatusChange={(s) => handleStatusChange(cluster.thema, s)}
                    onPublish={() => setPublishCluster(cluster)}
                  />
                ))}
              </div>
            )}

            {tab === 'alle' && (
              <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
                <table className="w-full text-sm">
                  <thead className="bg-gray-50 border-b border-gray-100">
                    <tr>
                      {['Datum', 'Vraag', 'Context', 'Thema', 'Status'].map(h => (
                        <th key={h} className="text-left px-4 py-3 text-gray-500 font-medium text-xs uppercase tracking-wide">
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50">
                    {questions.map(q => {
                      const s = STATUS_OPTIONS.find(o => o.value === (q.status ?? 'ingediend'))
                      return (
                        <tr key={q.id} className="hover:bg-gray-50 transition-colors">
                          <td className="px-4 py-3 text-gray-400 whitespace-nowrap text-xs">
                            {format(new Date(q.created_at), 'd MMM', { locale: nl })}
                          </td>
                          <td className="px-4 py-3 text-gray-800 max-w-[240px]">
                            <span className="line-clamp-2 text-xs">{q.vraag}</span>
                          </td>
                          <td className="px-4 py-3 text-gray-500 max-w-[160px]">
                            <span className="line-clamp-2 text-xs">{q.context ?? '—'}</span>
                          </td>
                          <td className="px-4 py-3">
                            <span className="px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 text-xs font-medium whitespace-nowrap">
                              {q.thema ?? 'Overig'}
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            <span className={`px-2 py-0.5 rounded-full text-xs font-medium whitespace-nowrap ${s?.color ?? 'bg-slate-100 text-slate-600'}`}>
                              {s?.label ?? 'Ingediend'}
                            </span>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}
      </div>

      {/* Podcast modal */}
      {podcast.status !== 'idle' && (
        <PodcastModal podcast={podcast} onClose={() => setPodcast({ status: 'idle' })} />
      )}

      {/* Publish modal */}
      {publishCluster && (
        <PublishModal
          cluster={publishCluster}
          onClose={() => setPublishCluster(null)}
          onPublished={() => setPublishCluster(null)}
        />
      )}
    </div>
  )
}

// ── Sub-components ──────────────────────────────────────────

function StatCard({ label, value, small }: { label: string; value: string; small?: boolean }) {
  return (
    <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
      <p className="text-xs text-gray-500 mb-1 uppercase tracking-wide font-medium">{label}</p>
      <p className={`font-bold text-gray-900 truncate ${small ? 'text-sm' : 'text-3xl'}`}>{value}</p>
    </div>
  )
}

function ClusterCard({
  cluster, status, statusSaving, onStatusChange, onPublish,
}: {
  cluster: Cluster
  status: Status
  statusSaving: boolean
  onStatusChange: (s: Status) => void
  onPublish: () => void
}) {
  const [expanded, setExpanded] = useState(false)
  const [hoofdvraag, setHoofvraag] = useState('')
  const [loadingHoofdvraag, setLoadingHoofdvraag] = useState(false)
  const preview = cluster.questions.slice(0, 2)
  const rest = cluster.questions.slice(2)
  const barWidth = Math.min(100, (cluster.questions.length / 20) * 100)

  const generateHoofdvraag = async () => {
    setLoadingHoofdvraag(true)
    try {
      const res = await fetch('/api/clusters/hoofdvraag', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ thema: cluster.thema, questions: cluster.questions.map(q => q.vraag) }),
      })
      const { hoofdvraag: hv } = await res.json()
      setHoofvraag(hv)
    } finally {
      setLoadingHoofdvraag(false)
    }
  }

  return (
    <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
      <div className="flex items-start justify-between gap-4 mb-3">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-3 mb-2">
            <h3 className="font-bold text-gray-900">{cluster.thema}</h3>
            <span className="px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-700 text-xs font-bold">
              {cluster.questions.length} {cluster.questions.length === 1 ? 'vraag' : 'vragen'}
            </span>
          </div>
          <div className="w-full bg-gray-100 rounded-full h-1.5">
            <div className="bg-indigo-500 h-1.5 rounded-full" style={{ width: `${barWidth}%` }} />
          </div>
        </div>
      </div>

      {/* Status selector */}
      <div className="mb-4">
        <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-2">Status</p>
        <div className="flex flex-wrap gap-1.5">
          {STATUS_OPTIONS.map(opt => (
            <button
              key={opt.value}
              onClick={() => onStatusChange(opt.value)}
              disabled={statusSaving}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-all ${
                status === opt.value
                  ? `${opt.color} ring-2 ring-offset-1 ring-current`
                  : 'bg-gray-100 text-gray-500 hover:bg-gray-200'
              } disabled:opacity-60`}
            >
              {opt.value === status && statusSaving ? '...' : opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Hoofdvraag */}
      <div className="mb-4">
        {hoofdvraag ? (
          <div className="bg-indigo-50 border border-indigo-100 rounded-xl p-3 flex items-start gap-2">
            <span className="text-indigo-400 text-sm shrink-0 mt-0.5">🔍</span>
            <div className="flex-1 min-w-0">
              <p className="text-[10px] font-bold text-indigo-400 uppercase tracking-wide mb-0.5">Hoofdvraag (AI)</p>
              <p className="text-sm font-semibold text-indigo-900 leading-snug">{hoofdvraag}</p>
            </div>
            <button onClick={() => setHoofvraag('')} className="text-indigo-300 hover:text-indigo-500 text-xs shrink-0">✕</button>
          </div>
        ) : (
          <button onClick={generateHoofdvraag} disabled={loadingHoofdvraag} className="flex items-center gap-1.5 text-xs text-indigo-500 hover:text-indigo-700 font-semibold disabled:opacity-60 transition-colors">
            {loadingHoofdvraag
              ? <><span className="w-3 h-3 border border-indigo-400 border-t-transparent rounded-full animate-spin" />Genereren…</>
              : <><span>🔍</span>Genereer hoofdvraag uit {cluster.questions.length} vragen</>
            }
          </button>
        )}
      </div>

      {/* Question previews */}
      <div className="space-y-2 mb-4">
        {preview.map(q => <QuestionRow key={q.id} q={q} />)}
        {expanded && rest.map(q => <QuestionRow key={q.id} q={q} />)}
        {rest.length > 0 && (
          <button onClick={() => setExpanded(e => !e)} className="text-xs text-indigo-500 hover:text-indigo-700 font-medium pt-1">
            {expanded ? '↑ Minder tonen' : `+ ${rest.length} meer vragen tonen`}
          </button>
        )}
      </div>

      {/* Action button */}
      <div className="pt-3 border-t border-gray-50">
        <button
          onClick={onPublish}
          className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-green-600 text-white text-sm font-semibold hover:bg-green-700 transition-colors"
        >
          📰 Publiceer onderzoek
        </button>
      </div>
    </div>
  )
}

function QuestionRow({ q }: { q: Question }) {
  return (
    <div className="flex gap-3 items-start">
      <span className="text-gray-300 text-xs mt-0.5 shrink-0">→</span>
      <div className="min-w-0">
        <p className="text-sm text-gray-700 leading-snug">{q.vraag}</p>
        {q.context && <p className="text-xs text-gray-400 mt-0.5 line-clamp-1">{q.context}</p>}
      </div>
      <span className="text-xs text-gray-300 shrink-0 ml-auto">
        {format(new Date(q.created_at), 'd MMM', { locale: nl })}
      </span>
    </div>
  )
}

function PublishModal({ cluster, onClose, onPublished }: { cluster: Cluster; onClose: () => void; onPublished: () => void }) {
  const [form, setForm] = useState({ title: '', summary: '', type: 'artikel', duration: '', body: '' })
  const [saving, setSaving] = useState(false)
  const [generatingBody, setGeneratingBody] = useState(false)
  const [generateError, setGenerateError] = useState('')
  const [done, setDone] = useState(false)

  const themaConfig = THEMA_CONFIG[cluster.thema] ?? THEMA_CONFIG['Overig']

  const generateBody = async () => {
    setGeneratingBody(true)
    setGenerateError('')
    try {
      const res = await fetch('/api/content/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          thema: cluster.thema,
          questions: cluster.questions.map(q => q.vraag + (q.context ? ` (${q.context})` : '')),
          type: form.type,
        }),
      })
      const data = await res.json()
      if (!res.ok || data.error) throw new Error(data.error || 'Onbekende fout')
      setForm(f => ({ ...f, body: data.body, duration: data.duration }))
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : 'Generatie mislukt'
      setGenerateError(msg)
    } finally {
      setGeneratingBody(false)
    }
  }

  const submit = async () => {
    if (!form.title.trim()) return
    setSaving(true)
    await fetch('/api/content', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...form,
        thema: cluster.thema,
        gradient: themaConfig.gradient,
        icon: themaConfig.icon,
        published: true,
      }),
    })
    setSaving(false)
    setDone(true)
    setTimeout(() => { onPublished(); onClose() }, 1200)
  }

  return (
    <div className="fixed inset-0 z-50 flex">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      <div className="relative ml-auto w-full max-w-lg bg-white h-full flex flex-col shadow-2xl">
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 shrink-0">
          <div>
            <p className="text-xs text-gray-400 uppercase tracking-wide font-medium">Onderzoek publiceren</p>
            <h2 className="font-bold text-gray-900">{cluster.thema}</h2>
          </div>
          <button onClick={onClose} className="p-2 rounded-lg hover:bg-gray-100 text-gray-400">✕</button>
        </div>

        {done ? (
          <div className="flex-1 flex items-center justify-center flex-col gap-3">
            <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center">
              <svg className="w-6 h-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <p className="font-semibold text-gray-900">Gepubliceerd!</p>
            <p className="text-sm text-gray-500">Verschijnt nu in de Feed van gebruikers.</p>
          </div>
        ) : (
          <div className="flex-1 overflow-y-auto p-6 space-y-5">
            {/* Preview thumbnail */}
            <div className={`h-24 rounded-xl bg-gradient-to-br ${themaConfig.gradient} flex items-end p-3 relative`}>
              <span className="absolute top-3 right-3 text-2xl">{themaConfig.icon}</span>
              <div className="flex gap-2">
                <span className="text-[10px] bg-white/20 text-white px-2.5 py-1 rounded-full font-semibold backdrop-blur-sm capitalize">{form.type}</span>
                <span className="text-[10px] bg-white/20 text-white px-2.5 py-1 rounded-full font-semibold backdrop-blur-sm">{cluster.thema}</span>
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5 block">Titel *</label>
              <input value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} placeholder="Bijv. Huurmarkt vastgelopen: wie profiteert er echt?" className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-indigo-400 transition-colors" />
            </div>

            <div>
              <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5 block">Samenvatting</label>
              <textarea value={form.summary} onChange={e => setForm(f => ({ ...f, summary: e.target.value }))} placeholder="Kort beschrijven waar het onderzoek over gaat..." rows={2} className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-indigo-400 transition-colors resize-none" />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5 block">Type</label>
                <select value={form.type} onChange={e => setForm(f => ({ ...f, type: e.target.value }))} className="w-full border border-gray-200 rounded-xl px-3 py-3 text-sm focus:outline-none focus:border-indigo-400 bg-white">
                  <option value="artikel">Artikel</option>
                  <option value="podcast">Podcast</option>
                  <option value="video">Video</option>
                  <option value="samenvatting">Samenvatting</option>
                </select>
              </div>
              <div>
                <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5 block">Leestijd / duur</label>
                <input value={form.duration} onChange={e => setForm(f => ({ ...f, duration: e.target.value }))} placeholder="Bijv. 6 min" className="w-full border border-gray-200 rounded-xl px-3 py-3 text-sm focus:outline-none focus:border-indigo-400 transition-colors" />
              </div>
            </div>

            {/* AI body generation */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Inhoud</label>
                <button onClick={generateBody} disabled={generatingBody} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-50 text-indigo-700 text-xs font-semibold hover:bg-indigo-100 transition-colors disabled:opacity-60">
                  {generatingBody ? <><span className="w-3 h-3 border-2 border-indigo-400 border-t-transparent rounded-full animate-spin" />Genereren…</> : '✨ Laat AI schrijven'}
                </button>
              </div>
              <textarea value={form.body} onChange={e => setForm(f => ({ ...f, body: e.target.value }))} placeholder="Schrijf hier de volledige inhoud, of klik '✨ Laat AI schrijven' om een concept te genereren op basis van de vragen…" rows={6} className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-indigo-400 transition-colors resize-none" />
              {generateError && (
                <p className="mt-1.5 text-xs text-red-600 bg-red-50 border border-red-100 rounded-lg px-3 py-2">⚠ {generateError}</p>
              )}
            </div>

            <div className="bg-blue-50 rounded-xl p-3 text-xs text-blue-700">
              <p className="font-semibold mb-0.5">📋 {cluster.questions.length} vragen in dit cluster</p>
              <p className="text-blue-600 leading-relaxed line-clamp-2">
                {cluster.questions.slice(0, 2).map(q => `"${q.vraag}"`).join(', ')}
                {cluster.questions.length > 2 && ` +${cluster.questions.length - 2} meer`}
              </p>
            </div>

            <button onClick={submit} disabled={!form.title.trim() || saving} className="w-full py-3.5 rounded-xl bg-green-600 text-white text-sm font-bold hover:bg-green-700 transition-colors disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-2">
              {saving ? <><span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />Publiceren…</> : '📰 Publiceer in de Feed'}
            </button>
          </div>
        )}
      </div>
    </div>
  )
}

function PodcastModal({ podcast, onClose }: { podcast: Exclude<PodcastState, { status: 'idle' }>; onClose: () => void }) {
  const sections = podcast.status === 'done' ? parseScript(podcast.script) : []
  const copyToClipboard = () => { if (podcast.status === 'done') navigator.clipboard.writeText(podcast.script) }

  return (
    <div className="fixed inset-0 z-50 flex">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      <div className="relative ml-auto w-full max-w-2xl bg-white h-full flex flex-col shadow-2xl">
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 shrink-0">
          <div>
            <p className="text-xs text-gray-400 uppercase tracking-wide font-medium">Podcast script</p>
            <h2 className="font-bold text-gray-900">{podcast.thema}</h2>
          </div>
          <div className="flex items-center gap-2">
            {podcast.status === 'done' && (
              <button onClick={copyToClipboard} className="px-3 py-1.5 rounded-lg border border-gray-200 text-gray-600 text-sm hover:bg-gray-50 transition-colors">
                Kopieer
              </button>
            )}
            <button onClick={onClose} className="p-2 rounded-lg hover:bg-gray-100 text-gray-400">✕</button>
          </div>
        </div>
        <div className="flex-1 overflow-y-auto p-6">
          {podcast.status === 'loading' && (
            <div className="flex flex-col items-center justify-center h-full gap-4">
              <div className="w-12 h-12 border-4 border-indigo-400 border-t-transparent rounded-full animate-spin" />
              <p className="text-gray-500 text-sm">Podcast wordt gegenereerd...</p>
            </div>
          )}
          {podcast.status === 'done' && (
            <div className="space-y-6">
              {sections.length > 0 ? sections.map(({ label, content }) => (
                <div key={label}>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-indigo-500 mb-2">
                    {SECTION_LABELS[label] ?? label}
                  </h3>
                  <p className="text-gray-800 text-sm leading-relaxed whitespace-pre-wrap">{content}</p>
                </div>
              )) : (
                <p className="text-gray-800 text-sm leading-relaxed whitespace-pre-wrap">{podcast.script}</p>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

function EmptyState() {
  return (
    <div className="text-center py-20 text-gray-400">
      <p className="text-4xl mb-3">📭</p>
      <p className="text-sm">Nog geen vragen in deze periode.</p>
    </div>
  )
}
