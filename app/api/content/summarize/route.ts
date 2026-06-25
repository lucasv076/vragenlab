import { NextRequest, NextResponse } from 'next/server'
import { GoogleGenerativeAI } from '@google/generative-ai'

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!)

function buildPrompt(body: string, title: string, thema: string, type: string): string {
  if (type === 'podcast') {
    return `
Je bent scriptschrijver bij Vragenlab voor Nederlandse jongeren (18–24).

Hier is een artikel over "${thema}":
Titel: ${title}

${body.slice(0, 3000)}

Schrijf een mini-podcast van 1,5–2 minuten (ca. 220–260 woorden spreektekst) als dialoog over de kernpunten van dit artikel.

Gebruik PRECIES dit formaat — elke spreekbeurt op een aparte regel:
[HOST] tekst van de presentator
[GAST] tekst van de co-presentator

Regels:
- Wissel HOST en GAST steeds af (minstens 8 wissels totaal)
- [HOST] stelt vragen en geeft structuur
- [GAST] geeft duiding, context en de concrete takeaway
- Casual spreektaal, gebruik "jij/je"
- Vat de 2–3 kernpunten van het artikel samen
- Sluit af met een reflectievraag van de HOST
- ALLEEN regels met [HOST] of [GAST] — geen andere tekst
`.trim()
  }

  return `
Je bent redacteur bij Vragenlab voor Nederlandse jongeren (18–24).

Hier is een journalistiek artikel over "${thema}":
Titel: ${title}

${body.slice(0, 3000)}

Schrijf een persoonlijke samenvatting van 120–150 woorden.

Regels:
- Maximaal 3 korte alinea's
- Haal de 2–3 kernpunten eruit
- Gebruik "je/jij" om de lezer aan te spreken
- Sluit af met één concrete takeaway
- Begin direct — geen intro als "In dit artikel..." of "Dit onderzoek..."
- Schrijf uitsluitend in het Nederlands
`.trim()
}

export async function POST(req: NextRequest) {
  try {
    const { body, title, thema, type = 'samenvatting' }: {
      body: string; title: string; thema: string; type?: string
    } = await req.json()

    const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' })
    const prompt = buildPrompt(body, title, thema, type)
    const result = await model.generateContent(prompt)
    const text = result.response.text().trim()

    if (type === 'podcast') {
      return NextResponse.json({ script: text })
    }
    return NextResponse.json({ summary: text })
  } catch (error) {
    console.error('Summarize error:', error)
    return NextResponse.json({ error: 'Generatie mislukt' }, { status: 500 })
  }
}
