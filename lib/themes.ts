const THEME_KEYWORDS: Record<string, string[]> = {
  'Gaza & Midden-Oosten': ['iran', 'israel', 'gaza', 'hamas', 'palestina', 'midden-oosten', 'syrië', 'irak', 'libanon', 'bombardeer', 'bom', 'raketten', 'conflict', 'oorlog'],
  'Klimaat & Milieu': ['klimaat', 'milieu', 'duurzaam', 'energie', 'stikstof', 'natuur', 'co2', 'opwarming', 'fossiel', 'uitstoot', 'zonnepaneel', 'windmolen'],
  'Wonen & Huren': ['wonen', 'huur', 'huis', 'kamer', 'woningmarkt', 'hypotheek', 'woning', 'betaalbaar', 'starter', 'kopen', 'huurprijs'],
  'Werk & Economie': ['werk', 'baan', 'salaris', 'inflatie', 'geld', 'economie', 'kosten', 'werkloosheid', 'inkomen', 'pensioen', 'levensonderhoud'],
  'Technologie & AI': ['ai', 'kunstmatige intelligentie', 'technologie', 'robot', 'automatisering', 'chatgpt', 'social media', 'algoritme', 'tiktok', 'instagram'],
  'Gezondheid': ['gezondheid', 'mentaal', 'stress', 'zorg', 'burnout', 'alcohol', 'drugs', 'depressie', 'angst', 'welzijn', 'psychisch'],
  'Politiek': ['politiek', 'overheid', 'kabinet', 'partij', 'minister', 'verkiezingen', 'democratie', 'stem', 'beleid', 'tweede kamer'],
  'Onderwijs': ['school', 'studie', 'universiteit', 'hbo', 'onderwijs', 'studieschuld', 'collegegeld', 'stage', 'diploma'],
  'Samenleving': ['discriminatie', 'racisme', 'gender', 'lgbtq', 'diversiteit', 'religie', 'integratie', 'armoede', 'identiteit'],
}

export function detectTheme(text: string): string {
  const lower = text.toLowerCase()
  for (const [theme, keywords] of Object.entries(THEME_KEYWORDS)) {
    if (keywords.some(kw => lower.includes(kw))) return theme
  }
  return 'Overig'
}
