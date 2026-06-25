import { NextRequest, NextResponse } from 'next/server'
import { GoogleGenerativeAI } from '@google/generative-ai'

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!)

export async function POST(req: NextRequest) {
  try {
    const { thema, questions }: { thema: string; questions: string[] } = await req.json()

    const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' })

    const prompt = `Je bent redacteur bij Vragenlab, een journalistiek platform voor jongeren.

Jongeren (18–24) stuurden de volgende ${questions.length} vragen in over het thema "${thema}":
${questions.slice(0, 20).map((q, i) => `${i + 1}. ${q}`).join('\n')}

Formuleer op basis van deze vragen ÉÉN scherpe, journalistieke hoofdvraag die de kern van alle vragen raakt.

Regels:
- Maximaal 15 woorden
- Begin met "Waarom", "Hoe", "Wat" of "In hoeverre"
- Geschikt als titel van een journalistiek onderzoek
- Geen aanhalingstekens, geen punt aan het einde
- Antwoord ALLEEN met de hoofdvraag, niets anders`

    const result = await model.generateContent(prompt)
    const hoofdvraag = result.response.text().trim().replace(/^["']|["']$/g, '')

    return NextResponse.json({ hoofdvraag })
  } catch (error) {
    console.error(error)
    return NextResponse.json({ error: 'Hoofdvraag generatie mislukt' }, { status: 500 })
  }
}
