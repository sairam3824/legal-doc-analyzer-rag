'use client'

import { useEffect, useState } from 'react'
import { ArrowLeft, FileText, Download, Loader2 } from 'lucide-react'
import Link from 'next/link'
import RiskDashboard from '@/app/components/RiskDashboard'
import ClausePanel from '@/app/components/ClausePanel'
import ChatInterface from '@/app/components/ChatInterface'
import { AnalysisResult } from '@/lib/analyzer'

interface DocumentSummary {
  documentType: string
  fileName: string
  mimeType?: string
  uploadedAt?: string
}

export default function AnalysisPage({ params }: { params: { id: string } }) {
  const [analysis, setAnalysis] = useState<AnalysisResult | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [exporting, setExporting] = useState(false)
  const [documentData, setDocumentData] = useState<DocumentSummary | null>(null)

  useEffect(() => {
    async function loadAndAnalyze() {
      try {
        // Fetch document data from store
        const storeResponse = await fetch(`/api/store?id=${params.id}`)
        if (!storeResponse.ok) throw new Error('Document not found')
        
        const docData = await storeResponse.json()
        setDocumentData(docData)

        // Analyze document
        const response = await fetch('/api/analyze', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ 
            documentId: params.id,
            documentType: docData.documentType,
          }),
        })

        if (!response.ok) throw new Error('Analysis failed')

        const data = await response.json()
        setAnalysis(data)
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : 'Unable to analyze document'
        setError(message)
      } finally {
        setLoading(false)
      }
    }

    loadAndAnalyze()
  }, [params.id])

  const handleExport = async () => {
    if (!analysis || !documentData) return
    
    setExporting(true)
    try {
      const response = await fetch('/api/export', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          analysis,
          documentType: documentData.documentType,
          fileName: documentData.fileName,
        }),
      })

      if (!response.ok) throw new Error('Export failed')

      const blob = await response.blob()
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `legal-analysis-${params.id}.md`
      document.body.appendChild(a)
      a.click()
      window.URL.revokeObjectURL(url)
      document.body.removeChild(a)
    } catch (err) {
      console.error('Export error:', err)
      alert('Failed to export report')
    } finally {
      setExporting(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-12 h-12 text-blue-600 animate-spin mx-auto mb-4" />
          <p className="text-slate-600">Analyzing document...</p>
        </div>
      </div>
    )
  }

  if (error || !analysis || !documentData) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 flex items-center justify-center">
        <div className="text-center">
          <p className="text-red-600 mb-4">Error: {error || 'No analysis data'}</p>
          <Link href="/" className="text-blue-600 hover:underline">
            Return to upload
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
      <div className="container mx-auto px-4 py-8">
        <div className="mb-6">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-slate-600 hover:text-slate-900 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to upload
          </Link>
        </div>

        <div className="bg-white rounded-lg border border-slate-200 p-6 mb-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <FileText className="w-8 h-8 text-blue-600" />
              <div>
                <h1 className="text-2xl font-bold text-slate-900">Document Analysis</h1>
                <p className="text-slate-600">
                  {documentData.fileName} • {documentData.documentType}
                </p>
              </div>
            </div>
            <button 
              onClick={handleExport}
              disabled={exporting}
              className="flex items-center gap-2 px-4 py-2 bg-slate-100 text-slate-700 rounded-lg hover:bg-slate-200 transition-colors disabled:opacity-50"
            >
              {exporting ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Download className="w-4 h-4" />
              )}
              Export Report
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <RiskDashboard
              overallScore={analysis.overallRiskScore}
              clauses={analysis.clauses}
              summary={analysis.summary}
            />
            <ChatInterface documentId={params.id} />
          </div>

          <div className="lg:col-span-1">
            <div className="bg-white rounded-lg border border-slate-200 p-6">
              <ClausePanel clauses={analysis.clauses} />
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
