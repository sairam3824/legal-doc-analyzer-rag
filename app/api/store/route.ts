import { NextRequest, NextResponse } from 'next/server'
import { getDocument, saveDocument } from '@/lib/document-store'
import {
  enforceRateLimit,
  isInvalidJsonError,
  jsonError,
  logApiError,
  requireApiAuth,
} from '@/lib/api-guards'

interface StoreRequestBody {
  documentId?: string
  text?: string
  documentType?: string
  fileName?: string
  mimeType?: string
  uploadedAt?: string
}

export async function POST(request: NextRequest) {
  const authError = requireApiAuth(request)
  if (authError) return authError

  const rateLimitError = enforceRateLimit(request, {
    key: 'store-post',
    limit: 20,
    windowMs: 60_000,
  })
  if (rateLimitError) return rateLimitError

  try {
    const data = (await request.json()) as StoreRequestBody
    const { documentId, ...documentData } = data
    
    if (!documentId) {
      return jsonError('Document ID required', 400)
    }

    if (!documentData?.text || !documentData?.documentType || !documentData?.fileName) {
      return jsonError('text, documentType, and fileName are required', 400)
    }
    if (documentData.text.length > 1_000_000) {
      return jsonError('Document text exceeds maximum supported length', 400)
    }

    await saveDocument(documentId, {
      text: documentData.text,
      documentType: documentData.documentType,
      fileName: documentData.fileName,
      mimeType: documentData.mimeType,
      uploadedAt: documentData.uploadedAt || new Date().toISOString(),
    })
    
    return NextResponse.json({ success: true })
  } catch (error: unknown) {
    if (isInvalidJsonError(error)) {
      return jsonError('Invalid JSON body', 400)
    }
    logApiError('Store POST', error)
    return jsonError('Failed to store document', 500)
  }
}

export async function GET(request: NextRequest) {
  const authError = requireApiAuth(request)
  if (authError) return authError

  const rateLimitError = enforceRateLimit(request, {
    key: 'store-get',
    limit: 120,
    windowMs: 60_000,
  })
  if (rateLimitError) return rateLimitError

  try {
    const documentId = request.nextUrl.searchParams.get('id')
    const includeText = request.nextUrl.searchParams.get('includeText') === 'true'
    
    if (!documentId) {
      return jsonError('Document ID required', 400)
    }

    const data = await getDocument(documentId)
    
    if (!data) {
      return jsonError('Document not found', 404)
    }

    if (includeText) {
      return NextResponse.json(data)
    }

    return NextResponse.json({
      documentType: data.documentType,
      fileName: data.fileName,
      mimeType: data.mimeType,
      uploadedAt: data.uploadedAt,
    })
  } catch (error: unknown) {
    logApiError('Store GET', error)
    return jsonError('Failed to retrieve document', 500)
  }
}
