'use client'

import { useState, useEffect } from 'react'
import type { ContentItem } from '@/lib/supabase'

const THEMES = ['Politiek', 'Economie', 'Milieu', 'Technologie', 'Cultuur', 'Sport', 'Gezondheid', 'Internationaal']
const CONTENT_TYPES = ['Artikel', 'Podcast', 'Video', 'Samenvatting']
const LENGTHS = ['Kort (< 5 min)', 'Gemiddeld (5–15 min)', 'Diepgaand (> 15 min)']
const LEVELS = ['Toegankelijk', 'Zakelijk', 'Academisch']

type SubmittedQuestion = { vraag: string; thema: string | null; date: string }

function ChevronRight() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 text-slate-300" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="m8.25 4.5 7.5 7.5-7.5 7.5" />
    </svg>
  )
}

function ToggleSwitch({ checked, onChange }: { checked: boolean; onChange: () => void }) {
  return (
    <button onClick={onChange} className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors duration-200 ${checked ? 'bg-blue-900' : 'bg-slate-200'}`}>
      <span className={`inline-block h-4 w-4 transform rounded-full bg-white shadow-sm transition-transform duration-200 ${checked ? 'translate-x-6' : 'translate-x-1'}`} />
    </button>
  )
}

export default function AccountPage() {
  const [selectedThemes, setSelectedThemes] = useState(['Politiek', 'Economie', 'Technologie'])
  const [selectedTypes, setSelectedTypes] = useState(['Artikel', 'Podcast'])
  const [selectedLength, setSelectedLength] = useState('Gemiddeld (5–15 min)')
  const [selectedLevel, setSelectedLevel] = useState('Toegankelijk')
  const [notifications, setNotifications] = useState({ nieuwOnderzoek: true, statusUpdate: true, persoonlijk: false })
  const [name, setName] = useState('Lezer')
  const [editingName, setEditingName] = useState(false)

  // Real activity from localStorage
  const [myQuestions, setMyQuestions] = useState<SubmittedQuestion[]>([])
  const [savedIds, setSavedIds] = useState<string[]>([])
  const [savedContent, setSavedContent] = useState<ContentItem[]>([])
  const [activityTab, setActivityTab] = useState<'vragen' | 'opgeslagen' | null>(null)

  useEffect(() => {
    const qs = localStorage.getItem('vl_submitted')
    if (qs) setMyQuestions(JSON.parse(qs))

    const saved = localStorage.getItem('vl_saved')
    if (saved) {
      const ids: string[] = JSON.parse(saved)
      setSavedIds(ids)
      if (ids.length > 0) {
        fetch('/api/content')
          .then(r => r.json())
          .then(({ content }) => {
            setSavedContent((content ?? []).filter((c: ContentItem) => ids.includes(c.id)))
          })
      }
    }

    // Load saved preferences
    const storedTypes = localStorage.getItem('vl_pref_types')
    if (storedTypes) { try { setSelectedTypes(JSON.parse(storedTypes)) } catch {} }
  }, [])

  // Persist content type preferences whenever they change
  useEffect(() => {
    localStorage.setItem('vl_pref_types', JSON.stringify(selectedTypes))
  }, [selectedTypes])

  const toggleTheme = (t: string) => setSelectedThemes(prev => prev.includes(t) ? prev.filter(x => x !== t) : [...prev, t])
  const toggleType = (t: string) => setSelectedTypes(prev => prev.includes(t) ? prev.filter(x => x !== t) : [...prev, t])

  return (
    <div className="flex flex-col min-h-screen">
      {/* Header */}
      <div className="bg-white px-5 pt-14 pb-6 border-b border-slate-100">
        <h1 className="text-[26px] font-bold text-slate-900 tracking-tight mb-5">Account</h1>
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-blue-900 to-blue-600 flex items-center justify-center shrink-0">
            <span className="text-white text-xl font-black">{name.charAt(0).toUpperCase()}</span>
          </div>
          <div className="flex-1 min-w-0">
            {editingName ? (
              <input value={name} onChange={e => setName(e.target.value)} onBlur={() => setEditingName(false)} autoFocus className="text-base font-bold text-slate-900 border-b border-blue-900 outline-none w-full bg-transparent" />
            ) : (
              <button onClick={() => setEditingName(true)} className="text-base font-bold text-slate-900 text-left flex items-center gap-1.5 group">
                {name}
                <svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5 text-slate-400 opacity-0 group-hover:opacity-100 transition-opacity" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="m16.862 4.487 1.687-1.688a1.875 1.875 0 1 1 2.652 2.652L6.832 19.82a4.5 4.5 0 0 1-1.897 1.13l-2.685.8.8-2.685a4.5 4.5 0 0 1 1.13-1.897L16.863 4.487Z" />
                </svg>
              </button>
            )}
            <p className="text-xs text-slate-500 mt-0.5">Anonieme lezer · lid sinds mei 2025</p>
          </div>
        </div>
      </div>

      <div className="flex-1 pb-6 space-y-2">

        {/* Activity */}
        <Section title="Mijn activiteit">
          {/* My questions */}
          <button
            onClick={() => setActivityTab(t => t === 'vragen' ? null : 'vragen')}
            className="w-full flex items-center gap-3 px-5 py-4 hover:bg-slate-50 transition-colors"
          >
            <span className="text-base w-6 text-center">❓</span>
            <span className="flex-1 text-sm font-medium text-left text-slate-700">Mijn vragen</span>
            {myQuestions.length > 0 && (
              <span className="px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 text-[10px] font-bold">{myQuestions.length}</span>
            )}
            <ChevronRight />
          </button>

          {activityTab === 'vragen' && (
            <div className="mx-5 mb-4 space-y-2">
              {myQuestions.length === 0 ? (
                <p className="text-xs text-slate-400 py-3 text-center">Je hebt nog geen vragen ingediend</p>
              ) : myQuestions.map((q, i) => (
                <div key={i} className="bg-slate-50 rounded-xl p-3">
                  <p className="text-xs text-slate-700 font-medium leading-snug">{q.vraag}</p>
                  <div className="flex items-center gap-2 mt-1.5">
                    {q.thema && <span className="text-[10px] bg-blue-50 text-blue-700 px-2 py-0.5 rounded-full font-semibold">{q.thema}</span>}
                    <span className="text-[10px] text-slate-400">{new Date(q.date).toLocaleDateString('nl', { day: 'numeric', month: 'short' })}</span>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Saved */}
          <button
            onClick={() => setActivityTab(t => t === 'opgeslagen' ? null : 'opgeslagen')}
            className="w-full flex items-center gap-3 px-5 py-4 hover:bg-slate-50 transition-colors border-t border-slate-50"
          >
            <span className="text-base w-6 text-center">🔖</span>
            <span className="flex-1 text-sm font-medium text-left text-slate-700">Opgeslagen onderzoeken</span>
            {savedIds.length > 0 && (
              <span className="px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 text-[10px] font-bold">{savedIds.length}</span>
            )}
            <ChevronRight />
          </button>

          {activityTab === 'opgeslagen' && (
            <div className="mx-5 mb-4 space-y-2">
              {savedContent.length === 0 ? (
                <p className="text-xs text-slate-400 py-3 text-center">Nog niets opgeslagen in de Feed</p>
              ) : savedContent.map(item => (
                <div key={item.id} className="bg-slate-50 rounded-xl p-3">
                  <p className="text-xs text-slate-700 font-medium leading-snug line-clamp-2">{item.title}</p>
                  <div className="flex items-center gap-2 mt-1.5">
                    {item.thema && <span className="text-[10px] bg-blue-50 text-blue-700 px-2 py-0.5 rounded-full font-semibold">{item.thema}</span>}
                    <span className="text-[10px] text-slate-400 capitalize">{item.type}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Section>

        {/* Themes */}
        <Section title="Interessegebieden">
          <div className="px-5 pb-5">
            <div className="flex gap-2 flex-wrap">
              {THEMES.map(t => (
                <button key={t} onClick={() => toggleTheme(t)} className={`px-3.5 py-2 rounded-full text-xs font-semibold transition-all duration-150 ${selectedThemes.includes(t) ? 'bg-blue-900 text-white' : 'bg-slate-100 text-slate-600'}`}>{t}</button>
              ))}
            </div>
          </div>
        </Section>

        {/* AI preferences */}
        <Section title="AI-voorkeuren" subtitle="Zo personaliseert de AI jouw content">
          <div className="px-5 space-y-5 pb-5">
            <div>
              <p className="text-[11px] font-bold text-slate-400 uppercase tracking-widest mb-2.5">Contenttype</p>
              <div className="flex gap-2 flex-wrap">
                {CONTENT_TYPES.map(t => (
                  <button key={t} onClick={() => toggleType(t)} className={`px-3.5 py-2 rounded-full text-xs font-semibold transition-all duration-150 ${selectedTypes.includes(t) ? 'bg-blue-900 text-white' : 'bg-slate-100 text-slate-600'}`}>{t}</button>
                ))}
              </div>
            </div>
            <div>
              <p className="text-[11px] font-bold text-slate-400 uppercase tracking-widest mb-2.5">Gewenste lengte</p>
              <div className="flex flex-col gap-2">
                {LENGTHS.map(l => (
                  <button key={l} onClick={() => setSelectedLength(l)} className={`flex items-center gap-3 px-4 py-3 rounded-xl text-xs font-semibold text-left transition-all duration-150 ${selectedLength === l ? 'bg-blue-50 border border-blue-200 text-blue-900' : 'bg-slate-100 text-slate-600'}`}>
                    <span className={`w-3.5 h-3.5 rounded-full border-2 flex items-center justify-center shrink-0 ${selectedLength === l ? 'border-blue-900' : 'border-slate-400'}`}>
                      {selectedLength === l && <span className="w-1.5 h-1.5 rounded-full bg-blue-900" />}
                    </span>
                    {l}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <p className="text-[11px] font-bold text-slate-400 uppercase tracking-widest mb-2.5">Taalniveau</p>
              <div className="grid grid-cols-3 gap-2">
                {LEVELS.map(l => (
                  <button key={l} onClick={() => setSelectedLevel(l)} className={`py-2.5 rounded-xl text-xs font-semibold text-center transition-all duration-150 ${selectedLevel === l ? 'bg-blue-900 text-white' : 'bg-slate-100 text-slate-600'}`}>{l}</button>
                ))}
              </div>
            </div>
          </div>
        </Section>

        {/* Notifications */}
        <Section title="Meldingen">
          <div className="px-5 pb-5 space-y-4">
            {[
              { key: 'nieuwOnderzoek', label: 'Nieuw onderzoek gepubliceerd' },
              { key: 'statusUpdate', label: 'Status van mijn vraag gewijzigd' },
              { key: 'persoonlijk', label: 'Persoonlijke aanbevelingen' },
            ].map(({ key, label }) => (
              <div key={key} className="flex items-center justify-between">
                <span className="text-sm text-slate-700 font-medium">{label}</span>
                <ToggleSwitch checked={notifications[key as keyof typeof notifications]} onChange={() => setNotifications(n => ({ ...n, [key]: !n[key as keyof typeof n] }))} />
              </div>
            ))}
          </div>
        </Section>

        <p className="text-center text-[10px] text-slate-300 font-medium pb-4">Vragenlab v1.0 · Journalistiek project Fontys</p>
      </div>
    </div>
  )
}

function Section({ title, subtitle, children }: { title: string; subtitle?: string; children: React.ReactNode }) {
  return (
    <div className="bg-white border-y border-slate-100 mt-4">
      <div className="px-5 pt-5 pb-3">
        <p className="text-[11px] font-bold text-slate-400 uppercase tracking-widest">{title}</p>
        {subtitle && <p className="text-[11px] text-slate-400 mt-0.5">{subtitle}</p>}
      </div>
      {children}
    </div>
  )
}
