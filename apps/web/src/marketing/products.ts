export type ProductKey = 'transporter'

export const products: Array<{
  key: ProductKey
  name: string
  tagline: string
  summary: string
  audience: string
  href: string
  portalHref: string
  cta: string
  highlights: string[]
  modules: string[]
}> = [
  {
    key: 'transporter',
    name: 'TransWeb for Transporters',
    tagline: 'India’s transport documentation desk on the web',
    summary:
      'Create LR / Bilty, invoices, loading slips, hiring notes, POD, ledgers and SIM tracking from one company workspace.',
    audience: 'Transporters · brokers · fleet offices',
    href: '/products/transporter',
    portalHref: '/login',
    cta: 'Open transporter login',
    highlights: [
      'Print-ready multi-copy Lorry Receipts',
      'Invoice from unbilled LRs + party ledger',
      'SIM tracking map on the same desk',
      'Branches, sub-users and reports'
    ],
    modules: [
      'Lorry Receipt / Bilty',
      'Loading Slip',
      'Quotation',
      'Truck Hiring Note',
      'Memo / Transit Pass',
      'POD',
      'Invoice & receipts',
      'SIM Tracking',
      'Attendance'
    ]
  }
]

export function getProduct(key: string) {
  return products.find((p) => p.key === key)
}
