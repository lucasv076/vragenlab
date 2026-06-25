import { NextRequest, NextResponse } from 'next/server'
import { GoogleGenerativeAI } from '@google/generative-ai'

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!)

const PROMPTS: Record<string, (thema: string, vragen: string) => string> = {
  artikel: (thema, vragen) => `
Je bent een journalist bij Vragenlab, een nieuwsplatform voor Nederlandse jongeren (18–24).

Jongeren stuurden de volgende vragen in over "${thema}":
${vragen}

Schrijf een journalistiek artikel van 600–800 woorden dat deze vragen beantwoordt.

Regels:
- Geen titels, koppen of opsommingstekens — gewone lopende tekst in alinea's
- Begin direct met een pakkende openingszin
- Journalistieke schrijfstijl: feitelijk, helder, toegankelijk
- Gebruik "je/jij" om de lezer aan te spreken
- Sluit af met een reflectievraag of conclusie
- Schrijf uitsluitend in het Nederlands
`.trim(),

  podcast: (thema, vragen) => `
Je bent scriptschrijver bij Vragenlab voor Nederlandse jongeren (18–24).

Jongeren stuurden de volgende vragen in over "${thema}":
${vragen}

Schrijf een podcast-script van 3–4 minuten (ca. 500–600 woorden spreektekst) als dialoog tussen twee presentatoren.

Gebruik PRECIES deze opmaak — elke spreekbeurt op een aparte regel, sectie-headers op een eigen regel:

[INTRO]
[HOST] Welkom bij Vragenlab! Vandaag duiken we in een onderwerp dat veel jongeren bezighoudt...
[GAST] Precies, en de vragen die we kregen liegen er niet om...
[HOST] Laten we beginnen met de vraag die het vaakst voorbijkwam...
[KERN]
[GAST] Waar het echt om gaat is...
[HOST] Goed punt. En wat betekent dat dan concreet?
[ACHTERGROND]
[HOST] Om dat te begrijpen moeten we even terug naar...
[GAST] Klopt, de context hier is belangrijk...
[FEITEN]
[HOST] We hebben een paar harde cijfers opgezocht...
[GAST] Ja, en die zijn soms best schokkend...
[CONCLUSIE]
[HOST] Oké, wat kunnen jongeren hier nu mee?
[GAST] De kern is eigenlijk...
[OUTRO]
[HOST] Dat was het voor vandaag! Wat vind jij hiervan?
[GAST] Laat het ons weten. Tot de volgende keer!

Regels:
- [HOST] = hoofdpresentator (stelt vragen, geeft structuur)
- [GAST] = co-presentator (geeft context, cijfers en duiding)
- Wissel HOST en GAST af, minstens 3 wissels per sectie
- Elke spreekbeurt: 2–3 zinnen, casual spreektaal, gebruik "jij/je"
- ALLEEN regels die beginnen met [HOST] of [GAST] of een sectie-marker — geen losse tekst
`.trim(),

  video: (thema, vragen) => `
Je bent scriptschrijver bij Vragenlab voor Nederlandse jongeren (18–24).

Jongeren stuurden de volgende vragen in over "${thema}":
${vragen}

Schrijf een video-script van 2–3 minuten (ca. 350–450 woorden).

Structuur:
[HOOK] Openingshaak (5–10 seconden, trekt meteen aandacht)
[UITLEG] Hoofdverhaal met beelden erbij beschreven
[FEITEN] 2–3 concrete punten die visueel worden gemaakt
[AFSLUITING] Call-to-action of reflectievraag

Beschrijf bij elke sectie kort welk beeld je ziet (cursief). Schrijf de spreektekst in gewone zinnen.
`.trim(),

  samenvatting: (thema, vragen) => `
Je bent redacteur bij Vragenlab voor Nederlandse jongeren (18–24).

Jongeren stuurden de volgende vragen in over "${thema}":
${vragen}

Schrijf een beknopte samenvatting van 150–200 woorden die antwoord geeft op de kern van deze vragen.

Regels:
- Maximaal 3 alinea's
- Direct en to-the-point
- Gebruik "je/jij"
- Geen overbodige introductie — begin meteen met de kern
- Sluit af met één concrete takeaway
`.trim(),
}

function estimateDuration(text: string, type: string): string {
  const words = text.trim().split(/\s+/).length
  if (type === 'podcast' || type === 'video') {
    const minutes = Math.ceil(words / 130) // ~130 woorden per minuut gesproken
    return `${minutes} min`
  }
  const minutes = Math.ceil(words / 220) // ~220 woorden per minuut gelezen
  return minutes <= 1 ? '1 min' : `${minutes} min`
}

export async function POST(req: NextRequest) {
  try {
    const { thema, questions, type = 'artikel' }: {
      thema: string
      questions: string[]
      type?: string
    } = await req.json()

    const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' })

    const vragenLijst = questions
      .slice(0, 15)
      .map((q, i) => `${i + 1}. ${q}`)
      .join('\n')

    const promptFn = PROMPTS[type] ?? PROMPTS.artikel
    const prompt = promptFn(thema, vragenLijst)

    const result = await model.generateContent(prompt)
    const body = result.response.text().trim()
    const duration = estimateDuration(body, type)

    return NextResponse.json({ body, duration })
  } catch (error) {
    console.error('Content generation error:', error)
    return NextResponse.json({ error: 'Generatie mislukt' }, { status: 500 })
  }
}
