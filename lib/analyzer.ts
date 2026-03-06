import { openai } from './openai-client'
import { standardClauses } from './templates'

export interface ExtractedClause {
  type: string
  text: string
  riskLevel: 'Low' | 'Medium' | 'High'
  concerns: string[]
  location: string
}

export interface AnalysisResult {
  documentType: string
  clauses: ExtractedClause[]
  overallRiskScore: number
  summary: string
}

function normalizeRiskLevel(value: unknown): 'Low' | 'Medium' | 'High' {
  if (value === 'Low' || value === 'Medium' || value === 'High') {
    return value
  }
  const normalized = String(value || '').toLowerCase()
  if (normalized === 'high') return 'High'
  if (normalized === 'medium') return 'Medium'
  return 'Low'
}

function sanitizeClauses(rawClauses: any): ExtractedClause[] {
  if (!Array.isArray(rawClauses)) {
    return []
  }

  return rawClauses
    .filter((item) => item && typeof item === 'object')
    .map((item): ExtractedClause => ({
      type: String(item.type || 'Unknown Clause'),
      text: String(item.text || '').slice(0, 300),
      riskLevel: normalizeRiskLevel(item.riskLevel),
      concerns: Array.isArray(item.concerns) ? item.concerns.map((c: unknown) => String(c)) : [],
      location: String(item.location || 'Not specified'),
    }))
    .filter((clause) => clause.text.trim().length > 0)
}

export async function analyzeDocument(text: string, documentType: string): Promise<AnalysisResult> {
  const clauseTypes = standardClauses.map(c => c.type).join(', ')
  
  const prompt = `Analyze this ${documentType} and extract key legal clauses. For each clause found, assess risk level.

Document:
${text.slice(0, 15000)}

Extract clauses of these types: ${clauseTypes}

Return JSON with this structure:
{
  "clauses": [
    {
      "type": "clause type",
      "text": "exact clause text (max 200 chars)",
      "riskLevel": "Low|Medium|High",
      "concerns": ["concern 1", "concern 2"],
      "location": "section reference"
    }
  ],
  "summary": "brief overall assessment"
}`

  const response = await openai.chat.completions.create({
    model: 'gpt-4o-mini',
    messages: [{ role: 'user', content: prompt }],
    response_format: { type: 'json_object' },
    temperature: 0.3,
  })

  let parsedResult: any = {}
  try {
    parsedResult = JSON.parse(response.choices[0].message.content || '{}')
  } catch {
    parsedResult = {}
  }

  const clauses = sanitizeClauses(parsedResult.clauses)
  
  // Calculate overall risk score
  const riskScores = { Low: 1, Medium: 2, High: 3 }
  const avgRisk = clauses.length > 0
    ? clauses.reduce((sum: number, c: ExtractedClause) => sum + riskScores[c.riskLevel], 0) / clauses.length
    : 1
  
  return {
    documentType,
    clauses,
    overallRiskScore: Math.round((avgRisk / 3) * 100),
    summary: String(parsedResult.summary || 'Analysis complete')
  }
}

export async function answerQuestion(question: string, context: string): Promise<string> {
  const response = await openai.chat.completions.create({
    model: 'gpt-4o-mini',
    messages: [
      {
        role: 'system',
        content: 'You are a legal document assistant. Answer questions based on the provided contract text. Be precise and cite specific clauses. Always remind users this is not legal advice.'
      },
      {
        role: 'user',
        content: `Document:\n${context.slice(0, 12000)}\n\nQuestion: ${question}`
      }
    ],
    temperature: 0.2,
  })

  return response.choices[0].message.content || 'Unable to answer'
}
