export interface ClauseTemplate {
  type: string
  standardLanguage: string
  riskFactors: string[]
}

export const standardClauses: ClauseTemplate[] = [
  {
    type: 'Termination',
    standardLanguage: 'Either party may terminate with 30 days written notice',
    riskFactors: ['No termination clause', 'One-sided termination rights', 'Excessive notice period']
  },
  {
    type: 'Liability',
    standardLanguage: 'Liability limited to fees paid in preceding 12 months',
    riskFactors: ['Unlimited liability', 'No liability cap', 'Disproportionate liability']
  },
  {
    type: 'Indemnification',
    standardLanguage: 'Mutual indemnification for third-party claims',
    riskFactors: ['One-sided indemnification', 'Broad indemnification scope', 'No indemnification cap']
  },
  {
    type: 'Confidentiality',
    standardLanguage: 'Confidential information protected for 3-5 years',
    riskFactors: ['Perpetual confidentiality', 'Overly broad definition', 'No exclusions']
  },
  {
    type: 'Intellectual Property',
    standardLanguage: 'Each party retains ownership of pre-existing IP',
    riskFactors: ['IP assignment without compensation', 'Unclear ownership', 'Broad license grants']
  },
  {
    type: 'Payment Terms',
    standardLanguage: 'Payment due within 30 days of invoice',
    riskFactors: ['Upfront payment required', 'No refund provision', 'Automatic price increases']
  },
  {
    type: 'Non-Compete',
    standardLanguage: 'Reasonable geographic and time limitations',
    riskFactors: ['Overly broad restrictions', 'Unlimited duration', 'Unreasonable geography']
  },
  {
    type: 'Governing Law',
    standardLanguage: 'Governed by laws of mutually agreed jurisdiction',
    riskFactors: ['Unfavorable jurisdiction', 'Foreign law application', 'Waiver of jury trial']
  },
  {
    type: 'Dispute Resolution',
    standardLanguage: 'Mediation followed by arbitration or litigation',
    riskFactors: ['Mandatory arbitration only', 'Unfavorable venue', 'Fee-shifting provisions']
  },
  {
    type: 'Force Majeure',
    standardLanguage: 'Excuses performance for unforeseeable events',
    riskFactors: ['No force majeure clause', 'Narrow definition', 'No termination right']
  }
]
