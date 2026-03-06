'use client'

import { useEffect } from 'react'
import { AlertCircle } from 'lucide-react'
import Link from 'next/link'

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => {
    console.error(error)
  }, [error])

  const isApiKeyError = error.message.includes('OPENAI_API_KEY')

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white rounded-lg border border-red-200 p-6">
        <div className="flex items-center gap-3 mb-4">
          <AlertCircle className="w-8 h-8 text-red-600" />
          <h2 className="text-xl font-bold text-slate-900">
            {isApiKeyError ? 'Configuration Error' : 'Something went wrong'}
          </h2>
        </div>

        <p className="text-slate-700 mb-4">
          {isApiKeyError ? (
            <>
              OpenAI API key is missing. Please add your API key to the{' '}
              <code className="bg-slate-100 px-2 py-1 rounded text-sm">.env.local</code> file:
              <pre className="mt-2 bg-slate-100 p-3 rounded text-xs overflow-x-auto">
                OPENAI_API_KEY=your_api_key_here
              </pre>
            </>
          ) : (
            error.message || 'An unexpected error occurred'
          )}
        </p>

        <div className="flex gap-3">
          <button
            onClick={reset}
            className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            Try again
          </button>
          <Link
            href="/"
            className="flex-1 px-4 py-2 bg-slate-100 text-slate-700 rounded-lg hover:bg-slate-200 transition-colors text-center"
          >
            Go home
          </Link>
        </div>
      </div>
    </div>
  )
}
