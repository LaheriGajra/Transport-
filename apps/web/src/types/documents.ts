export type Letterhead = {
  id: string
  name: string
  email: string
  phone: string | null
  gstin: string | null
  address: string | null
  productName: string
  letterheadNote: string | null
  logoUrl: string | null
}

export type Bilty = {
  id: string
  lrNumber: string
  tripRef: string | null
  issueDate: string | null
  consignor: string
  consignee: string
  origin: string | null
  destination: string | null
  truck: string | null
  transporter: string | null
  goodsDesc: string | null
  packages: string | null
  weight: string | null
  freight: number
  advance: number
  balance?: number
  paidBy: string
  driver: string | null
  driverPhone: string | null
  eway: string | null
  invoiceRef: string | null
  remarks: string | null
  billed: boolean
  status: string
}

export type PaymentDoc = {
  id: string
  paymentNumber: string
  direction: 'RECEIVABLE' | 'PAYABLE'
  docType: string
  partyName: string
  tripRef: string | null
  lrNumber: string | null
  invoiceRef: string | null
  paymentDate: string | null
  amount: number
  mode: string
  status: string
  reference: string | null
  note: string | null
}

export type Attendance = {
  id: string
  recordNumber: string
  attendanceDate: string
  driverName: string
  vehicleNumber: string | null
  status: string
  dailyRate: number
  remarks: string | null
}

export type ReportSummary = {
  stats: {
    lrCount: number
    invoiceCount: number
    loadingCount: number
    freightTotal: number
    invoiceTotal: number
    taxTotal: number
    receivedTotal: number
    paidTotal: number
    expenseTotal: number
  }
  bilties: Array<{ lrNumber: string; date: string | null; consignor: string; route: string; truck: string | null; freight: number; status: string; billed: boolean }>
  invoices: Array<{ invoiceNumber: string; date: string; customer: string; total: number; tax: number; received: number; status: string }>
  loadingSlips: Array<{ slipNumber: string; date: string | null; party: string | null; vehicle: string; status: string }>
}

export type LrCopy = 'Default' | 'Transporter' | 'Consignor' | 'Consignee' | 'Driver'
