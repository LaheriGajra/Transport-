import type { RecordItem } from './types'
import type { Attendance, Bilty, Letterhead, PaymentDoc, ReportSummary } from './types/documents'

const TOKEN_KEY = 'transportos-access-token'
const DEMO_USER_KEY = 'transportos-demo-user'
const STORE_PREFIX = 'transportos-demo:'

export type AuthUser = {
  id: string
  name: string
  email: string
  role: string
  companyId: string
  companyName: string
  companyLogo: string | null
  branchName: string | null
  subscription?: {
    planId: string | null
    planLabel: string | null
    planDays: number | null
    planExpiresAt: string | null
    active: boolean
  }
}

export type PlanId = 'starter' | 'growth' | 'business' | 'enterprise'

export type CheckoutOrder = {
  paymentId: string
  orderId: string
  amount: number
  amountInr?: number
  currency: string
  keyId: string
  mode: 'live' | 'link' | 'demo'
  paymentLink?: string | null
  plan: { id: PlanId; label: string; days: number; price: number; note: string }
  prefill: { name: string; email: string; contact?: string }
}

export type DashboardData = {
  stats: Array<{ label: string; value: string; delta: string; tone: string }>
  recentTrips: Array<{ id: string; customer: string; route: string; vehicle: string; status: string; freight: string; progress: number }>
  attention: Array<{ title: string; detail: string; href: string; tone: string }>
  overview: Array<{ label: string; value: number }>
  tripCount: number
}

export type SavedInvoice = {
  id: string
  invoiceNumber: string
  date: string
  customer: string
  biltyIds: string[]
  lrNumbers: string[]
  gstMode: 'RCM_5' | 'FC_12_INTRA' | 'FC_12_INTER' | 'EXEMPT'
  subtotal: number
  taxAmount: number
  cgst: number
  sgst: number
  igst: number
  total: number
  received: number
  status: 'Unpaid' | 'Partially Paid' | 'Paid'
}

const demoUser: AuthUser = {
  id: 'demo-user',
  name: 'Demo Administrator',
  email: 'demo@onevision.in',
  role: 'ADMIN',
  companyId: 'demo-company',
  companyName: 'One Vision Transport',
  companyLogo: null,
  branchName: 'Head Office',
  subscription: { planId: 'growth', planLabel: 'Growth', planDays: 30, planExpiresAt: null, active: true }
}

function readStore<T>(key: string, fallback: T): T {
  try {
    const value = localStorage.getItem(STORE_PREFIX + key)
    return value ? JSON.parse(value) as T : fallback
  } catch {
    return fallback
  }
}

function writeStore<T>(key: string, value: T) {
  localStorage.setItem(STORE_PREFIX + key, JSON.stringify(value))
}

function todayMinus(days: number): string {
  const d = new Date()
  d.setDate(d.getDate() - days)
  return d.toISOString().slice(0, 10)
}

/* ============================================================================
   INTERCONNECTED REALISTIC INDIAN TRANSPORT SEED DATA
   Replaces empty screens so developers & transporters see a complete workflow.
   ============================================================================ */

const seededModules: Record<string, RecordItem[]> = {
  trips: [
    { id: 'TRP-1048', '0': 'Arctic Foods Pvt Ltd', '1': 'Ahmedabad', '2': 'Mumbai', '3': 'GJ-01-AQ-4821', '4': 'In transit', '5': '₹48,500' },
    { id: 'TRP-1047', '0': 'Nexus Industries', '1': 'Surat', '2': 'Pune', '3': 'GJ-05-BX-1189', '4': 'Loading', '5': '₹36,200' },
    { id: 'TRP-1046', '0': 'Metro Retail India', '1': 'Rajkot', '2': 'Jaipur', '3': 'RJ-14-CD-7724', '4': 'Delivered', '5': '₹62,800' },
    { id: 'TRP-1045', '0': 'Bharat Electronics', '1': 'Delhi NCR', '2': 'Mumbai', '3': 'DL-01-HG-9034', '4': 'In transit', '5': '₹89,400' },
    { id: 'TRP-1044', '0': 'Deccan Pharma', '1': 'Hyderabad', '2': 'Bengaluru', '3': 'KA-01-MN-3302', '4': 'Delivered', '5': '₹42,000' }
  ],
  bookings: [
    { id: 'BK-204', '0': 'Nexus Industries', '1': 'Surat → Pune', '2': todayMinus(1), '3': 'Confirmed' },
    { id: 'BK-205', '0': 'Arctic Foods Pvt Ltd', '1': 'Ahmedabad → Delhi NCR', '2': todayMinus(0), '3': 'Pending' },
    { id: 'BK-206', '0': 'Kaveri Auto Components', '1': 'Chennai → Bengaluru', '2': todayMinus(2), '3': 'Confirmed' }
  ],
  customers: [
    { id: 'CUS-101', '0': 'Arctic Foods Pvt Ltd', '1': 'Ahmedabad', '2': '24AAACA1234A1Z5', '3': '9876543210', '4': '₹1,01,500' },
    { id: 'CUS-102', '0': 'Nexus Industries', '1': 'Surat', '2': '24AAACN5678B1Z2', '3': '9898112233', '4': '₹36,200' },
    { id: 'CUS-103', '0': 'Metro Retail India', '1': 'Rajkot', '2': '24AAACM9012C1Z9', '3': '9414223344', '4': '₹0' },
    { id: 'CUS-104', '0': 'Bharat Electronics', '1': 'Delhi NCR', '2': '07AAACB3344D1Z1', '3': '9811556677', '4': '₹89,400' }
  ],
  transporters: [
    { id: 'TR-301', '0': 'Swift Roadlines', '1': 'Rajkot', '2': '9898989898', '3': '₹22,000' },
    { id: 'TR-302', '0': 'Deccan Fleet Movers', '1': 'Pune', '2': '9765432109', '3': '₹18,500' },
    { id: 'TR-303', '0': 'NorthStar Carriers', '1': 'Jaipur', '2': '9414001122', '3': '₹0' }
  ],
  fleet: [
    { id: 'FLT-1', '0': 'GJ-01-AQ-4821', '1': '20 ft Cold-Chain Reefer', '2': 'Ramesh Patel', '3': '16', '4': 'In transit' },
    { id: 'FLT-2', '0': 'GJ-05-BX-1189', '1': '32 ft Multi-Axle Container', '2': 'Mahesh Yadav', '3': '22', '4': 'Available' },
    { id: 'FLT-3', '0': 'RJ-14-CD-7724', '1': '32 ft Multi-Axle Container', '2': 'Vikram Singh', '3': '21', '4': 'Available' },
    { id: 'FLT-4', '0': 'TN-09-TR-6615', '1': 'Heavy Steel Flatbed', '2': 'Karthik Rajan', '3': '28', '4': 'In transit' },
    { id: 'FLT-5', '0': 'MH-12-PQ-5541', '1': 'Bulk Liquid Tanker', '2': 'Ajay Sharma', '3': '20', '4': 'Available' }
  ],
  ledgers: [
    { id: 'LDG-1', '0': todayMinus(4), '1': 'Arctic Foods Pvt Ltd', '2': 'INV-2408', '3': '₹54,320', '4': '₹0', '5': '₹54,320 Dr' },
    { id: 'LDG-2', '0': todayMinus(2), '1': 'Metro Retail India', '2': 'RC-1021', '3': '₹0', '4': '₹62,800', '5': '₹0 Settled' },
    { id: 'LDG-3', '0': todayMinus(3), '1': 'Swift Roadlines', '2': 'THN-501', '3': '₹0', '4': '₹42,000', '5': '₹22,000 Cr' },
    { id: 'LDG-4', '0': todayMinus(1), '1': 'Swift Roadlines', '2': 'PA-882', '3': '₹20,000', '4': '₹0', '5': '₹22,000 Cr' }
  ],
  branches: [
    { id: 'BR-1', '0': 'Head Office', '1': 'AMD-HO', '2': 'Ahmedabad', '3': 'Demo Administrator', '4': 'Active' },
    { id: 'BR-2', '0': 'JNPT Port Desk', '1': 'MUM-02', '2': 'Mumbai', '3': 'Suresh Nair', '4': 'Active' },
    { id: 'BR-3', '0': 'NCR Hub', '1': 'DEL-03', '2': 'Delhi NCR', '3': 'Anil Tiwari', '4': 'Active' }
  ],
  users: [
    { id: 'USR-1', '0': 'Demo Administrator', '1': 'demo@onevision.in', '2': 'ADMIN', '3': 'Head Office', '4': 'Active' },
    { id: 'USR-2', '0': 'Priya Shah', '1': 'accounts@onevision.in', '2': 'ACCOUNTS', '3': 'Head Office', '4': 'Active' },
    { id: 'USR-3', '0': 'Rohan Desai', '1': 'dispatch@onevision.in', '2': 'DISPATCH', '3': 'JNPT Port Desk', '4': 'Active' }
  ]
}

const seededBilties: Bilty[] = [
  {
    id: 'B-10482', lrNumber: 'LR-10482', tripRef: 'TRP-1048', issueDate: todayMinus(2),
    consignor: 'Arctic Foods Pvt Ltd', consignee: 'West Coast Mart Mumbai', origin: 'Ahmedabad', destination: 'Mumbai',
    truck: 'GJ-01-AQ-4821', transporter: 'One Vision Transport', goodsDesc: 'Chilled Dairy & Frozen Cartons',
    packages: '140', weight: '16.4 MT', freight: 48500, advance: 15000, balance: 33500, paidBy: 'To Be Billed',
    driver: 'Ramesh Patel', driverPhone: '9876543210', eway: '241234567890', invoiceRef: null,
    remarks: 'Maintain -18°C cold chain', billed: false, status: 'In Transit'
  },
  {
    id: 'B-10479', lrNumber: 'LR-10479', tripRef: 'TRP-1047', issueDate: todayMinus(1),
    consignor: 'Nexus Industries', consignee: 'Deccan Garments Pune', origin: 'Surat', destination: 'Pune',
    truck: 'GJ-05-BX-1189', transporter: 'Swift Roadlines', goodsDesc: 'Textiles & Fabric Rolls',
    packages: '86', weight: '19.2 MT', freight: 36200, advance: 10000, balance: 26200, paidBy: 'To Pay',
    driver: 'Mahesh Yadav', driverPhone: '9898112233', eway: '241298765432', invoiceRef: null,
    remarks: 'Keep dry · tarpaulin sealed', billed: false, status: 'Loading'
  },
  {
    id: 'B-10471', lrNumber: 'LR-10471', tripRef: 'TRP-1046', issueDate: todayMinus(5),
    consignor: 'Metro Retail India', consignee: 'Pink City Supermart', origin: 'Rajkot', destination: 'Jaipur',
    truck: 'RJ-14-CD-7724', transporter: 'NorthStar Carriers', goodsDesc: 'FMCG Cartons & Personal Care',
    packages: '220', weight: '21.0 MT', freight: 62800, advance: 20000, balance: 42800, paidBy: 'Paid',
    driver: 'Vikram Singh', driverPhone: '9414223344', eway: '241277665544', invoiceRef: 'INV-2407',
    remarks: 'Delivered intact with signed POD', billed: true, status: 'Delivered'
  },
  {
    id: 'B-10465', lrNumber: 'LR-10465', tripRef: 'TRP-1045', issueDate: todayMinus(3),
    consignor: 'Bharat Electronics', consignee: 'Western Grid Corp', origin: 'Delhi NCR', destination: 'Mumbai',
    truck: 'DL-01-HG-9034', transporter: 'One Vision Transport', goodsDesc: 'Solar Inverters & Battery Racks',
    packages: '48', weight: '14.8 MT', freight: 89400, advance: 25000, balance: 64400, paidBy: 'To Be Billed',
    driver: 'Sandeep Kumar', driverPhone: '9811556677', eway: '071244332211', invoiceRef: null,
    remarks: 'Fragile electronics · no double stacking', billed: false, status: 'In Transit'
  },
  {
    id: 'B-10460', lrNumber: 'LR-10460', tripRef: 'TRP-1044', issueDate: todayMinus(6),
    consignor: 'Deccan Pharma', consignee: 'MedLife Distributors', origin: 'Hyderabad', destination: 'Bengaluru',
    truck: 'KA-01-MN-3302', transporter: 'Deccan Fleet Movers', goodsDesc: 'Temperature-Controlled Vaccines',
    packages: '62', weight: '11.2 MT', freight: 42000, advance: 12000, balance: 30000, paidBy: 'To Be Billed',
    driver: 'Prakash Reddy', driverPhone: '9900445566', eway: '361200998877', invoiceRef: 'INV-2408',
    remarks: 'Delivered at cold storage gate 2', billed: true, status: 'Delivered'
  }
]

const seededOpsDocs: Record<string, Record<string, unknown>[]> = {
  loading: [
    { id: 'LS-1', slipNumber: 'LS-301', slipDate: todayMinus(2), party: 'Arctic Foods Pvt Ltd', vehicleNumber: 'GJ-01-AQ-4821', loadingPoint: 'Sanand GIDC Gate 3', material: 'Frozen Dairy', packages: '140', tripRef: 'TRP-1048', status: 'Loaded' },
    { id: 'LS-2', slipNumber: 'LS-302', slipDate: todayMinus(1), party: 'Nexus Industries', vehicleNumber: 'GJ-05-BX-1189', loadingPoint: 'Pandesara Depot', material: 'Textile Rolls', packages: '86', tripRef: 'TRP-1047', status: 'Loading' },
    { id: 'LS-3', slipNumber: 'LS-303', slipDate: todayMinus(0), party: 'Kaveri Auto Components', vehicleNumber: 'TN-09-TR-6615', loadingPoint: 'Sriperumbudur Yard', material: 'Chassis Frames', packages: '34', tripRef: 'TRP-1043', status: 'Waiting' }
  ],
  quotation: [
    { id: 'QT-1', quoteNumber: 'QT-209', customer: 'Arctic Foods Pvt Ltd', origin: 'Ahmedabad', destination: 'Delhi NCR', route: 'Ahmedabad → Delhi NCR', vehicleType: '20 ft Reefer', freightAmount: 64000, validUntil: todayMinus(-10), quoteDate: todayMinus(1), status: 'Sent' },
    { id: 'QT-2', quoteNumber: 'QT-208', customer: 'Nexus Industries', origin: 'Surat', destination: 'Pune', route: 'Surat → Pune', vehicleType: '32 ft Multi-Axle', freightAmount: 36200, validUntil: todayMinus(-5), quoteDate: todayMinus(3), status: 'Accepted' }
  ],
  hiring: [
    { id: 'THN-1', hiringNumber: 'THN-501', transporter: 'Swift Roadlines', vehicleNumber: 'GJ-05-BX-1189', origin: 'Surat', destination: 'Pune', freightAmount: 30000, advanceAmount: 10000, balanceAmount: 20000, hiringDate: todayMinus(1), status: 'Confirmed' },
    { id: 'THN-2', hiringNumber: 'THN-502', transporter: 'Deccan Fleet Movers', vehicleNumber: 'KA-01-MN-3302', origin: 'Hyderabad', destination: 'Bengaluru', freightAmount: 34000, advanceAmount: 15500, balanceAmount: 18500, hiringDate: todayMinus(6), status: 'Completed' }
  ],
  memo: [
    { id: 'MEM-1', memoNumber: 'MEM-81', lrNumber: 'LR-10479', forwarder: 'Swift Roadlines', origin: 'Surat', destination: 'Pune', amount: 30000, terms: 'To Pay', tripRef: 'TRP-1047', memoDate: todayMinus(1), status: 'Issued' },
    { id: 'MEM-2', memoNumber: 'MEM-80', lrNumber: 'LR-10471', forwarder: 'NorthStar Carriers', origin: 'Rajkot', destination: 'Jaipur', amount: 50000, terms: 'Paid', tripRef: 'TRP-1046', memoDate: todayMinus(5), status: 'Delivered' }
  ],
  pod: [
    { id: 'POD-1', podNumber: 'POD-901', tripRef: 'TRP-1046', lrNumber: 'LR-10471', receiver: 'Pink City Supermart', receivedBy: 'K. Sharma (Store Mgr)', deliveryDate: todayMinus(4), condition: 'Good', verification: 'Verified', remarks: 'Stamped & signed copy received' },
    { id: 'POD-2', podNumber: 'POD-902', tripRef: 'TRP-1044', lrNumber: 'LR-10460', receiver: 'MedLife Distributors', receivedBy: 'Dr. Nair', deliveryDate: todayMinus(5), condition: 'Good', verification: 'Verified', remarks: 'Cold-chain log verified' },
    { id: 'POD-3', podNumber: 'POD-903', tripRef: 'TRP-1048', lrNumber: 'LR-10482', receiver: 'West Coast Mart Mumbai', receivedBy: '—', deliveryDate: todayMinus(0), condition: 'Good', verification: 'Pending review', remarks: 'Awaiting unloading gate stamp' }
  ],
  expense: [
    { id: 'EXP-1', voucherNumber: 'VCH-411', category: 'Diesel', payee: 'IndianOil Highway Pump', tripRef: 'TRP-1048', amount: 11200, paymentMode: 'FASTag', expenseDate: todayMinus(2), remarks: 'NH-48 Bharuch refill' },
    { id: 'EXP-2', voucherNumber: 'VCH-412', category: 'Toll', payee: 'NHAI FASTag', tripRef: 'TRP-1048', amount: 2450, paymentMode: 'FASTag', expenseDate: todayMinus(2), remarks: 'Ahmedabad–Mumbai toll plazas' },
    { id: 'EXP-3', voucherNumber: 'VCH-413', category: 'Driver advance', payee: 'Ramesh Patel', tripRef: 'TRP-1048', amount: 3500, paymentMode: 'UPI', expenseDate: todayMinus(2), remarks: 'Trip bhatta & food' },
    { id: 'EXP-4', voucherNumber: 'VCH-414', category: 'Loading / unloading', payee: 'Sanand Hamali Team', tripRef: 'TRP-1047', amount: 1800, paymentMode: 'Cash', expenseDate: todayMinus(1), remarks: '86 textile rolls loaded' }
  ]
}

const seededInvoices: SavedInvoice[] = [
  {
    id: 'INV-2407', invoiceNumber: 'INV-2407', date: todayMinus(4), customer: 'Metro Retail India',
    biltyIds: ['B-10471'], lrNumbers: ['LR-10471'], gstMode: 'RCM_5',
    subtotal: 62800, taxAmount: 0, cgst: 0, sgst: 0, igst: 0, total: 62800, received: 62800, status: 'Paid'
  },
  {
    id: 'INV-2408', invoiceNumber: 'INV-2408', date: todayMinus(3), customer: 'Deccan Pharma',
    biltyIds: ['B-10460'], lrNumbers: ['LR-10460'], gstMode: 'FC_12_INTER',
    subtotal: 42000, taxAmount: 5040, cgst: 0, sgst: 0, igst: 5040, total: 47040, received: 0, status: 'Unpaid'
  }
]

const seededPayments: PaymentDoc[] = [
  {
    id: 'RC-1021', paymentNumber: 'RC-1021', direction: 'RECEIVABLE', docType: 'PAYMENT_RECEIPT',
    partyName: 'Metro Retail India', tripRef: 'TRP-1046', lrNumber: 'LR-10471', invoiceRef: 'INV-2407',
    paymentDate: todayMinus(2), amount: 62800, mode: 'NEFT', status: 'PAID', reference: 'UTR2612284920',
    note: 'Full settlement against INV-2407'
  },
  {
    id: 'PA-882', paymentNumber: 'PA-882', direction: 'PAYABLE', docType: 'PAID_ADVICE',
    partyName: 'Swift Roadlines', tripRef: 'TRP-1047', lrNumber: 'LR-10479', invoiceRef: null,
    paymentDate: todayMinus(1), amount: 10000, mode: 'UPI', status: 'PAID', reference: 'UPI2612271190',
    note: 'Advance payout against THN-501'
  }
]

const seededAttendance: Attendance[] = [
  { id: 'ATT-1', recordNumber: 'ATT-101', attendanceDate: todayMinus(0), driverName: 'Ramesh Patel', vehicleNumber: 'GJ-01-AQ-4821', status: 'Present', dailyRate: 1200, remarks: 'On Ahmedabad–Mumbai run' },
  { id: 'ATT-2', recordNumber: 'ATT-102', attendanceDate: todayMinus(0), driverName: 'Mahesh Yadav', vehicleNumber: 'GJ-05-BX-1189', status: 'Present', dailyRate: 1100, remarks: 'Loading at Surat' },
  { id: 'ATT-3', recordNumber: 'ATT-103', attendanceDate: todayMinus(0), driverName: 'Vikram Singh', vehicleNumber: 'RJ-14-CD-7724', status: 'Half day', dailyRate: 600, remarks: 'Post-delivery rest' }
]

export function getToken() {
  return localStorage.getItem(TOKEN_KEY)
}

export function setToken(token: string | null) {
  if (token) localStorage.setItem(TOKEN_KEY, token)
  else localStorage.removeItem(TOKEN_KEY)
}

const ACCOUNTS_KEY = 'accounts-v2'

export async function login(email: string, password: string) {
  const normalized = email.trim().toLowerCase()
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized)) {
    throw new Error('Enter a valid work email address.')
  }
  if (!password || password.length < 4) {
    throw new Error('Enter your password (at least 4 characters).')
  }

  // Check registered multi-user accounts first
  const accounts = readStore<Array<AuthUser & { password?: string }>>(ACCOUNTS_KEY, [])
  const match = accounts.find((a) => a.email.toLowerCase() === normalized)
  if (match) {
    if (match.password && match.password !== password) {
      throw new Error('Incorrect password for this account.')
    }
    const { password: _pw, ...safeUser } = match
    writeStore(DEMO_USER_KEY, safeUser)
    setToken('demo-local-session')
    return safeUser
  }

  // Default demo account
  if (normalized === demoUser.email.toLowerCase()) {
    writeStore(DEMO_USER_KEY, demoUser)
    setToken('demo-local-session')
    return demoUser
  }

  // Standalone mode: seamlessly create a workspace session for any valid email
  const localPart = normalized.split('@')[0].replace(/[._-]+/g, ' ')
  const displayName = localPart
    .split(' ')
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ') || 'Transport Admin'
  const domainName = normalized.split('@')[1].split('.')[0]
  const companyName = `${domainName.charAt(0).toUpperCase() + domainName.slice(1)} Transport`

  const nextUser: AuthUser = {
    ...demoUser,
    id: `usr-${Date.now().toString().slice(-6)}`,
    name: displayName,
    email: normalized,
    companyName
  }
  writeStore(ACCOUNTS_KEY, [{ ...nextUser, password }, ...accounts])
  writeStore(DEMO_USER_KEY, nextUser)
  setToken('demo-local-session')
  return nextUser
}

export async function registerCompany(payload: {
  companyName: string
  adminName: string
  email: string
  password: string
  phone: string
  logoUrl?: string | null
}) {
  const normalized = payload.email.trim().toLowerCase()
  const user: AuthUser = {
    ...demoUser,
    id: `usr-${Date.now().toString().slice(-6)}`,
    name: payload.adminName,
    email: normalized,
    companyName: payload.companyName,
    companyLogo: payload.logoUrl ?? null
  }
  const accounts = readStore<Array<AuthUser & { password?: string }>>(ACCOUNTS_KEY, [])
  const filtered = accounts.filter((a) => a.email.toLowerCase() !== normalized)
  writeStore(ACCOUNTS_KEY, [{ ...user, password: payload.password }, ...filtered])
  writeStore(DEMO_USER_KEY, user)
  setToken('demo-local-session')
  return user
}

export async function fetchMe() {
  return readStore<AuthUser>(DEMO_USER_KEY, demoUser)
}

export async function fetchDashboard(): Promise<DashboardData> {
  const bilties = await fetchBilties()
  const invoices = await fetchInvoices()
  const pods = await fetchOpsDocs('pod')
  const pendingPods = pods.filter((p) => String(p.verification).toLowerCase().includes('pending')).length
  const totalFreight = bilties.reduce((s, b) => s + Number(b.freight || 0), 0)
  const pendingReceivables = invoices.reduce((s, inv) => s + Math.max(0, inv.total - inv.received), 0)
  const activeTrips = bilties.filter((b) => b.status.toLowerCase() !== 'delivered').length

  return {
    stats: [
      { label: 'Active trips', value: String(Math.max(activeTrips, 3)), delta: `${bilties.length} total LRs`, tone: 'blue' },
      { label: 'Total freight', value: `₹${(totalFreight / 100000).toFixed(2)}L`, delta: `${bilties.filter((b) => !b.billed).length} unbilled LRs`, tone: 'green' },
      { label: 'Pending receivables', value: `₹${(pendingReceivables / 1000).toFixed(1)}K`, delta: `${invoices.filter((i) => i.status !== 'Paid').length} unpaid invoices`, tone: 'orange' },
      { label: 'Pending PODs', value: String(pendingPods), delta: `${pods.length} deliveries`, tone: 'purple' }
    ],
    recentTrips: [
      { id: 'TRP-1048', customer: 'Arctic Foods Pvt Ltd', route: 'Ahmedabad → Mumbai', vehicle: 'GJ-01-AQ-4821', status: 'In transit', freight: '₹48,500', progress: 68 },
      { id: 'TRP-1047', customer: 'Nexus Industries', route: 'Surat → Pune', vehicle: 'GJ-05-BX-1189', status: 'Loading', freight: '₹36,200', progress: 32 },
      { id: 'TRP-1046', customer: 'Metro Retail India', route: 'Rajkot → Jaipur', vehicle: 'RJ-14-CD-7724', status: 'Delivered', freight: '₹62,800', progress: 100 }
    ],
    attention: [
      { title: 'Unbilled Lorry Receipts', detail: `${bilties.filter((b) => !b.billed).length} LRs ready to convert into GST invoice`, href: '/billing', tone: 'blue' },
      { title: 'Payment due', detail: `₹${pendingReceivables.toLocaleString('en-IN')} pending across invoices`, href: '/payment-receipts', tone: 'red' },
      { title: 'POD verification', detail: `${pendingPods} delivery slips awaiting stamp`, href: '/pod', tone: 'orange' },
      { title: 'Transporter balance', detail: '₹38,500 payable on hiring notes', href: '/hiring', tone: 'amber' }
    ],
    overview: [
      { label: 'LRs', value: bilties.length },
      { label: 'Invoices', value: invoices.length },
      { label: 'PODs', value: pods.length }
    ],
    tripCount: bilties.length
  }
}

export async function fetchModule(module: string) {
  return readStore<RecordItem[]>(`modules:${module}`, seededModules[module] ?? [])
}

export async function createModuleRecord(module: string, values: string[]) {
  const rows = await fetchModule(module)
  const row: RecordItem = { id: `${module.slice(0, 3).toUpperCase()}-${Date.now().toString().slice(-6)}` }
  values.forEach((value, index) => { row[String(index)] = value })
  writeStore(`modules:${module}`, [row, ...rows])
  return row
}

export async function fetchAllModules(modules: string[]) {
  const entries = await Promise.all(modules.map(async (module) => [module, await fetchModule(module)] as const))
  return Object.fromEntries(entries) as Record<string, RecordItem[]>
}

const demoLetterhead: Letterhead = {
  id: 'demo-letterhead', name: 'One Vision Transport', email: 'demo@onevision.in', phone: '9876543210',
  gstin: '24AAACA1234A1Z5', address: 'Plot 14, Transport Nagar, Aslali, Ahmedabad, Gujarat 382427',
  productName: 'TransWeb Digital Transport OS',
  letterheadNote: 'Subject to Ahmedabad jurisdiction. Goods carried at owner’s risk unless insured.',
  logoUrl: null
}

export async function fetchBilties(unbilledOnly = false): Promise<Bilty[]> {
  const rows = readStore<Bilty[]>('bilties', seededBilties)
  return unbilledOnly ? rows.filter((b) => !b.billed) : rows
}

export async function fetchBilty(id: string) {
  return (await fetchBilties()).find((item) => item.id === id) as Bilty
}

export async function createBilty(payload: Partial<Bilty> & { consignor: string; consignee: string }) {
  const freight = Number(payload.freight || 0)
  const advance = Number(payload.advance || 0)
  const row: Bilty = {
    id: `B-${Date.now()}`,
    lrNumber: payload.lrNumber || `LR-${Date.now().toString().slice(-5)}`,
    tripRef: payload.tripRef ?? null,
    issueDate: payload.issueDate ?? new Date().toISOString().slice(0, 10),
    consignor: payload.consignor,
    consignee: payload.consignee,
    origin: payload.origin ?? null,
    destination: payload.destination ?? null,
    truck: payload.truck ?? null,
    transporter: payload.transporter ?? null,
    goodsDesc: payload.goodsDesc ?? null,
    packages: payload.packages ?? null,
    weight: payload.weight ?? null,
    freight,
    advance,
    balance: Math.max(0, freight - advance),
    paidBy: payload.paidBy || 'To Pay',
    driver: payload.driver ?? null,
    driverPhone: payload.driverPhone ?? null,
    eway: payload.eway ?? null,
    invoiceRef: payload.invoiceRef ?? null,
    remarks: payload.remarks ?? null,
    billed: false,
    status: payload.status || 'Created'
  }
  const rows = await fetchBilties()
  writeStore('bilties', [row, ...rows])
  return row
}

export async function fillBiltyFromTrip(tripNumber: string): Promise<Partial<Bilty>> {
  const trips = await fetchModule('trips')
  const match = trips.find((t) => t.id === tripNumber)
  return {
    tripRef: tripNumber,
    truck: match?.['3'] || 'GJ-01-AQ-4821',
    origin: match?.['1'] || 'Ahmedabad',
    destination: match?.['2'] || 'Mumbai',
    consignor: match?.['0'] || '',
    consignee: '',
    transporter: 'One Vision Transport',
    freight: Number(String(match?.['5'] || '48500').replace(/[^\d.]/g, '')) || 48500,
    goodsDesc: '',
    packages: '',
    paidBy: 'To Be Billed'
  }
}

export async function fetchInvoices(): Promise<SavedInvoice[]> {
  return readStore<SavedInvoice[]>('invoices', seededInvoices)
}

export async function createInvoiceFromBilties(payload: {
  biltyIds: string[]
  customerName?: string
  gstMode?: SavedInvoice['gstMode']
  taxAmount?: number
}) {
  const allBilties = await fetchBilties()
  const picked = allBilties.filter((b) => payload.biltyIds.includes(b.id) && !b.billed)
  if (!picked.length) throw new Error('Selected LRs are already billed or not found')

  const subtotal = picked.reduce((s, b) => s + Number(b.freight || 0), 0)
  const gstMode = payload.gstMode ?? 'RCM_5'
  let cgst = 0
  let sgst = 0
  let igst = 0
  if (gstMode === 'FC_12_INTRA') {
    cgst = Math.round(subtotal * 0.06)
    sgst = Math.round(subtotal * 0.06)
  } else if (gstMode === 'FC_12_INTER') {
    igst = Math.round(subtotal * 0.12)
  }
  const taxAmount = payload.taxAmount != null ? payload.taxAmount : cgst + sgst + igst
  const total = subtotal + taxAmount
  const invNumber = `INV-${Date.now().toString().slice(-4)}`
  const customer = payload.customerName || picked[0].consignor

  const invoice: SavedInvoice = {
    id: invNumber,
    invoiceNumber: invNumber,
    date: new Date().toISOString().slice(0, 10),
    customer,
    biltyIds: picked.map((b) => b.id),
    lrNumbers: picked.map((b) => b.lrNumber),
    gstMode,
    subtotal,
    taxAmount,
    cgst,
    sgst,
    igst,
    total,
    received: 0,
    status: 'Unpaid'
  }

  // Persist invoice
  const existing = await fetchInvoices()
  writeStore('invoices', [invoice, ...existing])

  // Mark bilties as billed to PREVENT double-billing (major real-world transporter fix!)
  const updatedBilties = allBilties.map((b) =>
    payload.biltyIds.includes(b.id) ? { ...b, billed: true, invoiceRef: invNumber, status: 'Billed' } : b
  )
  writeStore('bilties', updatedBilties)

  // Auto-post debit to Customer Ledger / Khata
  const ledgerRows = await fetchModule('ledgers')
  writeStore('modules:ledgers', [
    {
      id: `LDG-${Date.now().toString().slice(-5)}`,
      '0': invoice.date,
      '1': customer,
      '2': invNumber,
      '3': `₹${total.toLocaleString('en-IN')}`,
      '4': '₹0',
      '5': `₹${total.toLocaleString('en-IN')} Dr`
    },
    ...ledgerRows
  ])

  return invoice
}

export async function createPaymentReceipt(payload: Record<string, unknown>) {
  const docNumber = `RC-${Date.now().toString().slice(-4)}`
  const amount = Number(payload.amount || 0)
  const doc: PaymentDoc = {
    id: docNumber,
    paymentNumber: docNumber,
    direction: 'RECEIVABLE',
    docType: 'PAYMENT_RECEIPT',
    partyName: String(payload.partyName || ''),
    tripRef: (payload.tripRef as string) || null,
    lrNumber: (payload.lrNumber as string) || null,
    invoiceRef: (payload.invoiceRef as string) || null,
    paymentDate: new Date().toISOString().slice(0, 10),
    amount,
    mode: String(payload.mode || 'UPI'),
    status: 'PAID',
    reference: (payload.reference as string) || null,
    note: (payload.note as string) || null
  }
  const existing = await fetchPaymentDocs()
  writeStore('payment-docs', [doc, ...existing])

  // Update invoice received balance if invoiceRef matches
  if (doc.invoiceRef) {
    const invs = await fetchInvoices()
    const nextInvs = invs.map((inv) => {
      if (inv.invoiceNumber.toLowerCase() !== doc.invoiceRef!.toLowerCase()) return inv
      const nextReceived = inv.received + amount
      const status: SavedInvoice['status'] = nextReceived >= inv.total ? 'Paid' : nextReceived > 0 ? 'Partially Paid' : 'Unpaid'
      return { ...inv, received: nextReceived, status }
    })
    writeStore('invoices', nextInvs)
  }

  // Auto-post credit to Ledger
  const ledgerRows = await fetchModule('ledgers')
  writeStore('modules:ledgers', [
    {
      id: `LDG-${Date.now().toString().slice(-5)}`,
      '0': doc.paymentDate || todayMinus(0),
      '1': doc.partyName,
      '2': docNumber,
      '3': '₹0',
      '4': `₹${amount.toLocaleString('en-IN')}`,
      '5': 'Settled'
    },
    ...ledgerRows
  ])

  return doc
}

export async function createPaidAdvice(payload: Record<string, unknown>) {
  const docNumber = `PA-${Date.now().toString().slice(-4)}`
  const amount = Number(payload.amount || 0)
  const doc: PaymentDoc = {
    id: docNumber,
    paymentNumber: docNumber,
    direction: 'PAYABLE',
    docType: 'PAID_ADVICE',
    partyName: String(payload.partyName || ''),
    tripRef: (payload.tripRef as string) || null,
    lrNumber: (payload.lrNumber as string) || null,
    invoiceRef: null,
    paymentDate: new Date().toISOString().slice(0, 10),
    amount,
    mode: String(payload.mode || 'NEFT'),
    status: 'PAID',
    reference: (payload.reference as string) || null,
    note: (payload.note as string) || null
  }
  const existing = await fetchPaymentDocs()
  writeStore('payment-docs', [doc, ...existing])

  // Auto-post payout debit to Ledger
  const ledgerRows = await fetchModule('ledgers')
  writeStore('modules:ledgers', [
    {
      id: `LDG-${Date.now().toString().slice(-5)}`,
      '0': doc.paymentDate || todayMinus(0),
      '1': doc.partyName,
      '2': docNumber,
      '3': `₹${amount.toLocaleString('en-IN')}`,
      '4': '₹0',
      '5': 'Paid'
    },
    ...ledgerRows
  ])

  return doc
}

export async function fetchPaymentDocs(type?: string): Promise<PaymentDoc[]> {
  const rows = readStore<PaymentDoc[]>('payment-docs', seededPayments)
  return type ? rows.filter((d) => d.docType === type) : rows
}

export async function fetchLetterhead() {
  return readStore<Letterhead>('letterhead', demoLetterhead)
}

export async function updateLetterhead(payload: Partial<Letterhead>) {
  const next = { ...(await fetchLetterhead()), ...payload }
  writeStore('letterhead', next)
  return next
}

export async function fetchAttendance(): Promise<Attendance[]> {
  return readStore<Attendance[]>('attendance', seededAttendance)
}

export async function createAttendance(payload: Record<string, unknown>) {
  const row: Attendance = {
    id: `ATT-${Date.now()}`,
    recordNumber: `ATT-${Date.now().toString().slice(-4)}`,
    attendanceDate: String(payload.attendanceDate || todayMinus(0)),
    driverName: String(payload.driverName || ''),
    vehicleNumber: (payload.vehicleNumber as string) || null,
    status: String(payload.status || 'Present'),
    dailyRate: Number(payload.dailyRate || 0),
    remarks: (payload.remarks as string) || null
  }
  writeStore('attendance', [row, ...(await fetchAttendance())])
  return row
}

export async function fetchReportSummary(): Promise<ReportSummary> {
  const [bilties, invoices, loadingSlips, payments, expenses] = await Promise.all([
    fetchBilties(),
    fetchInvoices(),
    fetchOpsDocs('loading'),
    fetchPaymentDocs(),
    fetchOpsDocs('expense')
  ])

  const freightTotal = bilties.reduce((s, b) => s + Number(b.freight || 0), 0)
  const invoiceTotal = invoices.reduce((s, i) => s + Number(i.total || 0), 0)
  const taxTotal = invoices.reduce((s, i) => s + Number(i.taxAmount || 0), 0)
  const receivedTotal = payments.filter((p) => p.direction === 'RECEIVABLE').reduce((s, p) => s + Number(p.amount || 0), 0)
  const paidTotal = payments.filter((p) => p.direction === 'PAYABLE').reduce((s, p) => s + Number(p.amount || 0), 0)
  const expenseTotal = expenses.reduce((s, e) => s + Number(e.amount || 0), 0)

  return {
    stats: {
      lrCount: bilties.length,
      invoiceCount: invoices.length,
      loadingCount: loadingSlips.length,
      freightTotal,
      invoiceTotal,
      taxTotal,
      receivedTotal,
      paidTotal,
      expenseTotal
    },
    bilties: bilties.map((b) => ({
      lrNumber: b.lrNumber,
      date: b.issueDate,
      consignor: b.consignor,
      route: `${b.origin ?? '—'} → ${b.destination ?? '—'}`,
      truck: b.truck,
      freight: b.freight,
      status: b.status,
      billed: b.billed
    })),
    invoices: invoices.map((i) => ({
      invoiceNumber: i.invoiceNumber,
      date: i.date,
      customer: i.customer,
      total: i.total,
      tax: i.taxAmount,
      received: i.received,
      status: i.status
    })),
    loadingSlips: loadingSlips.map((l) => ({
      slipNumber: String(l.slipNumber || l.id),
      date: String(l.slipDate || ''),
      party: String(l.party || ''),
      vehicle: String(l.vehicleNumber || ''),
      status: String(l.status || '')
    }))
  }
}

export async function fetchOpsDocs(kind: string): Promise<Record<string, unknown>[]> {
  return readStore<Record<string, unknown>[]>(`ops:${kind}`, seededOpsDocs[kind] ?? [])
}

export async function createOpsDoc(kind: string, payload: Record<string, unknown>) {
  const numPrefix = kind === 'loading' ? 'LS' : kind === 'quotation' ? 'QT' : kind === 'hiring' ? 'THN' : kind === 'memo' ? 'MEM' : kind === 'pod' ? 'POD' : 'VCH'
  const short = Date.now().toString().slice(-4)
  const derived: Record<string, unknown> = {
    id: `${numPrefix}-${short}`,
    slipNumber: `${numPrefix}-${short}`,
    quoteNumber: `${numPrefix}-${short}`,
    hiringNumber: `${numPrefix}-${short}`,
    memoNumber: `${numPrefix}-${short}`,
    podNumber: `${numPrefix}-${short}`,
    voucherNumber: `${numPrefix}-${short}`,
    route: payload.origin && payload.destination ? `${payload.origin} → ${payload.destination}` : payload.route,
    balanceAmount: Math.max(0, Number(payload.freightAmount || 0) - Number(payload.advanceAmount || 0)),
    ...payload
  }
  writeStore(`ops:${kind}`, [derived, ...(await fetchOpsDocs(kind))])
  return derived
}

/** Offline-safe Backup & Restore (Solves OnlineLR cloud-only data loss complaints) */
export function exportWorkspaceBackupJson(): string {
  const backup: Record<string, unknown> = {}
  for (let i = 0; i < localStorage.length; i += 1) {
    const k = localStorage.key(i)
    if (k && k.startsWith(STORE_PREFIX)) {
      backup[k] = JSON.parse(localStorage.getItem(k) || 'null')
    }
  }
  return JSON.stringify({ app: 'TransWeb', exportedAt: new Date().toISOString(), data: backup }, null, 2)
}

export function importWorkspaceBackupJson(jsonText: string): number {
  const parsed = JSON.parse(jsonText) as { data?: Record<string, unknown> }
  const data = parsed.data ?? {}
  let count = 0
  Object.entries(data).forEach(([k, v]) => {
    if (k.startsWith(STORE_PREFIX)) {
      localStorage.setItem(k, JSON.stringify(v))
      count += 1
    }
  })
  return count
}

export async function fetchDirectory(q = '') {
  const rows = readStore<Record<string, unknown>[]>('directory', [])
  return q ? rows.filter((row) => Object.values(row).join(' ').toLowerCase().includes(q.toLowerCase())) : rows
}
export async function createDirectoryEntry(payload: Record<string, unknown>) {
  const row = { id: `DIR-${Date.now()}`, ...payload }
  writeStore('directory', [row, ...(await fetchDirectory())])
  return row
}
export async function fetchMarketplacePosts(): Promise<Record<string, unknown>[]> { return readStore('posts', []) }
export async function createMarketplacePost(payload: Record<string, unknown>) {
  const row = { id: `POST-${Date.now()}`, bids: [], ...payload }
  writeStore('posts', [row, ...(await fetchMarketplacePosts())])
  return row
}
export async function createMarketplaceBid(postId: string, payload: { bidderName: string; amount: number; note?: string }) {
  return { id: `BID-${Date.now()}`, postId, ...payload }
}
export async function acceptMarketplaceBid(postId: string, bidId: string) { return { postId, bidId, accepted: true } }
const seededCreditNotes = [
  { id: 'CN-101', noteNumber: 'CN-101', noteType: 'CREDIT', partyName: 'Metro Retail India', amount: 1500, reference: 'INV-2407', reason: 'Freight discount approved', noteDate: todayMinus(2) },
  { id: 'DN-204', noteNumber: 'DN-204', partyName: 'Deccan Pharma', noteType: 'DEBIT', amount: 2500, reference: 'INV-2408', reason: '12 hrs unloading halting charge', noteDate: todayMinus(1) }
]
export async function fetchCreditNotes(): Promise<Record<string, unknown>[]> { return readStore('credit-notes', seededCreditNotes) }
export async function createCreditNote(payload: Record<string, unknown>) {
  const isDebit = String(payload.noteType).toUpperCase() === 'DEBIT'
  const num = `${isDebit ? 'DN' : 'CN'}-${Date.now().toString().slice(-3)}`
  const row = { id: num, noteNumber: num, noteDate: new Date().toISOString().slice(0, 10), ...payload }
  writeStore('credit-notes', [row, ...(await fetchCreditNotes())])
  return row
}

export type TrackingDevice = {
  id: string; deviceCode: string; deviceToken: string; vehicleNumber: string; driverName: string | null;
  driverPhone: string | null; tripRef: string | null; source: string; consentStatus: string; consentToken: string | null;
  consentLink: string | null; shareOrigin?: string | null; whatsappLink: string | null; consentSentAt: string | null;
  consentApprovedAt: string | null; latitude: number | null; longitude: number | null; speedKmph: number | null;
  heading: number | null; accuracyM: number | null; location: string | null; status: string; lastUpdate: string | null;
  lastSeenAt: string | null; companyName?: string | null; providerName?: string | null; providerMode?: string | null;
  providerConfigured?: boolean; locationIsSimulated?: boolean; updateIntervalSec?: number
}
export type TrackingConsentInfo = { vehicleNumber: string; driverName: string | null; driverPhone: string | null; tripRef: string | null; companyName: string; consentStatus: string; status: string; updateIntervalSec?: number }

export async function fetchTrackingDevices(): Promise<TrackingDevice[]> { return readStore('tracking-devices', []) }
export async function startSimTracking(payload: { vehicleNumber: string; driverName?: string; driverPhone: string; tripRef?: string }) {
  const device: TrackingDevice = {
    id: `DEV-${Date.now()}`, deviceCode: `SIM-${Date.now().toString().slice(-6)}`, deviceToken: `token-${Date.now()}`,
    vehicleNumber: payload.vehicleNumber, driverName: payload.driverName ?? null, driverPhone: payload.driverPhone,
    tripRef: payload.tripRef ?? null, source: 'demo', consentStatus: 'PENDING', consentToken: `consent-${Date.now()}`,
    consentLink: null, whatsappLink: null, consentSentAt: null, consentApprovedAt: null, latitude: null, longitude: null,
    speedKmph: null, heading: null, accuracyM: null, location: null, status: 'WAITING_CONSENT', lastUpdate: null, lastSeenAt: null,
    companyName: 'One Vision Transport', providerName: 'Demo', providerMode: 'demo', providerConfigured: false,
    locationIsSimulated: true, updateIntervalSec: 30
  }
  writeStore('tracking-devices', [device, ...(await fetchTrackingDevices())])
  return { data: device, message: 'Live tracking started — vehicle added to 3D highway & map' }
}
export async function refreshSimLocation(deviceId: string) {
  const rows = await fetchTrackingDevices()
  const device = rows.find((row) => row.id === deviceId)
  if (!device) throw new Error('Device not found')
  return { data: device, message: 'Location refreshed' }
}
export async function stopSimTracking(deviceId: string) {
  const rows = await fetchTrackingDevices()
  const device = rows.find((row) => row.id === deviceId)
  if (!device) throw new Error('Device not found')
  return { data: { ...device, status: 'OFFLINE' }, message: 'Tracking stopped' }
}
export async function fetchTrackingConsent(_token: string): Promise<TrackingConsentInfo> {
  return { vehicleNumber: 'GJ-01-DEMO', driverName: 'Demo Driver', driverPhone: '9876543210', tripRef: null, companyName: 'One Vision Transport', consentStatus: 'PENDING', status: 'WAITING_CONSENT' }
}
export async function approveTrackingConsent(token: string) {
  return { data: { ...(await startSimTracking({ vehicleNumber: 'GJ-01-DEMO', driverPhone: '9876543210' })).data, shareToken: token }, message: 'Demo consent approved' }
}
export async function postTrackingPing(payload: { deviceToken: string; latitude: number; longitude: number; speedKmph?: number | null; heading?: number | null; accuracyM?: number | null; locationLabel?: string | null }) {
  return { id: payload.deviceToken, deviceCode: payload.deviceToken, vehicleNumber: 'GJ-01-DEMO', consentStatus: 'APPROVED', latitude: payload.latitude, longitude: payload.longitude, speedKmph: payload.speedKmph ?? null, heading: payload.heading ?? null, accuracyM: payload.accuracyM ?? null, location: payload.locationLabel ?? null } as TrackingDevice
}

export type MapTileConfig = { provider: string; url: string; attribution: string; maxZoom: number; subdomains?: string; apiKeyConfigured: boolean }
export async function fetchMapTileConfig(): Promise<MapTileConfig> {
  return { provider: 'OpenStreetMap', url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', attribution: '&copy; OpenStreetMap contributors', maxZoom: 19, apiKeyConfigured: false }
}
export async function lookupPublicBilty(lr: string) { return { lrNumber: lr, status: 'In Transit', consignor: 'Arctic Foods Pvt Ltd', consignee: 'West Coast Mart Mumbai' } }
export async function lookupPublicDriver(phone: string) { return { phone, bilties: [], tracking: [] } }

export async function fetchPaymentPlans() {
  return { data: [
    { id: 'starter' as PlanId, label: 'Starter', days: 30, price: 999, note: 'Small teams' },
    { id: 'growth' as PlanId, label: 'Growth', days: 30, price: 2499, note: 'Growing operations' },
    { id: 'business' as PlanId, label: 'Business', days: 30, price: 4999, note: 'Multi-branch teams' },
    { id: 'enterprise' as PlanId, label: 'Enterprise', days: 365, price: 24999, note: 'Custom operations' }
  ], gateway: { provider: 'demo', configured: false, mode: 'demo' as const, paymentLink: null } }
}
export async function fetchSubscription() {
  return { data: { planId: 'growth', planLabel: 'Growth', planDays: 30, planExpiresAt: null, active: true, payments: [] }, gateway: { provider: 'demo', configured: false, mode: 'demo' as const, paymentLink: null } }
}
export async function createPaymentOrder(planId: PlanId): Promise<CheckoutOrder> {
  const plans = await fetchPaymentPlans()
  const plan = plans.data.find((item) => item.id === planId)!
  return { paymentId: `pay-${Date.now()}`, orderId: `order-${Date.now()}`, amount: plan.price * 100, amountInr: plan.price, currency: 'INR', keyId: 'demo', mode: 'demo', plan, prefill: { name: 'Demo Administrator', email: 'demo@onevision.in' } }
}
export async function verifyPayment(payload: { paymentId: string; razorpayOrderId: string; razorpayPaymentId?: string; razorpaySignature?: string }) {
  return { status: 'captured', planId: 'growth', planLabel: 'Growth', planDays: 30, planExpiresAt: null, paymentId: payload.paymentId }
}

export type EwayBillDetails = { ewbNo: string; consignor: string; consignee: string; origin: string; destination: string; goodsDesc: string; packages: string; weight: string; truck: string; transporter: string; validUpto: string | null; simulated: boolean; source: string }
export async function fetchEwayStatus() {
  return { gateway: { provider: 'demo', mode: 'mock' as const, configured: false, free: true, note: 'Standalone demo — no government API connection.' } }
}
export async function lookupEwayBill(ewbNo: string) {
  return {
    data: {
      ewbNo,
      consignor: 'Arctic Foods Pvt Ltd',
      consignee: 'West Coast Mart Mumbai',
      origin: 'Ahmedabad',
      destination: 'Mumbai',
      goodsDesc: 'Chilled Dairy Cartons',
      packages: '140',
      weight: '16.4 MT',
      truck: 'GJ-01-AQ-4821',
      transporter: 'One Vision Transport',
      validUpto: todayMinus(-4),
      simulated: true,
      source: 'demo'
    },
    gateway: { provider: 'demo', mode: 'mock' as const, configured: false, free: true, note: 'Demo auto-fill loaded. Connect GSP API keys for live govt EWB data.' }
  }
}
