import { NextRequest, NextResponse } from 'next/server'
import {
  enforceRateLimit,
  isInvalidJsonError,
  jsonError,
  logApiError,
  requireApiAuth,
} from '@/lib/api-guards'
import { AnalysisResult, ExtractedClause } from '@/lib/analyzer'

interface ExportRequestBody {
  analysis?: AnalysisResult
  documentType?: string
  fileName?: string
}

function sanitizeFileName(fileName: string): string {
  return fileName.replace(/[^a-zA-Z0-9._-]/g, '_')
}

function isExtractedClause(value: unknown): value is ExtractedClause {
  if (!value || typeof value !== 'object') return false
  const clause = value as Record<string, unknown>
  return (
    typeof clause.type === 'string' &&
    typeof clause.text === 'string' &&
    typeof clause.riskLevel === 'string' &&
    Array.isArray(clause.concerns) &&
    typeof clause.location === 'string'
  )
}

function isAnalysisResult(value: unknown): value is AnalysisResult {
  if (!value || typeof value !== 'object') return false
  const analysis = value as Record<string, unknown>
  return (
    typeof analysis.documentType === 'string' &&
    Array.isArray(analysis.clauses) &&
    analysis.clauses.every(isExtractedClause) &&
    typeof analysis.overallRiskScore === 'number' &&
    typeof analysis.summary === 'string'
  )
}

export async function POST(request: NextRequest) {
  const authError = requireApiAuth(request)
  if (authError) return authError

  const rateLimitError = enforceRateLimit(request, {
    key: 'export',
    limit: 30,
    windowMs: 60_000,
  })
  if (rateLimitError) return rateLimitError

  try {
    const body = (await request.json()) as ExportRequestBody
    const { analysis, documentType, fileName } = body
    
    if (!analysis || !isAnalysisResult(analysis)) {
      return jsonError('Valid analysis data is required', 400)
    }

    // Generate markdown report
    const report = generateMarkdownReport(
      analysis,
      typeof documentType === 'string' ? documentType : analysis.documentType,
      typeof fileName === 'string' ? fileName : 'document'
    )
    const safeFileName = sanitizeFileName(fileName || `legal-analysis-${Date.now()}.md`)
    
    return new NextResponse(report, {
      headers: {
        'Content-Type': 'text/markdown',
        'Content-Disposition': `attachment; filename="${safeFileName.endsWith('.md') ? safeFileName : `${safeFileName}.md`}"`,
      },
    })
  } catch (error: unknown) {
    if (isInvalidJsonError(error)) {
      return jsonError('Invalid JSON body', 400)
    }
    logApiError('Export', error)
    return jsonError('Failed to export report', 500)
  }
}

function generateMarkdownReport(
  analysis: AnalysisResult,
  documentType: string,
  fileName: string
): string {
  const { clauses, overallRiskScore, summary } = analysis
  
  let report = `# Legal Document Analysis Report\n\n`
  report += `**Document:** ${fileName || 'Unknown'}\n`
  report += `**Type:** ${documentType}\n`
  report += `**Analysis Date:** ${new Date().toLocaleDateString()}\n`
  report += `**Overall Risk Score:** ${overallRiskScore}%\n\n`
  
  report += `---\n\n`
  report += `## Executive Summary\n\n${summary}\n\n`
  
  report += `---\n\n`
  report += `## Risk Breakdown\n\n`
  
  const riskCounts = {
    Low: clauses.filter((c) => c.riskLevel === 'Low').length,
    Medium: clauses.filter((c) => c.riskLevel === 'Medium').length,
    High: clauses.filter((c) => c.riskLevel === 'High').length,
  }
  
  report += `- **Low Risk Clauses:** ${riskCounts.Low}\n`
  report += `- **Medium Risk Clauses:** ${riskCounts.Medium}\n`
  report += `- **High Risk Clauses:** ${riskCounts.High}\n\n`
  
  report += `---\n\n`
  report += `## Detailed Clause Analysis\n\n`
  
  clauses.forEach((clause, idx: number) => {
    report += `### ${idx + 1}. ${clause.type}\n\n`
    report += `**Risk Level:** ${clause.riskLevel}\n\n`
    report += `**Location:** ${clause.location}\n\n`
    report += `**Text:** ${clause.text}\n\n`
    
    if (clause.concerns && clause.concerns.length > 0) {
      report += `**Concerns:**\n`
      clause.concerns.forEach((concern: string) => {
        report += `- ${concern}\n`
      })
      report += `\n`
    }
    
    report += `---\n\n`
  })
  
  report += `\n\n**Disclaimer:** This analysis is provided for informational purposes only and does not constitute legal advice. Please consult with a qualified attorney for legal matters.\n`
  
  return report
}
