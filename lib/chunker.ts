export interface Chunk {
  text: string
  metadata: {
    section?: string
    clauseNumber?: string
    startIndex: number
  }
}

export function chunkDocument(text: string): Chunk[] {
  const chunks: Chunk[] = []
  
  // Split by common section patterns
  const sectionPattern = /(?:^|\n)(?:\d+\.|\([a-z]\)|\([0-9]+\)|[A-Z][A-Z\s]+:)/gm
  const matches = [...text.matchAll(sectionPattern)]
  
  if (matches.length === 0) {
    // No clear structure, chunk by paragraphs
    const paragraphs = text.split(/\n\n+/)
    paragraphs.forEach((para, idx) => {
      if (para.trim().length > 50) {
        chunks.push({
          text: para.trim(),
          metadata: { startIndex: idx * 500 }
        })
      }
    })
    return chunks
  }
  
  // Process structured sections
  for (let i = 0; i < matches.length; i++) {
    const match = matches[i]
    const startIdx = match.index!
    const endIdx = i < matches.length - 1 ? matches[i + 1].index! : text.length
    const sectionText = text.slice(startIdx, endIdx).trim()
    
    if (sectionText.length > 50) {
      chunks.push({
        text: sectionText,
        metadata: {
          section: match[0].trim(),
          startIndex: startIdx
        }
      })
    }
  }
  
  return chunks
}
