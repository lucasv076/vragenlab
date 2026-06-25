import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
)

export async function POST(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const { data: q } = await supabase.from('questions').select('votes').eq('id', id).single()
  const { error } = await supabase
    .from('questions')
    .update({ votes: (q?.votes ?? 0) + 1 })
    .eq('id', id)
  if (error) return NextResponse.json({ error: 'Vote failed' }, { status: 500 })
  return NextResponse.json({ success: true })
}
