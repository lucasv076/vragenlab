'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'

const CATEGORIES = [
  'Politiek', 'Economie', 'Milieu', 'Technologie',
  'Cultuur', 'Sport', 'Gezondheid', 'Internationaal',
]

const TRENDING_PREVIEW = [
  { q: 'Waarom stijgen huurprijzen ondanks nieuwe regelgeving?', thema: 'Politiek', votes: 312 },
  { q: 'Wat doet AI met de arbeidsmarkt voor jongeren?', thema: 'Technologie', votes: 189 },
  { q: 'Hoe eerlijk zijn pensioenen voor generatie Z?', thema: 'Economie', votes: 156 },
]

type Stage = 'form' | 'submitting' | 'done'

export default function InsterenPage() {
  const [stage, setStage] = useState<Stage>('form')
  const [question, setQuestion] = useState('')
  const [category, setCategory] = useState('')
  const [submittedCount, setSubmittedCount] = useState(0)

  useEffect(() => {
    const stored = localStorage.getItem('vl_submitted')
    if (stored) setSubmittedCount(JSON.parse(stored).length)
  }, [])

  const handleSubmit = async () => {
    if (!question.trim()) return
    setStage('submitting')
    try {
      await fetch('/api/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ vraag: question.trim(), thema: category || null }),
      })
      // Save to localStorage for "Mijn activiteit"
      const stored = localStorage.getItem('vl_submitted')
      const prev = stored ? JSON.parse(stored) : []
      localStorage.setItem('vl_submitted', JSON.stringify([
        { vraag: question.trim(), thema: category || null, date: new Date().toISOString() },
        ...prev,
      ]))
      setStage('done')
    } catch {
      setStage('form')
    }
  }

  if (stage === 'done') {
    return (
      <ConfirmationCard
        onReset={() => { setStage('form'); setQuestion(''); setCategory('') }}
      />
    )
  }

  return (
    <div className="flex flex-col min-h-screen">
      {/* Header */}
      <div className="bg-white px-5 pt-14 pb-7 border-b border-slate-100">
        <div className="flex items-center justify-between mb-7">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 bg-blue-900 rounded-lg flex items-center justify-center">
              <span className="text-white text-[11px] font-black tracking-tighter">VL</span>
            </div>
            <span className="text-sm font-bold text-slate-900 tracking-tight">Vragenlab</span>
          </div>
          <button className="w-9 h-9 flex items-center justify-center rounded-full hover:bg-slate-100 transition-colors text-slate-500">
            <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M14.857 17.082a23.848 23.848 0 0 0 5.454-1.31A8.967 8.967 0 0 1 18 9.75V9A6 6 0 0 0 6 9v.75a8.967 8.967 0 0 1-2.312 6.022c1.733.64 3.56 1.085 5.455 1.31m5.714 0a24.255 24.255 0 0 1-5.714 0m5.714 0a3 3 0 1 1-5.714 0" />
            </svg>
          </button>
        </div>
        <h1 className="text-[26px] font-bold text-slate-900 leading-tight tracking-tight">
          Welke vraag verdient<br />onderzoek?
        </h1>
        <p className="text-slate-500 text-sm mt-2 leading-relaxed">
          Jouw vraag kan de basis worden voor een podcast, artikel of video — onderzocht door onze redactie.
        </p>
      </div>

      <div className="flex-1 px-5 py-6 space-y-6">
        {/* Category — optional */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <label className="text-[11px] font-bold text-slate-400 uppercase tracking-widest">
              Categorie
            </label>
            <span className="text-[10px] text-slate-300 font-medium">Optioneel</span>
          </div>
          <div className="flex gap-2 overflow-x-auto pb-1 -mx-5 px-5 no-scrollbar">
            {CATEGORIES.map(cat => (
              <button
                key={cat}
                onClick={() => setCategory(prev => prev === cat ? '' : cat)}
                className={`shrink-0 px-4 py-2 rounded-full text-xs font-semibold transition-all duration-150 ${
                  category === cat
                    ? 'bg-blue-900 text-white shadow-sm'
                    : 'bg-white border border-slate-200 text-slate-600 hover:border-slate-400'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Question input */}
        <div>
          <label className="text-[11px] font-bold text-slate-400 uppercase tracking-widest mb-3 block">
            Jouw vraag of stelling
          </label>
          <div className={`bg-white rounded-2xl border transition-colors duration-150 p-4 ${
            question.length > 0 ? 'border-blue-900' : 'border-slate-200'
          }`}>
            <textarea
              value={question}
              onChange={e => setQuestion(e.target.value)}
              placeholder="Bijv. Waarom stijgen huurprijzen ondanks de nieuwe regelgeving?"
              rows={5}
              maxLength={280}
              autoFocus
              className="w-full text-slate-900 placeholder-slate-400 text-[15px] focus:outline-none resize-none leading-relaxed"
            />
            <div className="flex items-center justify-between mt-2 pt-2 border-t border-slate-100">
              <span className="text-[11px] text-slate-400">Wees zo specifiek mogelijk</span>
              <span className={`text-[11px] font-medium tabular-nums ${
                question.length > 250 ? 'text-amber-500' : 'text-slate-300'
              }`}>
                {question.length}/280
              </span>
            </div>
          </div>
        </div>

        {/* Social proof */}
        {question.length > 15 && (
          <div className="flex items-center gap-3 bg-blue-50 rounded-xl px-4 py-3">
            <div className="flex -space-x-1.5 shrink-0">
              {['bg-blue-300', 'bg-blue-400', 'bg-blue-500'].map((bg, i) => (
                <div key={i} className={`w-6 h-6 rounded-full ${bg} border-2 border-blue-50`} />
              ))}
            </div>
            <p className="text-xs text-slate-600 leading-snug">
              <span className="font-bold text-blue-900">47 anderen</span> stelden een vergelijkbare vraag
            </p>
          </div>
        )}

        {/* Submit */}
        <button
          onClick={handleSubmit}
          disabled={!question.trim() || stage === 'submitting'}
          className="w-full py-4 rounded-2xl bg-blue-900 text-white text-sm font-bold tracking-wide hover:bg-blue-800 active:scale-[0.98] transition-all disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-2"
        >
          {stage === 'submitting' ? (
            <>
              <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              Versturen…
            </>
          ) : 'Verstuur vraag →'}
        </button>

        {submittedCount > 0 && (
          <p className="text-center text-xs text-slate-400">
            Jij stuurde al {submittedCount} {submittedCount === 1 ? 'vraag' : 'vragen'} in
          </p>
        )}
      </div>

      {/* Trending preview */}
      <div className="px-5 pb-8">
        <div className="flex items-center justify-between mb-4">
          <p className="text-[11px] font-bold text-slate-400 uppercase tracking-widest">Trending nu</p>
          <Link href="/trending" className="text-xs font-semibold text-blue-900">Alles zien →</Link>
        </div>
        <div className="space-y-2.5">
          {TRENDING_PREVIEW.map((item, i) => (
            <div key={i} className="bg-white rounded-xl border border-slate-100 p-4 flex items-center gap-3">
              <span className="text-2xl font-black text-slate-100 w-6 text-center shrink-0 tabular-nums">{i + 1}</span>
              <div className="flex-1 min-w-0">
                <p className="text-xs text-slate-700 leading-snug font-medium line-clamp-2">{item.q}</p>
                <div className="flex items-center gap-2 mt-1.5">
                  <span className="text-[10px] bg-blue-50 text-blue-700 px-2 py-0.5 rounded-full font-semibold">{item.thema}</span>
                  <span className="text-[10px] text-slate-400 font-medium">{item.votes} stemmen</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

function ConfirmationCard({ onReset }: { onReset: () => void }) {
  return (
    <div className="flex items-center justify-center min-h-screen px-5 bg-slate-50">
      <div className="w-full bg-white rounded-3xl border border-slate-100 shadow-sm p-8 text-center">
        <div className="w-16 h-16 bg-green-50 rounded-full flex items-center justify-center mx-auto mb-5">
          <svg className="w-8 h-8 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
          </svg>
        </div>
        <h2 className="text-xl font-bold text-slate-900 mb-2 tracking-tight">Vraag ingediend</h2>
        <p className="text-slate-500 text-sm leading-relaxed mb-7">
          Bedankt voor je inzending. Binnen 5 dagen hoor je of jouw vraag wordt opgepakt door de redactie.
        </p>
        <div className="bg-slate-50 rounded-2xl p-5 mb-7 text-left space-y-3">
          <p className="text-[11px] font-bold text-slate-400 uppercase tracking-widest">Wat gebeurt er nu?</p>
          {[
            'De redactie beoordeelt je vraag',
            'Bij voldoende inzendingen starten we onderzoek',
            'Jij ontvangt persoonlijke content bij publicatie',
          ].map((step, i) => (
            <div key={i} className="flex items-start gap-3">
              <div className="w-5 h-5 rounded-full bg-blue-100 text-blue-900 text-[10px] font-black flex items-center justify-center shrink-0 mt-0.5">{i + 1}</div>
              <p className="text-xs text-slate-600 leading-relaxed">{step}</p>
            </div>
          ))}
        </div>
        <button onClick={onReset} className="text-sm font-bold text-blue-900 hover:underline underline-offset-2">
          Nog een vraag stellen →
        </button>
      </div>
    </div>
  )
}
