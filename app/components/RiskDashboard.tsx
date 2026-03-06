'use client'

import { ExtractedClause } from '@/lib/analyzer'
import { AlertTriangle, CheckCircle, XCircle } from 'lucide-react'

interface RiskDashboardProps {
  overallScore: number
  clauses: ExtractedClause[]
  summary: string
}

export default function RiskDashboard({ overallScore, clauses, summary }: RiskDashboardProps) {
  const riskCounts = {
    Low: clauses.filter(c => c.riskLevel === 'Low').length,
    Medium: clauses.filter(c => c.riskLevel === 'Medium').length,
    High: clauses.filter(c => c.riskLevel === 'High').length,
  }

  const getRiskLabel = (score: number) => {
    if (score < 33) return { label: 'Low Risk', color: 'text-green-600', bg: 'bg-green-100' }
    if (score < 66) return { label: 'Medium Risk', color: 'text-yellow-600', bg: 'bg-yellow-100' }
    return { label: 'High Risk', color: 'text-red-600', bg: 'bg-red-100' }
  }

  const risk = getRiskLabel(overallScore)

  return (
    <div className="bg-white rounded-lg border border-slate-200 p-6">
      <h2 className="text-xl font-semibold text-slate-900 mb-4">Risk Analysis</h2>
      
      <div className="mb-6">
        <div className="flex items-center justify-between mb-2">
          <span className="text-sm font-medium text-slate-700">Overall Risk Score</span>
          <span className={`text-2xl font-bold ${risk.color}`}>{overallScore}%</span>
        </div>
        <div className="w-full bg-slate-200 rounded-full h-3">
          <div
            className={`h-3 rounded-full ${risk.bg}`}
            style={{ width: `${overallScore}%` }}
          />
        </div>
        <p className={`text-sm font-semibold mt-2 ${risk.color}`}>{risk.label}</p>
      </div>

      <div className="grid grid-cols-3 gap-4 mb-6">
        <div className="text-center p-3 bg-green-50 rounded-lg">
          <CheckCircle className="w-6 h-6 text-green-600 mx-auto mb-1" />
          <p className="text-2xl font-bold text-green-600">{riskCounts.Low}</p>
          <p className="text-xs text-slate-600">Low Risk</p>
        </div>
        <div className="text-center p-3 bg-yellow-50 rounded-lg">
          <AlertTriangle className="w-6 h-6 text-yellow-600 mx-auto mb-1" />
          <p className="text-2xl font-bold text-yellow-600">{riskCounts.Medium}</p>
          <p className="text-xs text-slate-600">Medium Risk</p>
        </div>
        <div className="text-center p-3 bg-red-50 rounded-lg">
          <XCircle className="w-6 h-6 text-red-600 mx-auto mb-1" />
          <p className="text-2xl font-bold text-red-600">{riskCounts.High}</p>
          <p className="text-xs text-slate-600">High Risk</p>
        </div>
      </div>

      <div className="pt-4 border-t border-slate-200">
        <h3 className="text-sm font-semibold text-slate-900 mb-2">Summary</h3>
        <p className="text-sm text-slate-700">{summary}</p>
      </div>
    </div>
  )
}
