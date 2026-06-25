import { NextRequest, NextResponse } from 'next/server'
import { GoogleGenerativeAI } from '@google/generative-ai'

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!)

export async function POST(req: NextRequest) {
  try {
    const { thema, questions }: { thema: string; questions: string[] } = await req.json()

    const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' })

    const questionsList = questions.map((q, i) => `${i + 1}. ${q}`).join('\n')

    const prompt = `Schrijf een podcast-script voor Vragenlab over het thema "${thema}".

Deze vragen kwamen binnen van jongeren (18–24):
${questionsList}

Schrijf een informatief podcast-script van 3–4 minuten (ca. 500–600 woorden).

Gebruik deze structuur met de exacte markeringen:
[INTRO] - Pakkende opening die aansluit bij de vragen van jongeren
[KERN] - Wat willen jongeren precies weten? Verwoord de kern van de vragen
[ACHTERGROND] - Geef context en uitleg: waarom speelt dit?
[FEITEN] - 2–3 concrete punten of feiten over dit onderwerp
[CONCLUSIE] - Wat betekent dit voor jongeren van 18–24?
[OUTRO] - Afsluiting met een reflectievraag of call-to-action

Schrijf in casual, journalistieke taal. Gebruik "jij/je". Schrijf als zou een presentator dit inspreken. Geen bullet points, gewone lopende zinnen.`

    const result = await model.generateContent(prompt)
    const script = result.response.text()

    return NextResponse.json({ script })
  } catch (error) {
    console.error(error)
    return NextResponse.json({ error: 'Podcast generatie mislukt' }, { status: 500 })
  }
}
