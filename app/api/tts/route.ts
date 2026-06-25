import { NextRequest, NextResponse } from 'next/server'

// Dutch Chirp3-HD voices — Google's newest & most natural-sounding TTS for nl-NL
const VOICES: Record<string, { name: string; speakingRate: number; pitch: number }> = {
  HOST:    { name: 'nl-NL-Chirp3-HD-Charon',  speakingRate: 0.95, pitch: 0.0 }, // male, clear presenter
  GAST:    { name: 'nl-NL-Chirp3-HD-Aoede',   speakingRate: 1.0,  pitch: 0.0 }, // female, natural guest
  DEFAULT: { name: 'nl-NL-Chirp3-HD-Charon',  speakingRate: 0.95, pitch: 0.0 }, // male, articles
}

export async function POST(req: NextRequest) {
  try {
    const { text, speaker = 'DEFAULT' }: { text: string; speaker?: string } = await req.json()

    const apiKey = process.env.GOOGLE_TTS_API_KEY
    if (!apiKey) {
      return NextResponse.json({ error: 'GOOGLE_TTS_API_KEY niet ingesteld in .env.local' }, { status: 500 })
    }

    if (!text?.trim()) {
      return NextResponse.json({ error: 'Geen tekst opgegeven' }, { status: 400 })
    }

    const voice = VOICES[speaker] ?? VOICES.DEFAULT

    const res = await fetch(
      `https://texttospeech.googleapis.com/v1/text:synthesize?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          input: { text: text.slice(0, 4800) }, // Google max is 5000 chars
          voice: { languageCode: 'nl-NL', name: voice.name },
          audioConfig: {
            audioEncoding: 'MP3',
            speakingRate: voice.speakingRate,
            pitch: voice.pitch,
          },
        }),
      }
    )

    if (!res.ok) {
      const err = await res.json().catch(() => ({}))
      console.error('Google TTS error:', err)
      return NextResponse.json(
        { error: err?.error?.message ?? 'TTS generatie mislukt' },
        { status: res.status }
      )
    }

    const data = await res.json()
    return NextResponse.json({ audioContent: data.audioContent as string })
  } catch (error) {
    console.error('TTS route error:', error)
    return NextResponse.json({ error: 'TTS generatie mislukt' }, { status: 500 })
  }
}
