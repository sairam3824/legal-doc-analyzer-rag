import pdf from 'pdf-parse'
import mammoth from 'mammoth'

export async function parseDocument(buffer: Buffer, fileType: string, fileName: string = ''): Promise<string> {
  try {
    const normalizedType = (fileType || '').toLowerCase()
    const ext = fileName.toLowerCase().split('.').pop()
    const isPdf = normalizedType === 'application/pdf' || ext === 'pdf'
    const isDocx =
      normalizedType === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ||
      ext === 'docx'
    const isTxt = normalizedType.startsWith('text/') || ext === 'txt'

    if (isPdf) {
      const data = await pdf(buffer)
      return data.text
    } else if (isDocx) {
      const result = await mammoth.extractRawText({ buffer })
      return result.value
    } else if (isTxt) {
      return buffer.toString('utf-8')
    }
    throw new Error(`Unsupported file type: ${fileType || 'unknown'} (${fileName || 'no filename'})`)
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    throw new Error(`Failed to parse document: ${message}`)
  }
}

export function identifyDocumentType(text: string): string {
  const lowerText = text.toLowerCase()
  
  if (lowerText.includes('non-disclosure') || lowerText.includes('confidentiality agreement')) {
    return 'NDA'
  } else if (lowerText.includes('employment agreement') || lowerText.includes('employment contract')) {
    return 'Employment Contract'
  } else if (lowerText.includes('lease agreement') || lowerText.includes('rental agreement')) {
    return 'Lease Agreement'
  } else if (lowerText.includes('software as a service') || lowerText.includes('saas agreement')) {
    return 'SaaS Agreement'
  } else if (lowerText.includes('service agreement') || lowerText.includes('master service')) {
    return 'Service Agreement'
  }
  
  return 'General Contract'
}
