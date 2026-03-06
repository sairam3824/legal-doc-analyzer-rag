'use client'

import { ExtractedClause } from '@/lib/analyzer'
import { AlertTriangle, CheckCircle, XCircle } from 'lucide-react'

interface ClausePanelProps {
  clauses: ExtractedClause[]
}

export default function ClausePanel({ clauses }: ClausePanelProps) {
  const getRiskIcon = (level: string) => {
    switch (level) {
      case 'Low': return <CheckCircle className="w-5 h-5 text-green-600" />
      case 'Medium': return <AlertTriangle className="w-5 h-5 text-yellow-600" />
      case 'High': return <XCircle className="w-5 h-5 text-red-600" />
      default: return null
    }
  }

  const getRiskColor = (level: string) => {
    switch (level) {
      case 'Low': return 'bg-green-50 border-green-200'
      case 'Medium': return 'bg-yellow-50 border-yellow-200'
      case 'High': return 'bg-red-50 border-red-200'
      default: return 'bg-slate-50 border-slate-200'
    }
  }

  return (
    <div className="space-y-4">
      <h2 className="text-xl font-semibold text-slate-900">Extracted Clauses</h2>
      
      {clauses.length === 0 ? (
        <p className="text-slate-600">No clauses extracted yet</p>
      ) : (
        <div className="space-y-3">
          {clauses.map((clause, idx) => (
            <div
              key={idx}
              className={`border rounded-lg p-4 ${getRiskColor(clause.riskLevel)}`}
            >
              <div className="flex items-start justify-between mb-2">
                <div className="flex items-center gap-2">
                  {getRiskIcon(clause.riskLevel)}
                  <h3 className="font-semibold text-slate-900">{clause.type}</h3>
                </div>
                <span className="text-xs text-slate-600">{clause.location}</span>
              </div>
              
              <p className="text-sm text-slate-700 mb-2">{clause.text}</p>
              
              {clause.concerns.length > 0 && (
                <div className="mt-2 pt-2 border-t border-slate-200">
                  <p className="text-xs font-semibold text-slate-700 mb-1">Concerns:</p>
                  <ul className="text-xs text-slate-600 space-y-1">
                    {clause.concerns.map((concern, i) => (
                      <li key={i}>• {concern}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
