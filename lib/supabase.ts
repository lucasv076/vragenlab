import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!

export const supabase = createClient(supabaseUrl, supabaseKey)

export type Question = {
  id: string
  created_at: string
  vraag: string
  context: string | null
  thema: string | null
  status: string
  votes: number
  conversation: { role: 'user' | 'assistant'; content: string }[]
}

export type ContentItem = {
  id: string
  created_at: string
  title: string
  summary: string | null
  type: 'artikel' | 'podcast' | 'video' | 'samenvatting'
  thema: string | null
  duration: string | null
  gradient: string
  icon: string
  published: boolean
  body?: string | null
  hoofdvraag?: string | null
}
