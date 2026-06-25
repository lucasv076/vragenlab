'use client'

import { useState, useEffect, useRef } from 'react'
import type { ContentItem } from '@/lib/supabase'

const CONTENT_TYPES: Record<string, { label: string; bg: string; text: string }> = {
  artikel:      { label: 'Artikel',      bg: 'bg-slate-100',  text: 'text-slate-600'   },
  podcast:      { label: 'Podcast',      bg: 'bg-violet-100', text: 'text-violet-700'  },
  video:        { label: 'Video',        bg: 'bg-red-50',     text: 'text-red-600'     },
  samenvatting: { label: 'Samenvatting', bg: 'bg-emerald-50', text: 'text-emerald-700' },
}

type Tab = 'algemeen' | 'persoonlijk'

// ─── Podcast 2-voice parser ──────────────────────────────────
type PodcastSegment = { speaker: 'HOST' | 'GAST'; text: string }

function parsePodcastScript(body: string): PodcastSegment[] {
  const segments: PodcastSegment[] = []
  for (const line of body.split('\n')) {
    const t = line.trim()
    if (!t) continue
    const hostMatch = t.match(/^\[HOST\]\s*(.+)/)
    if (hostMatch) { segments.push({ speaker: 'HOST', text: hostMatch[1] }); continue }
    const gastMatch = t.match(/^\[GAST\]\s*(.+)/)
    if (gastMatch) { segments.push({ speaker: 'GAST', text: gastMatch[1] }); continue }
    // Skip section headers ([INTRO] etc.) and blank lines
  }
  return segments.filter(s => s.text.trim())
}

// ─── FeedPage ───────────────────────────────────────────────
export default function FeedPage() {
  const [content, setContent] = useState<ContentItem[]>([])
  const [loading, setLoading] = useState(true)
  const [tab, setTab] = useState<Tab>('algemeen')
  const [saved, setSaved] = useState<Record<string, boolean>>({})
  const [openItem, setOpenItem] = useState<ContentItem | null>(null)
  const [isPersonalOpen, setIsPersonalOpen] = useState(false)
  const [preferredTypes, setPreferredTypes] = useState<string[]>(['Artikel', 'Podcast'])

  useEffect(() => {
    fetch('/api/content')
      .then(r => r.json())
      .then(({ content }) => { setContent(content ?? []); setLoading(false) })
      .catch(() => setLoading(false))

    const stored = localStorage.getItem('vl_saved')
    if (stored) {
      const ids: string[] = JSON.parse(stored)
      const map: Record<string, boolean> = {}
      ids.forEach(id => { map[id] = true })
      setSaved(map)
    }

    const storedTypes = localStorage.getItem('vl_pref_types')
    if (storedTypes) {
      try { setPreferredTypes(JSON.parse(storedTypes)) } catch {}
    }
  }, [])

  // podcast > samenvatting/artikel/video
  const personalFormat: 'podcast' | 'samenvatting' = preferredTypes.includes('Podcast') ? 'podcast' : 'samenvatting'

  const handleSave = (id: string) => {
    const next = { ...saved, [id]: !saved[id] }
    setSaved(next)
    const savedIds = Object.entries(next).filter(([, v]) => v).map(([k]) => k)
    localStorage.setItem('vl_saved', JSON.stringify(savedIds))
  }

  return (
    <div className="flex flex-col min-h-screen">
      <div className="bg-white px-5 pt-14 pb-5 border-b border-slate-100">
        <h1 className="text-[26px] font-bold text-slate-900 tracking-tight mb-1">Onderzoeken</h1>
        <p className="text-slate-500 text-sm">Journalistiek onderzocht door de redactie, gepersonaliseerd door AI.</p>
      </div>

      <div className="bg-white border-b border-slate-100 sticky top-0 z-10">
        <div className="flex gap-1 mx-5 my-3 bg-slate-100 rounded-xl p-1">
          {([{ id: 'algemeen', label: 'Algemeen' }, { id: 'persoonlijk', label: 'Persoonlijk' }] as { id: Tab; label: string }[]).map(t => (
            <button key={t.id} onClick={() => setTab(t.id)}
              className={`flex-1 py-2 rounded-lg text-xs font-bold transition-all duration-150 ${tab === t.id ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500'}`}>
              {t.label}
            </button>
          ))}
        </div>
        {tab === 'persoonlijk' && (
          <div className="flex items-center gap-2 mx-5 mb-3 px-3.5 py-2.5 bg-blue-50 rounded-xl">
            <span className="text-[10px] font-semibold text-blue-900">✍️ Onderzocht door redactie</span>
            <span className="text-slate-300 text-xs">—</span>
            <span className="text-[10px] font-semibold text-blue-700">✨ Samengevat door AI</span>
          </div>
        )}
      </div>

      <div className="flex-1 px-5 py-4 space-y-4">
        {loading && (
          <div className="flex justify-center pt-20">
            <div className="w-8 h-8 border-2 border-blue-900 border-t-transparent rounded-full animate-spin" />
          </div>
        )}

        {!loading && content.length === 0 && (
          <div className="text-center py-20 text-slate-400">
            <p className="text-4xl mb-3">📰</p>
            <p className="text-sm font-medium">Nog geen gepubliceerde onderzoeken</p>
            <p className="text-xs mt-1">De redactie publiceert hier binnenkort content</p>
          </div>
        )}

        {!loading && tab === 'persoonlijk' && content.length > 0 && (
          <div className="bg-gradient-to-r from-blue-900 to-blue-700 rounded-2xl p-5 text-white">
            <p className="text-[10px] font-bold uppercase tracking-widest text-blue-200 mb-1.5">Jouw profiel</p>
            <p className="text-sm font-semibold mb-3 leading-snug">Afgestemd op: Politiek, Economie & Technologie</p>
            <div className="flex items-center gap-2 flex-wrap">
              {preferredTypes.map(tag => (
                <span key={tag} className="text-[10px] bg-white/20 text-white px-2.5 py-1 rounded-full font-semibold">{tag}</span>
              ))}
            </div>
          </div>
        )}

        {!loading && content.map(item => (
          <ContentCard
            key={item.id}
            item={item}
            isPersonal={tab === 'persoonlijk'}
            personalFormat={personalFormat}
            isSaved={saved[item.id] ?? false}
            onSave={() => handleSave(item.id)}
            onOpen={() => { setOpenItem(item); setIsPersonalOpen(tab === 'persoonlijk') }}
          />
        ))}
      </div>

      {openItem && (
        <ContentDetail
          item={openItem}
          isPersonal={isPersonalOpen}
          personalFormat={personalFormat}
          onClose={() => { setOpenItem(null); setIsPersonalOpen(false) }}
        />
      )}
    </div>
  )
}

// ─── ContentCard ─────────────────────────────────────────────
function ContentCard({ item, isPersonal, personalFormat, isSaved, onSave, onOpen }: {
  item: ContentItem; isPersonal: boolean; personalFormat: 'podcast' | 'samenvatting'; isSaved: boolean; onSave: () => void; onOpen: () => void
}) {
  const typeConfig = isPersonal
    ? personalFormat === 'podcast'
      ? { label: 'Persoonlijke Podcast',      bg: 'bg-violet-100',  text: 'text-violet-700'  }
      : { label: 'Persoonlijke Samenvatting', bg: 'bg-emerald-100', text: 'text-emerald-700' }
    : (CONTENT_TYPES[item.type] ?? CONTENT_TYPES.artikel)
  const gradient = item.gradient || 'from-blue-900 to-blue-700'
  const icon = item.icon || '📰'

  return (
    <div className="bg-white rounded-2xl border border-slate-100 shadow-[0_1px_4px_rgba(0,0,0,0.05)] overflow-hidden">
      <button onClick={onOpen} className="w-full text-left">
        <div className={`h-40 bg-gradient-to-br ${gradient} flex items-end p-4 relative`}>
          <span className="absolute top-4 right-4 text-3xl">{icon}</span>
          {isPersonal && (
            <span className="absolute top-4 left-4 text-[10px] bg-white/20 text-white px-2 py-1 rounded-full font-bold backdrop-blur-sm">✨ Persoonlijk</span>
          )}
          <div className="flex items-center gap-2 flex-wrap">
            <span className={`text-[10px] font-bold px-2.5 py-1 rounded-full ${typeConfig.bg} ${typeConfig.text}`}>{typeConfig.label}</span>
            {item.thema && <span className="text-[10px] bg-white/20 text-white px-2.5 py-1 rounded-full font-semibold backdrop-blur-sm">{item.thema}</span>}
          </div>
        </div>
      </button>

      <div className="p-4">
        <div className="flex items-start justify-between gap-3 mb-2">
          <button onClick={onOpen} className="flex-1 text-left">
            <h3 className="text-sm font-bold text-slate-900 leading-snug">{item.title}</h3>
          </button>
          <button onClick={onSave} className={`shrink-0 w-8 h-8 rounded-full flex items-center justify-center transition-all duration-150 ${isSaved ? 'bg-blue-50 text-blue-900' : 'bg-slate-100 text-slate-400 hover:bg-slate-200'}`}>
            <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill={isSaved ? 'currentColor' : 'none'} viewBox="0 0 24 24" stroke="currentColor" strokeWidth={isSaved ? 0 : 1.8}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M17.593 3.322c1.1.128 1.907 1.077 1.907 2.185V21L12 17.25 4.5 21V5.507c0-1.108.806-2.057 1.907-2.185a48.507 48.507 0 0 1 11.186 0Z" />
            </svg>
          </button>
        </div>

        <p className="text-xs text-slate-500 leading-relaxed mb-4 line-clamp-2">
          {isPersonal
            ? '✨ AI genereert een persoonlijke samenvatting op basis van jouw profiel.'
            : (item.summary ?? '')}
        </p>

        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1 text-slate-400">
              <svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" />
              </svg>
              <span className="text-[11px] font-medium">{isPersonal ? '~2 min' : (item.duration ?? '—')}</span>
            </div>
            <span className="text-[11px] text-slate-300 font-medium">
              {new Date(item.created_at).toLocaleDateString('nl', { day: 'numeric', month: 'short' })}
            </span>
          </div>
          <div className="flex items-center gap-1">
            <svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5 text-blue-500" viewBox="0 0 24 24" fill="currentColor">
              <path fillRule="evenodd" d="M8.603 3.799A4.49 4.49 0 0 1 12 2.25c1.357 0 2.573.6 3.397 1.549a4.49 4.49 0 0 1 3.498 1.307 4.491 4.491 0 0 1 1.307 3.497A4.49 4.49 0 0 1 21.75 12a4.49 4.49 0 0 1-1.549 3.397 4.491 4.491 0 0 1-1.307 3.497 4.491 4.491 0 0 1-3.497 1.307A4.49 4.49 0 0 1 12 21.75a4.49 4.49 0 0 1-3.397-1.549 4.491 4.491 0 0 1-3.497-1.307 4.491 4.491 0 0 1-1.307-3.497A4.49 4.49 0 0 1 2.25 12c0-1.357.6-2.573 1.549-3.397a4.49 4.5 0 0 1 1.307-3.497 4.491 4.491 0 0 1 3.497-1.307Zm7.007 6.387a.75.75 0 1 0-1.22-.872l-3.236 4.53L9.53 12.22a.75.75 0 0 0-1.06 1.06l2.25 2.25a.75.75 0 0 0 1.14-.094l3.75-5.25Z" clipRule="evenodd" />
            </svg>
            <span className="text-[10px] font-semibold text-slate-400">Redactie</span>
          </div>
        </div>
      </div>
    </div>
  )
}

// ─── ContentDetail ────────────────────────────────────────────
function ContentDetail({ item, isPersonal, personalFormat, onClose }: {
  item: ContentItem; isPersonal: boolean; personalFormat: 'podcast' | 'samenvatting'; onClose: () => void
}) {
  // ── Playback state ──
  const [playing, setPlaying] = useState(false)
  const [progress, setProgress] = useState(0)
  const [currentSegIdx, setCurrentSegIdx] = useState(0)

  // ── Personal content state (podcast script OR samenvatting tekst) ──
  const [personalContent, setPersonalContent] = useState<string | null>(null)
  const [loadingPersonal, setLoadingPersonal] = useState(false)
  const [personalError, setPersonalError] = useState('')

  // ── Google TTS audio buffers (pre-fetched base64 MP3 per segment) ──
  const [podcastAudio, setPodcastAudio] = useState<string[] | null>(null)
  const [loadingAudio, setLoadingAudio] = useState(false)
  const [audioError, setAudioError] = useState('')

  const audioRef = useRef<HTMLAudioElement | null>(null)
  const stoppedRef = useRef(false)

  const typeConfig = isPersonal
    ? personalFormat === 'podcast'
      ? { label: 'Persoonlijke Podcast',      bg: 'bg-violet-100',  text: 'text-violet-700'  }
      : { label: 'Persoonlijke Samenvatting', bg: 'bg-emerald-100', text: 'text-emerald-700' }
    : (CONTENT_TYPES[item.type] ?? CONTENT_TYPES.artikel)
  const gradient = item.gradient || 'from-blue-900 to-blue-700'

  const isPodcastFormat = item.type === 'podcast'
  // For podcast player: use personal podcast script OR the item body (if item is a podcast)
  const scriptSource = isPersonal
    ? (personalFormat === 'podcast' ? (personalContent ?? '') : '')
    : (isPodcastFormat ? (item.body ?? '') : '')
  const podcastSegs = scriptSource ? parsePodcastScript(scriptSource) : []
  const showPodcastPlayer = podcastSegs.length >= 2

  // ── Step 1: generate personal content (podcast or samenvatting) ──
  useEffect(() => {
    if (!isPersonal || !item.body || personalContent || loadingPersonal) return
    setLoadingPersonal(true)
    fetch('/api/content/summarize', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ body: item.body, title: item.title, thema: item.thema ?? '', type: personalFormat }),
    })
      .then(r => r.json())
      .then(({ script, summary, error }) => {
        if (error) throw new Error(error)
        setPersonalContent(personalFormat === 'podcast' ? script : summary)
      })
      .catch(e => setPersonalError(e instanceof Error ? e.message : 'Content kon niet worden gegenereerd'))
      .finally(() => setLoadingPersonal(false))
  }, [isPersonal, item.id]) // eslint-disable-line

  // ── Step 2: pre-fetch all Google TTS audio once segments are known ──
  useEffect(() => {
    if (podcastSegs.length < 2 || podcastAudio || loadingAudio) return
    setLoadingAudio(true)
    setAudioError('')
    Promise.all(
      podcastSegs.map(seg =>
        fetch('/api/tts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text: seg.text, speaker: seg.speaker }),
        })
          .then(r => r.json())
          .then(d => {
            if (d.error) throw new Error(d.error)
            return d.audioContent as string
          })
      )
    )
      .then(buffers => setPodcastAudio(buffers))
      .catch(e => setAudioError(e instanceof Error ? e.message : 'Audio laden mislukt'))
      .finally(() => setLoadingAudio(false))
  }, [podcastSegs.length, personalContent]) // eslint-disable-line

  // ── Cleanup on unmount ──
  useEffect(() => () => {
    stoppedRef.current = true
    if (audioRef.current) { audioRef.current.pause(); audioRef.current = null }
  }, [])

  // ── Play segments sequentially ──
  const playFrom = (idx: number, buffers: string[]) => {
    if (stoppedRef.current || idx >= buffers.length) {
      setPlaying(false)
      setProgress(idx >= buffers.length ? 100 : 0)
      setCurrentSegIdx(0)
      return
    }
    setCurrentSegIdx(idx)
    setProgress(Math.round((idx / buffers.length) * 100))
    const audio = new Audio(`data:audio/mp3;base64,${buffers[idx]}`)
    audioRef.current = audio
    audio.onended = () => playFrom(idx + 1, buffers)
    audio.play().catch(() => { setPlaying(false) })
  }

  const togglePlay = () => {
    if (playing) {
      stoppedRef.current = true
      audioRef.current?.pause()
      audioRef.current = null
      setPlaying(false); setCurrentSegIdx(0); setProgress(0)
      return
    }
    if (!podcastAudio) return
    stoppedRef.current = false
    setPlaying(true)
    playFrom(0, podcastAudio)
  }

  const currentSpeaker = showPodcastPlayer ? podcastSegs[currentSegIdx]?.speaker : null
  const audioReady = !!podcastAudio && !loadingAudio

  return (
    <div className="fixed inset-0 z-50 bg-slate-50 flex flex-col overflow-y-auto">
      {/* Hero */}
      <div className={`bg-gradient-to-br ${gradient} pt-14 pb-8 px-5 relative shrink-0`}>
        <button onClick={onClose} className="absolute top-5 left-5 w-9 h-9 bg-white/20 rounded-full flex items-center justify-center text-white backdrop-blur-sm">
          <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 19.5 3 12m0 0 7.5-7.5M3 12h18" />
          </svg>
        </button>
        <div className="text-5xl mb-4 mt-2">{item.icon}</div>
        <div className="flex items-center gap-2 mb-3 flex-wrap">
          <span className={`text-[10px] font-bold px-2.5 py-1 rounded-full ${typeConfig.bg} ${typeConfig.text}`}>{typeConfig.label}</span>
          {item.thema && <span className="text-[10px] bg-white/20 text-white px-2.5 py-1 rounded-full font-semibold">{item.thema}</span>}
          {isPersonal && <span className="text-[10px] bg-white/20 text-white px-2.5 py-1 rounded-full font-semibold">✨ Persoonlijk</span>}
        </div>
        <h1 className="text-xl font-bold text-white leading-snug">{item.title}</h1>
        <p className="text-white/60 text-xs mt-2">
          {isPersonal
            ? `~2 min · ${personalFormat === 'podcast' ? 'AI-podcast' : 'AI-samenvatting'}`
            : `${item.duration ?? ''} · ${new Date(item.created_at).toLocaleDateString('nl', { day: 'numeric', month: 'long', year: 'numeric' })}`}
        </p>
      </div>

      {/* Player — shown for podcast (personal always, general if podcast type) */}
      {showPodcastPlayer && (
        <div className="mx-5 mt-5 bg-white rounded-2xl border border-slate-100 p-4 shadow-sm shrink-0">
          <div className="flex items-center gap-4">
            <button onClick={togglePlay} disabled={!audioReady && !playing}
              className="w-12 h-12 rounded-full bg-blue-900 flex items-center justify-center text-white hover:bg-blue-800 transition-colors shrink-0 active:scale-95 disabled:opacity-50">
              {loadingAudio ? (
                <span className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : playing ? (
                <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor">
                  <path fillRule="evenodd" d="M6.75 5.25a.75.75 0 0 1 .75-.75H9a.75.75 0 0 1 .75.75v13.5a.75.75 0 0 1-.75.75H7.5a.75.75 0 0 1-.75-.75V5.25Zm7.5 0A.75.75 0 0 1 15 4.5h1.5a.75.75 0 0 1 .75.75v13.5a.75.75 0 0 1-.75.75H15a.75.75 0 0 1-.75-.75V5.25Z" clipRule="evenodd" />
                </svg>
              ) : (
                <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5 ml-0.5" viewBox="0 0 24 24" fill="currentColor">
                  <path fillRule="evenodd" d="M4.5 5.653c0-1.427 1.529-2.33 2.779-1.643l11.54 6.347c1.295.712 1.295 2.573 0 3.286L7.28 19.99c-1.25.687-2.779-.217-2.779-1.643V5.653Z" clipRule="evenodd" />
                </svg>
              )}
            </button>

            <div className="flex-1 min-w-0">
              {/* Podcast: speaker indicators */}
              {showPodcastPlayer ? (
                <>
                  <div className="flex items-center gap-2 mb-2 h-5">
                    {playing && currentSpeaker ? (
                      <>
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full transition-all ${currentSpeaker === 'HOST' ? 'bg-blue-100 text-blue-700' : 'bg-violet-100 text-violet-700'}`}>
                          {currentSpeaker === 'HOST' ? '🎙 Host' : '🎤 Gast'}
                        </span>
                        <div className="flex gap-0.5 items-end">
                          {[6, 10, 8, 12, 7].map((h, i) => (
                            <span key={i} className="w-0.5 bg-blue-900 rounded-full animate-bounce" style={{ height: `${h}px`, animationDelay: `${i * 80}ms` }} />
                          ))}
                        </div>
                      </>
                    ) : (
                      <p className="text-xs font-semibold text-slate-700 truncate">{item.title}</p>
                    )}
                  </div>
                  <div className="w-full bg-slate-100 rounded-full h-1.5">
                    <div className="bg-blue-900 h-1.5 rounded-full transition-all duration-500" style={{ width: `${progress}%` }} />
                  </div>
                  {audioError && <p className="text-[10px] text-red-500 mt-1">⚠ {audioError}</p>}
                  {!audioError && <p className="text-[10px] text-slate-400 mt-1">
                    {loadingAudio
                      ? 'Audio voorbereiden via Google TTS…'
                      : playing
                      ? `${currentSpeaker === 'HOST' ? 'Host' : 'Gast'} spreekt · fragment ${currentSegIdx + 1} van ${podcastAudio?.length ?? podcastSegs.length}`
                      : `2 stemmen (Google TTS) · ${podcastAudio?.length ?? podcastSegs.length} fragmenten`}
                  </p>}
                </>
              ) : (
                <>
                  <p className="text-xs font-semibold text-slate-700 mb-2 truncate">{item.title}</p>
                  <div className="w-full bg-slate-100 rounded-full h-1.5">
                    <div className="bg-blue-900 h-1.5 rounded-full transition-all duration-300" style={{ width: `${progress}%` }} />
                  </div>
                  <p className="text-[10px] text-slate-400 mt-1">{playing ? 'Afspelen via spraaksynthese…' : 'Druk op play om voor te laten lezen'}</p>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Body */}
      <div className="px-5 py-6 flex-1">
        {isPersonal ? (
          loadingPersonal ? (
            <div className="flex flex-col items-center gap-3 py-16">
              <div className={`w-8 h-8 border-2 border-t-transparent rounded-full animate-spin ${personalFormat === 'podcast' ? 'border-violet-600' : 'border-emerald-600'}`} />
              <p className="text-sm text-slate-400">{personalFormat === 'podcast' ? '🎙 AI maakt jouw persoonlijke podcast…' : '✍️ AI maakt jouw persoonlijke samenvatting…'}</p>
            </div>
          ) : personalError ? (
            <div className="bg-red-50 rounded-xl p-4 text-sm text-red-600">⚠ {personalError}</div>
          ) : personalFormat === 'podcast' && podcastSegs.length > 0 ? (
            <div>
              <div className="flex items-center gap-2 mb-5">
                <div className="w-5 h-5 rounded-full bg-violet-700 flex items-center justify-center text-white text-[9px] font-bold shrink-0">🎙</div>
                <p className="text-[11px] font-bold text-violet-700 uppercase tracking-widest">Jouw persoonlijke podcast</p>
              </div>
              {/* Dialogue bubbles */}
              <div className="space-y-3">
                {podcastSegs.map((seg, i) => (
                  <div key={i} className={`flex gap-2.5 ${seg.speaker === 'GAST' ? 'flex-row-reverse' : ''}`}>
                    <div className={`w-7 h-7 rounded-full flex items-center justify-center text-[11px] shrink-0 font-bold ${seg.speaker === 'HOST' ? 'bg-blue-100 text-blue-700' : 'bg-violet-100 text-violet-700'}`}>
                      {seg.speaker === 'HOST' ? 'H' : 'G'}
                    </div>
                    <div className={`flex-1 rounded-2xl px-3.5 py-2.5 ${seg.speaker === 'HOST' ? 'bg-blue-50 rounded-tl-sm' : 'bg-violet-50 rounded-tr-sm'}`}>
                      <p className={`text-[10px] font-bold mb-1 ${seg.speaker === 'HOST' ? 'text-blue-500' : 'text-violet-500'}`}>
                        {seg.speaker === 'HOST' ? '🎙 Host' : '🎤 Gast'}
                      </p>
                      <p className="text-sm text-slate-700 leading-snug">{seg.text}</p>
                    </div>
                  </div>
                ))}
              </div>
              <div className="mt-6 pt-5 border-t border-slate-100 text-center">
                <p className="text-[10px] text-slate-400">AI-podcast op basis van het volledige onderzoek</p>
              </div>
            </div>
          ) : personalFormat === 'samenvatting' && personalContent ? (
            <div>
              <div className="flex items-center gap-2 mb-5">
                <div className="w-5 h-5 rounded-full bg-emerald-600 flex items-center justify-center text-white text-[9px] font-bold shrink-0">✍</div>
                <p className="text-[11px] font-bold text-emerald-700 uppercase tracking-widest">Jouw persoonlijke samenvatting</p>
              </div>
              <p className="text-sm text-slate-700 leading-relaxed">{personalContent}</p>
              <div className="mt-6 pt-5 border-t border-slate-100 text-center">
                <p className="text-[10px] text-slate-400">AI-samenvatting op basis van het volledige onderzoek</p>
              </div>
            </div>
          ) : (
            <p className="text-sm text-slate-600 leading-relaxed">{item.summary ?? 'Geen inhoud beschikbaar.'}</p>
          )
        ) : (
          <>
            {item.summary && !item.body && (
              <p className="text-slate-600 text-sm leading-relaxed mb-6">{item.summary}</p>
            )}
            {item.body ? (
              <div className="prose prose-sm max-w-none">
                {item.body.split('\n\n').filter(Boolean).map((para, i) => (
                  <p key={i} className="text-sm leading-relaxed mb-4 text-slate-700">{para}</p>
                ))}
              </div>
            ) : (
              <div className="bg-white rounded-2xl border border-slate-100 p-6 text-center">
                <p className="text-slate-400 text-sm">De redactie voegt hier binnenkort de volledige inhoud toe.</p>
              </div>
            )}
          </>
        )}
      </div>

      <div className="px-5 pb-8 shrink-0">
        <div className="flex items-center gap-2 bg-blue-50 rounded-xl px-4 py-3">
          <span className="text-[10px] font-semibold text-blue-900">✍️ Onderzocht door redactie</span>
          <span className="text-slate-300">—</span>
          <span className="text-[10px] font-semibold text-blue-700">✨ Gepersonaliseerd door AI</span>
        </div>
      </div>
    </div>
  )
}
