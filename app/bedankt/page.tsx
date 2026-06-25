import Link from 'next/link'

export default function BedanktPage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-white to-white flex items-center justify-center px-4">
      <div className="max-w-md w-full text-center">
        <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
          <svg className="w-8 h-8 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
          </svg>
        </div>
        <h1 className="text-2xl font-bold text-gray-900 mb-3">Bedankt voor je antwoorden!</h1>
        <p className="text-gray-500 mb-8 text-sm leading-relaxed">
          Jouw inzichten helpen onze redactie om nieuws te maken dat echt aansluit bij jongeren zoals jij.
          We nemen jouw vraag serieus.
        </p>
        <Link
          href="/"
          className="text-indigo-600 hover:text-indigo-700 text-sm font-medium underline underline-offset-2"
        >
          ← Nog een keer invullen
        </Link>
      </div>
    </div>
  )
}
