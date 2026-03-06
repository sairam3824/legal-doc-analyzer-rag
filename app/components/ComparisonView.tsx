'use client'

import { useState } from 'react'
import { FileText, ArrowRight } from 'lucide-react'

export default function ComparisonView() {
  const [file1, setFile1] = useState<File | null>(null)
  const [file2, setFile2] = useState<File | null>(null)

  return (
    <div className="bg-white rounded-lg border border-slate-200 p-6">
      <h2 className="text-xl font-semibold text-slate-900 mb-4">
        Document Comparison
      </h2>
      <p className="text-sm text-slate-600 mb-6">
        Upload two versions of a contract to highlight differences
      </p>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="border-2 border-dashed border-slate-300 rounded-lg p-6 text-center">
          <FileText className="w-8 h-8 text-slate-400 mx-auto mb-2" />
          <p className="text-sm font-medium text-slate-700 mb-2">Version 1</p>
          <label className="inline-block px-4 py-2 bg-slate-100 text-slate-700 rounded-lg hover:bg-slate-200 cursor-pointer text-sm">
            Choose File
            <input
              type="file"
              className="hidden"
              accept=".pdf,.docx,.txt"
              onChange={(e) => setFile1(e.target.files?.[0] || null)}
            />
          </label>
          {file1 && <p className="text-xs text-slate-600 mt-2">{file1.name}</p>}
        </div>

        <div className="border-2 border-dashed border-slate-300 rounded-lg p-6 text-center">
          <FileText className="w-8 h-8 text-slate-400 mx-auto mb-2" />
          <p className="text-sm font-medium text-slate-700 mb-2">Version 2</p>
          <label className="inline-block px-4 py-2 bg-slate-100 text-slate-700 rounded-lg hover:bg-slate-200 cursor-pointer text-sm">
            Choose File
            <input
              type="file"
              className="hidden"
              accept=".pdf,.docx,.txt"
              onChange={(e) => setFile2(e.target.files?.[0] || null)}
            />
          </label>
          {file2 && <p className="text-xs text-slate-600 mt-2">{file2.name}</p>}
        </div>
      </div>

      <button
        disabled={!file1 || !file2}
        className="w-full mt-6 px-4 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2"
      >
        Compare Documents
        <ArrowRight className="w-4 h-4" />
      </button>

      <p className="text-xs text-slate-500 mt-4 text-center">
        Feature coming soon: Side-by-side comparison with highlighted changes
      </p>
    </div>
  )
}
