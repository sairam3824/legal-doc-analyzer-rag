import { mkdir, readFile, rename, writeFile } from 'fs/promises'
import path from 'path'

export interface StoredDocument {
  text: string
  documentType: string
  fileName: string
  mimeType?: string
  uploadedAt: string
}

const DOCUMENTS_DIR = path.join(process.cwd(), '.data', 'documents')

function safeDocumentId(documentId: string): string {
  const cleaned = documentId.replace(/[^a-zA-Z0-9_-]/g, '')
  if (!cleaned) {
    throw new Error('Invalid document ID')
  }
  return cleaned
}

function getDocumentPath(documentId: string): string {
  const safeId = safeDocumentId(documentId)
  return path.join(DOCUMENTS_DIR, `${safeId}.json`)
}

async function ensureStoreDir() {
  await mkdir(DOCUMENTS_DIR, { recursive: true })
}

export async function saveDocument(documentId: string, data: StoredDocument): Promise<void> {
  if (!documentId) {
    throw new Error('Document ID is required')
  }
  await ensureStoreDir()

  const filePath = getDocumentPath(documentId)
  const tempPath = `${filePath}.tmp`
  const payload = JSON.stringify(data)

  await writeFile(tempPath, payload, 'utf-8')
  await rename(tempPath, filePath)
}

export async function getDocument(documentId: string): Promise<StoredDocument | null> {
  if (!documentId) {
    return null
  }

  const filePath = getDocumentPath(documentId)
  try {
    const raw = await readFile(filePath, 'utf-8')
    return JSON.parse(raw) as StoredDocument
  } catch (error: any) {
    if (error?.code === 'ENOENT') {
      return null
    }
    throw error
  }
}
