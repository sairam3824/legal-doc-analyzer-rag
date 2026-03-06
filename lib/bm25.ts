// Simple BM25 implementation for keyword-based search
export class BM25 {
  private documents: string[] = []
  private documentFrequency: Map<string, number> = new Map()
  private invertedIndex: Map<string, Set<number>> = new Map()
  private avgDocLength: number = 0
  private k1: number = 1.5
  private b: number = 0.75

  addDocuments(docs: string[]) {
    this.documents = docs
    this.buildIndex()
  }

  private tokenize(text: string): string[] {
    return text
      .toLowerCase()
      .replace(/[^\w\s]/g, ' ')
      .split(/\s+/)
      .filter(token => token.length > 2)
  }

  private buildIndex() {
    this.documentFrequency.clear()
    this.invertedIndex.clear()

    let totalLength = 0

    this.documents.forEach((doc, docId) => {
      const tokens = this.tokenize(doc)
      totalLength += tokens.length

      const uniqueTokens = new Set(tokens)
      uniqueTokens.forEach(token => {
        if (!this.invertedIndex.has(token)) {
          this.invertedIndex.set(token, new Set())
        }
        this.invertedIndex.get(token)!.add(docId)

        this.documentFrequency.set(
          token,
          (this.documentFrequency.get(token) || 0) + 1
        )
      })
    })

    this.avgDocLength = totalLength / this.documents.length
  }

  search(query: string, topK: number = 5): Array<{ index: number; score: number }> {
    const queryTokens = this.tokenize(query)
    const scores = new Array(this.documents.length).fill(0)

    queryTokens.forEach(token => {
      const docIds = this.invertedIndex.get(token)
      if (!docIds) return

      const idf = Math.log(
        (this.documents.length - docIds.size + 0.5) / (docIds.size + 0.5) + 1
      )

      docIds.forEach(docId => {
        const doc = this.documents[docId]
        const docTokens = this.tokenize(doc)
        const termFreq = docTokens.filter(t => t === token).length
        const docLength = docTokens.length

        const numerator = termFreq * (this.k1 + 1)
        const denominator =
          termFreq +
          this.k1 * (1 - this.b + this.b * (docLength / this.avgDocLength))

        scores[docId] += idf * (numerator / denominator)
      })
    })

    return scores
      .map((score, index) => ({ index, score }))
      .filter(item => item.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, topK)
  }
}
