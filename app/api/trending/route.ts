import { NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
)

const STATUS_RANK: Record<string, number> = {
  ingediend: 0, in_beoordeling: 1, onderzoek_gestart: 2, publicatie_gepland: 3, gepubliceerd: 4,
}

export async function GET() {
  const { data, error } = await supabase
    .from('questions')
    .select('*')
    .order('created_at', { ascending: false })

  if (error) return NextResponse.json({ error: 'Failed to fetch' }, { status: 500 })

  const map: Record<string, any[]> = {}
  for (const q of data ?? []) {
    const t = q.thema ?? 'Overig'
    if (!map[t]) map[t] = []
    map[t].push(q)
  }

  const clusters = Object.entries(map).map(([thema, questions]) => {
    const status = questions.reduce((best, q) => {
      const rank = STATUS_RANK[q.status ?? 'ingediend'] ?? 0
      return rank > (STATUS_RANK[best] ?? 0) ? q.status : best
    }, 'ingediend')

    const totalVotes = questions.reduce((sum, q) => sum + (q.votes ?? 0), 0)

    return {
      thema,
      questions,
      status,
      totalVotes,
      totalSubmissions: questions.length,
      representativeId: questions[0]?.id,
    }
  }).sort((a, b) => b.totalVotes - a.totalVotes || b.totalSubmissions - a.totalSubmissions)

  return NextResponse.json({ clusters })
}
