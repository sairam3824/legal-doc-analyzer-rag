import { NextRequest, NextResponse } from 'next/server'
import { randomUUID } from 'crypto'
import { parseDocument, identifyDocumentType } from '@/lib/parser'
import { chunkDocument } from '@/lib/chunker'
import { vectorStore } from '@/lib/vectorstore'
import { saveDocument } from '@/lib/document-store'
import { enforceRateLimit, jsonError, logApiError, requireApiAuth } from '@/lib/api-guards'

const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024

const ALLOWED_MIME_TYPES = new Set([
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'text/plain',
])

const ALLOWED_EXTENSIONS = new Set(['pdf', 'docx', 'txt'])

function getFileExtension(fileName: string): string {
  return fileName.toLowerCase().split('.').pop() || ''
}

export async function POST(request: NextRequest) {
  const authError = requireApiAuth(request)
  if (authError) return authError

  const rateLimitError = enforceRateLimit(request, {
    key: 'upload',
    limit: 10,
    windowMs: 60_000,
  })
  if (rateLimitError) return rateLimitError

  try {
    const formData = await request.formData()
    const fileField = formData.get('file')
    const file = fileField instanceof File ? fileField : null
    
    if (!file) {
      return jsonError('No file provided', 400)
    }

    if (file.size > MAX_FILE_SIZE_BYTES) {
      return NextResponse.json(
        { error: 'File is too large. Maximum supported size is 10MB.' },
        { status: 400 }
      )
    }

    const extension = getFileExtension(file.name)
    const isSupportedFileType =
      ALLOWED_MIME_TYPES.has(file.type) ||
      ALLOWED_EXTENSIONS.has(extension)
    if (!isSupportedFileType) {
      return NextResponse.json(
        { error: 'Unsupported file format. Please upload PDF, DOCX, or TXT.' },
        { status: 400 }
      )
    }

    const buffer = Buffer.from(await file.arrayBuffer())
    const text = await parseDocument(buffer, file.type, file.name)
    if (!text.trim()) {
      return NextResponse.json(
        { error: 'No readable text was found in the uploaded document.' },
        { status: 400 }
      )
    }

    const documentType = identifyDocumentType(text)
    
    // Generate document ID
    const documentId = `doc-${randomUUID()}`
    
    // Chunk and store in vector database
    const chunks = chunkDocument(text)
    if (chunks.length === 0) {
      return NextResponse.json(
        { error: 'Document content is too short to analyze.' },
        { status: 400 }
      )
    }
    await vectorStore.addDocuments(chunks, documentId)

    await saveDocument(documentId, {
      text,
      documentType,
      fileName: file.name,
      mimeType: file.type,
      uploadedAt: new Date().toISOString(),
    })
    
    return NextResponse.json({
      documentId,
      documentType,
      fileName: file.name,
      chunkCount: chunks.length
    })
  } catch (error: unknown) {
    if (error instanceof Error && error.message.includes('Failed to parse document')) {
      return jsonError('Failed to parse document. Please upload a valid PDF, DOCX, or TXT file.', 400)
    }
    logApiError('Upload', error)
    return jsonError('Failed to process document', 500)
  }
}
