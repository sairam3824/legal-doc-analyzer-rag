import { openai } from './openai-client'
import { Chunk } from './chunker'
import { BM25 } from './bm25'
import { chunkDocument } from './chunker'
import { getDocument } from './document-store'

interface VectorEntry {
  id: string
  text: string
  embedding: number[]
  metadata: any
}

export class InMemoryVectorStore {
  private vectors: Map<string, VectorEntry[]> = new Map()
  private bm25Indexes: Map<string, BM25> = new Map()
  private currentDocId: string | null = null

  async addDocuments(chunks: Chunk[], documentId: string) {
    const texts = chunks.map(c => c.text)
    
    // Get embeddings in batches
    const embeddings = await this.getEmbeddings(texts)
    
    const docVectors = chunks.map((chunk, idx) => ({
      id: `${documentId}-${idx}`,
      text: chunk.text,
      embedding: embeddings[idx],
      metadata: chunk.metadata
    }))
    
    this.vectors.set(documentId, docVectors)
    this.currentDocId = documentId
    
    // Build BM25 index for keyword search
    const bm25 = new BM25()
    bm25.addDocuments(texts)
    this.bm25Indexes.set(documentId, bm25)
  }

  hasDocument(documentId: string): boolean {
    return this.vectors.has(documentId)
  }

  async ensureDocumentIndexed(documentId: string, fallbackText?: string): Promise<boolean> {
    if (this.hasDocument(documentId)) {
      return true
    }

    const sourceText = fallbackText || (await getDocument(documentId))?.text
    if (!sourceText) {
      return false
    }

    const chunks = chunkDocument(sourceText)
    if (chunks.length === 0) {
      return false
    }

    await this.addDocuments(chunks, documentId)
    return true
  }

  setCurrentDocument(documentId: string) {
    this.currentDocId = documentId
  }

  async search(query: string, topK: number = 5, documentId?: string): Promise<Chunk[]> {
    const docId = documentId || this.currentDocId
    if (!docId) return []
    
    const docVectors = this.vectors.get(docId)
    const bm25Index = this.bm25Indexes.get(docId)
    if (!docVectors || docVectors.length === 0) return []
    
    // Hybrid search: combine vector similarity and BM25
    const queryEmbedding = await this.getEmbedding(query)
    
    // Vector similarity scores
    const vectorScores = docVectors.map((v, idx) => ({
      index: idx,
      score: this.cosineSimilarity(queryEmbedding, v.embedding)
    }))
    
    // BM25 keyword scores
    const bm25Scores = bm25Index 
      ? bm25Index.search(query, docVectors.length)
      : []
    
    // Combine scores (weighted average: 70% vector, 30% BM25)
    const maxBm25Score = bm25Scores.length > 0
      ? Math.max(...bm25Scores.map(s => s.score))
      : 1

    const combinedScores = docVectors.map((v, idx) => {
      const vectorScore = vectorScores[idx].score
      const bm25Score = bm25Scores.find(s => s.index === idx)?.score || 0
      const normalizedBM25 = bm25Score / (maxBm25Score || 1)
      
      return {
        index: idx,
        score: 0.7 * vectorScore + 0.3 * normalizedBM25
      }
    })
    
    // Sort by combined score and return top K
    combinedScores.sort((a, b) => b.score - a.score)
    
    return combinedScores.slice(0, topK).map(item => ({
      text: docVectors[item.index].text,
      metadata: docVectors[item.index].metadata
    }))
  }

  private async getEmbedding(text: string): Promise<number[]> {
    const response = await openai.embeddings.create({
      model: 'text-embedding-3-small',
      input: text.slice(0, 8000),
    })
    return response.data[0].embedding
  }

  private async getEmbeddings(texts: string[]): Promise<number[][]> {
    const response = await openai.embeddings.create({
      model: 'text-embedding-3-small',
      input: texts.map(t => t.slice(0, 8000)),
    })
    return response.data.map(d => d.embedding)
  }

  private cosineSimilarity(a: number[], b: number[]): number {
    const dotProduct = a.reduce((sum, val, i) => sum + val * b[i], 0)
    const magnitudeA = Math.sqrt(a.reduce((sum, val) => sum + val * val, 0))
    const magnitudeB = Math.sqrt(b.reduce((sum, val) => sum + val * val, 0))
    if (magnitudeA === 0 || magnitudeB === 0) {
      return 0
    }
    return dotProduct / (magnitudeA * magnitudeB)
  }

  clear(documentId?: string) {
    if (documentId) {
      this.vectors.delete(documentId)
      this.bm25Indexes.delete(documentId)
      if (this.currentDocId === documentId) {
        this.currentDocId = null
      }
    } else {
      this.vectors.clear()
      this.bm25Indexes.clear()
      this.currentDocId = null
    }
  }

  getDocumentText(documentId: string): string {
    const docVectors = this.vectors.get(documentId)
    if (!docVectors) return ''
    return docVectors.map(v => v.text).join('\n\n')
  }
}

// Global instance for simplicity
export const vectorStore = new InMemoryVectorStore()
