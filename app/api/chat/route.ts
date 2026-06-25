import { NextRequest, NextResponse } from 'next/server'
import { GoogleGenerativeAI } from '@google/generative-ai'
import { createClient } from '@supabase/supabase-js'
import { detectTheme } from '@/lib/themes'

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!)

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
)

const SYSTEM_PROMPT = `Je bent een vriendelijke assistent voor Vragenlab, een nieuwsplatform voor Nederlandse jongeren (18-24).

Een jongere heeft een vraag ingediend voor de nieuwsredactie. Jouw taak:
1. Lees de vraag
2. Als de vraag te vaag is of meer context nodig heeft, stel dan ÉÉN korte vervolgvraag in informeel Nederlands (jij/je)
3. Als de vraag duidelijk genoeg is, of als er al een antwoord op een vervolgvraag in de conversatie staat, antwoord dan ALLEEN met het woord: KLAAR

Regels:
- Stel maximaal 1 vervolgvraag
- Houd de vervolgvraag kort (max 1 zin)
- Gebruik informeel Nederlands (jij, je, jouw)
- Vraag nooit naar naam, leeftijd of persoonlijke gegevens
- Als er al een antwoord op een vervolgvraag is, reageer altijd met KLAAR`

type Message = { role: 'user' | 'assistant'; content: string }

export async function POST(req: NextRequest) {
  try {
    const { messages }: { messages: Message[] } = await req.json()

    const model = genAI.getGenerativeModel({
      model: 'gemini-2.5-flash',
      systemInstruction: SYSTEM_PROMPT,
    })

    // Map to Gemini history format (all but last message)
    const history = messages.slice(0, -1).map(m => ({
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: m.content }],
    }))

    const chat = model.startChat({ history })
    const result = await chat.sendMessage(messages.at(-1)!.content)
    const reply = result.response.text().trim()
    const done = reply.toUpperCase() === 'KLAAR'

    if (done) {
      const vraag = messages[0].content
      const context = messages.length >= 3 ? messages[2].content : null
      const thema = detectTheme(vraag + ' ' + (context ?? ''))

      await supabase.from('questions').insert([{ vraag, context, thema, conversation: messages }])

      return NextResponse.json({ done: true })
    }

    return NextResponse.json({ done: false, reply })
  } catch (error) {
    console.error(error)
    return NextResponse.json({ error: 'Chat mislukt' }, { status: 500 })
  }
}
