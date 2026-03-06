import DocumentUpload from "./components/DocumentUpload"
import { AlertCircle } from "lucide-react"

export default function Home() {
  return (
    <main className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-4xl mx-auto">
          <div className="text-center mb-8">
            <h1 className="text-4xl font-bold text-slate-900 mb-2">
              Legal Document Analyzer
            </h1>
            <p className="text-slate-600">
              AI-powered contract review, risk analysis, and clause extraction
            </p>
          </div>

          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-8 flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-yellow-600 flex-shrink-0 mt-0.5" />
            <div className="text-sm text-yellow-800">
              <strong>Disclaimer:</strong> This tool provides informational analysis only and does not constitute legal advice. 
              Always consult with a qualified attorney for legal matters.
            </div>
          </div>

          <DocumentUpload />
        </div>
      </div>
    </main>
  )
}
