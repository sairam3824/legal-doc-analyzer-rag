import { NextRequest, NextResponse } from 'next/server'
import { analyzeDocument } from '@/lib/analyzer'
import { getDocument } from '@/lib/document-store'
import {
  enforceRateLimit,
  isInvalidJsonError,
  jsonError,
  logApiError,
  requireApiAuth,
} from '@/lib/api-guards'

export async function POST(request: NextRequest) {
  const authError = requireApiAuth(request)
  if (authError) return authError

  const rateLimitError = enforceRateLimit(request, {
    key: 'analyze',
    limit: 20,
    windowMs: 60_000,
  })
  if (rateLimitError) return rateLimitError

  try {
    const body = await request.json()
    const { text, documentType, documentId } = body as {
      text?: unknown
      documentType?: unknown
      documentId?: unknown
    }
    const normalizedText = typeof text === 'string' ? text : ''
    
    let sourceText = normalizedText
    let sourceType = typeof documentType === 'string' ? documentType : undefined

    if (!sourceText && typeof documentId === 'string') {
      const stored = await getDocument(documentId)
      sourceText = stored?.text || ''
      sourceType = sourceType || stored?.documentType
    }

    if (!sourceText.trim()) {
      return jsonError('No text provided', 400)
    }
    if (sourceText.length > 1_000_000) {
      return jsonError('Document text exceeds maximum supported length', 400)
    }

    const analysis = await analyzeDocument(sourceText, sourceType || 'General Contract')
    
    return NextResponse.json(analysis)
  } catch (error: unknown) {
    if (isInvalidJsonError(error)) {
      return jsonError('Invalid JSON body', 400)
    }
    logApiError('Analysis', error)
    return jsonError('Failed to analyze document', 500)
  }
}
