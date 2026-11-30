import { useEffect, useMemo, useState } from 'react'
import { Link, NavLink, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import {
  Activity, ArrowUpRight, Building2, BusFront, ChartNoAxesCombined, Check, ChevronDown,
  CircleHelp, ClipboardList, CreditCard, Download, FileText, IdCard, LayoutDashboard, LogOut,
  MapPin, Menu, Package, Plus, Search, Settings, Share2, ShieldCheck, Truck, Users, Wallet, X
} from 'lucide-react'
import {
  createModuleRecord, fetchAllModules, fetchDashboard, fetchEwayStatus, fetchMe, fetchSubscription, getToken, login, setToken,
  type AuthUser, type DashboardData, type PlanId
} from './api'
import { moduleConfigs } from './data'
import { exportCsv } from './lib/exportCsv'
import type { RecordItem } from './types'
import BiltyPage from './pages/BiltyPage'
import FinanceDocumentsPage from './pages/FinanceDocumentsPage'
import AttendancePage from './pages/AttendancePage'
import ReportsPage from './pages/ReportsPage'
import LetterheadPage from './pages/LetterheadPage'
import OpsDocumentPage from './pages/OpsDocumentPage'
import NetworkExtrasPage from './pages/NetworkExtrasPage'
import TrackingPage from './pages/TrackingPage'
import DriverTrackConsentPage from './pages/DriverTrackConsentPage'
import NumericInput from './components/NumericInput'
import PublicSite from './marketing/PublicSite'
import { marketingPlans } from './marketing/content'
import { isValidGstin, isValidIndianMobile } from './lib/validation'
import { activatePlanAfterPaymentLink, formatPlanAmount, getFallbackPaymentLink, startPlanCheckout } from './lib/checkout'

const groups = [
  { label: 'WORKSPACE', items: [{ to: '/', label: 'Dashboard', icon: LayoutDashboard }] },
  {
    label: 'DOCUMENTS',
    items: [
      { to: '/loading', label: 'Loading Slips', icon: Package },
      { to: '/bilty', label: 'Lorry Receipt / Bilty', icon: FileText },
      { to: '/quotations', label: 'Quotations', icon: FileText },
      { to: '/hiring', label: 'Truck Hiring Notes', icon: BusFront },
      { to: '/memo', label: 'Memo / Transit Pass', icon: FileText },
      { to: '/pod', label: 'Delivery & POD', icon: Check }
    ]
  },
  {
    label: 'OPERATIONS',
    items: [
      { to: '/bookings', label: 'Bookings', icon: ClipboardList },
      { to: '/trips', label: 'Trips', icon: Truck },
      { to: '/tracking', label: 'SIM Tracking', icon: MapPin },
      { to: '/attendance', label: 'Driver Attendance', icon: Check }
    ]
  },
  {
    label: 'NETWORK',
    items: [
      { to: '/parties', label: 'Parties & Transporters', icon: Users },
      { to: '/visiting-card', label: 'Visiting Card', icon: IdCard },
      { to: '/fleet', label: 'Fleet & Drivers', icon: Truck }
    ]
  },
  {
    label: 'FINANCE',
    items: [
      { to: '/billing', label: 'Invoices & Billing', icon: CreditCard },
      { to: '/payment-receipts', label: 'Payment Receipts', icon: Wallet },
      { to: '/paid-advice', label: 'Paid Advice', icon: ArrowUpRight },
      { to: '/credit-notes', label: 'Credit / Debit Notes', icon: FileText },
      { to: '/expenses', label: 'Expenses & Vouchers', icon: Wallet },
      { to: '/ledgers', label: 'Ledgers', icon: Activity },
      { to: '/reports', label: 'Reports', icon: ChartNoAxesCombined }
    ]
  },
  {
    label: 'ADMINISTRATION',
    items: [
      { to: '/branches', label: 'Branches', icon: Building2 },
      { to: '/users', label: 'Users & Roles', icon: ShieldCheck },
      { to: '/letterhead', label: 'Letterhead', icon: FileText },
      { to: '/settings', label: 'Settings', icon: Settings }
    ]
  }
]

const pathTitle: Record<string, string> = Object.fromEntries(groups.flatMap((g) => g.items.map((i) => [i.to, i.label])))
const attentionIcons = {
  orange: FileText,
  red: CreditCard,
  blue: MapPin,
  green: Package,
  amber: FileText,
  teal: Truck
} as const

function Status({ value }: { value: string }) {
  const c = value.toLowerCase().replaceAll(' ', '-')
  return <span className={`status ${c}`}>{value}</span>
}

function PartiesPage({
  customers,
  transporters,
  onAddImporter,
  onAddTransporter,
  loading
}: {
  customers: RecordItem[]
  transporters: RecordItem[]
  onAddImporter: () => void
  onAddTransporter: () => void
  loading: boolean
}) {
  const [query, setQuery] = useState('')
  const [partyFilter, setPartyFilter] = useState<'all' | 'customers' | 'transporters'>('all')
  const [filterOpen, setFilterOpen] = useState(false)
  const q = query.toLowerCase()
  const customerRows = customers.filter((r) => Object.values(r).join(' ').toLowerCase().includes(q))
  const transporterRows = transporters.filter((r) => Object.values(r).join(' ').toLowerCase().includes(q))

  const onExport = () => {
    const rows: Array<Array<string>> = []
    if (partyFilter !== 'transporters') customerRows.forEach((r) => rows.push(['Customer', r.id, r['0'] ?? '', r['1'] ?? '', r['2'] ?? '', r['3'] ?? '', r['4'] ?? '']))
    if (partyFilter !== 'customers') transporterRows.forEach((r) => rows.push(['Transporter', r.id, r['0'] ?? '', r['1'] ?? '', '', r['2'] ?? '', r['3'] ?? '']))
    exportCsv(`transweb-parties-${new Date().toISOString().slice(0, 10)}.csv`,
      ['Type', 'ID', 'Name', 'City', 'GSTIN', 'Contact', 'Balance'], rows)
  }

  return (
    <div className="page-stack">
      <div className="page-heading">
        <div>
          <div className="eyebrow">BUSINESS NETWORK</div>
          <h1>Parties & transporters</h1>
          <p>Manage importer customers and external transporter partners.</p>
        </div>
        <div className="heading-actions">
          <button className="btn btn-outline" onClick={onAddTransporter}><Plus size={17} /> Transporter</button>
          <button className="btn btn-primary" onClick={onAddImporter}><Plus size={17} /> Add importer</button>
        </div>
      </div>
      <div className="toolbar">
        <div className="search-box">
          <Search size={16} />
          <input placeholder="Search party, GSTIN, city or transporter…" value={query} onChange={(e) => setQuery(e.target.value)} />
        </div>
        <div className="filter-wrap">
          <button type="button" className={`btn btn-outline ${filterOpen || partyFilter !== 'all' ? 'active-filter' : ''}`} onClick={() => setFilterOpen((v) => !v)}>
            Filter <ChevronDown size={15} />
          </button>
          {filterOpen && (
            <div className="filter-menu">
              <div className="filter-menu-head">Show</div>
              {([['all', 'All parties'], ['customers', 'Customers only'], ['transporters', 'Transporters only']] as const).map(([id, label]) => (
                <button type="button" key={id} className={partyFilter === id ? 'active' : ''} onClick={() => { setPartyFilter(id); setFilterOpen(false) }}>{label}</button>
              ))}
            </div>
          )}
        </div>
        <button type="button" className="btn btn-outline" onClick={onExport} disabled={customerRows.length + transporterRows.length === 0}>
          <Download size={15} /> Export
        </button>
        <span className="record-count">{loading ? 'Loading…' : `${customers.length} customers · ${transporters.length} partners`}</span>
      </div>
      <div className="parties-grid">
        {partyFilter !== 'transporters' && (
        <section className="panel data-panel">
          <div className="panel-head">
            <div><h2>Importer / customer directory</h2><p>Clients who book freight with your company</p></div>
            <span className="count-pill green-pill">{customers.length} customers</span>
          </div>
          <div className="table-wrap">
            <table>
              <thead><tr><th>PARTY</th><th>CITY</th><th>GSTIN</th><th>CONTACT</th><th>OUTSTANDING</th></tr></thead>
              <tbody>
                {customerRows.map((r) => (
                  <tr key={r.id}>
                    <td><b>{r['0']}</b><small className="sub-cell">{r.id}</small></td>
                    <td>{r['1']}</td>
                    <td>{r['2']}</td>
                    <td>{r['3']}</td>
                    <td className="amount">{r['4']}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!loading && customerRows.length === 0 && <div className="empty-state">No importer customers yet. Click Add importer to register one.</div>}
          </div>
        </section>
        )}
        {partyFilter !== 'customers' && (
        <section className="panel data-panel">
          <div className="panel-head">
            <div><h2>Transporter partners</h2><p>Third-party fleet suppliers you hire</p></div>
            <span className="count-pill">{transporters.length} partners</span>
          </div>
          <div className="table-wrap">
            <table>
              <thead><tr><th>TRANSPORTER</th><th>CITY</th><th>CONTACT</th><th>PAYABLE</th></tr></thead>
              <tbody>
                {transporterRows.map((r) => (
                  <tr key={r.id}>
                    <td><b>{r['0']}</b><small className="sub-cell">{r.id}</small></td>
                    <td>{r['1']}</td>
                    <td>{r['2']}</td>
                    <td className="amount">{r['3']}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!loading && transporterRows.length === 0 && <div className="empty-state">No transporter partners yet. Click Transporter to register one.</div>}
          </div>
        </section>
        )}
      </div>
      <div className="demo-note">
        <Users size={16} />
        <span><b>Registration tip:</b> Add importer clients with GSTIN and contact details before creating trips. Register transporter partners here so hiring notes and payouts can select them.</span>
      </div>
    </div>
  )
}

function PartyRegisterModal({
  type,
  onClose,
  onSave,
  saving
}: {
  type: 'customers' | 'transporters'
  onClose: () => void
  onSave: (values: string[]) => void
  saving: boolean
}) {
  const isTransporter = type === 'transporters'
  const [name, setName] = useState('')
  const [city, setCity] = useState('')
  const [gstin, setGstin] = useState('')
  const [phone, setPhone] = useState('')
  const [localError, setLocalError] = useState('')

  return (
    <div className="modal-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose() }}>
      <div className="modal">
        <div className="modal-head">
          <div>
            <h2>{isTransporter ? 'Add transporter partner' : 'Add importer / customer'}</h2>
            <p>Register a business party in your company workspace.</p>
          </div>
          <button className="icon-btn" onClick={onClose}><X /></button>
        </div>
        <form onSubmit={(e) => {
          e.preventDefault()
          if (!name.trim()) {
            setLocalError('Business name is required')
            return
          }
          if (phone && !isValidIndianMobile(phone)) {
            setLocalError('Enter a valid 10-digit mobile number')
            return
          }
          if (gstin && !isValidGstin(gstin)) {
            setLocalError('Enter a valid GSTIN or leave it blank')
            return
          }
          onSave([name.trim(), city.trim(), gstin.trim().toUpperCase(), phone.trim()])
        }}>
          <div className="form-grid">
            <label>Business name *<input required value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Northstar Imports" /></label>
            <label>City<input value={city} onChange={(e) => setCity(e.target.value)} placeholder="Mumbai" /></label>
            <label>GSTIN<input value={gstin} onChange={(e) => setGstin(e.target.value.toUpperCase().replace(/[^0-9A-Z]/g, '').slice(0, 15))} placeholder="27AAACN1234A1Z5" maxLength={15} /></label>
            <label>Mobile / contact (10 digits)<NumericInput mode="phone" value={phone} onChange={setPhone} placeholder="9876543210" /></label>
          </div>
          {localError && <div className="login-error" style={{ marginTop: 14 }}>{localError}</div>}
          <div className="modal-foot">
            <button type="button" className="btn btn-outline" onClick={onClose}>Cancel</button>
            <button className="btn btn-primary" type="submit" disabled={saving}>
              <Plus size={16} /> {saving ? 'Saving…' : isTransporter ? 'Save transporter' : 'Save importer'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

const olrForCustomer = [
  { to: '/quotations', title: 'Quotation', sub: 'Create & share rates', icon: ClipboardList, tone: 'green' },
  { to: '/bilty', title: 'Lorry Receipt / Bilty', sub: 'Unlimited', icon: FileText, tone: 'amber' },
  { to: '/billing', title: 'Invoice', sub: 'From unbilled LRs', icon: CreditCard, tone: 'blue' },
  { to: '/loading', title: 'Loading Slip', sub: 'Gate entry', icon: Package, tone: 'teal' },
  { to: '/pod', title: 'Delivery Slip', sub: 'POD / proof of delivery', icon: Check, tone: 'navy' },
  { to: '/payment-receipts', title: 'Payment Receipt', sub: 'Share with customer', icon: Wallet, tone: 'green' }
] as const

const olrForSupplier = [
  { to: '/hiring', title: 'Truck Hiring Note', sub: 'Supplier note', icon: BusFront, tone: 'amber' },
  { to: '/memo', title: 'Transit Pass / Memo', sub: 'Share with truck supplier', icon: Share2, tone: 'blue' },
  { to: '/paid-advice', title: 'Paid Advice', sub: 'Supplier payment', icon: ArrowUpRight, tone: 'green' },
  { to: '/expenses', title: 'Expense Voucher', sub: 'Cash / advance', icon: Wallet, tone: 'orange' },
  { to: '/ledgers', title: 'Accounts / Ledger', sub: 'Customer & supplier khata', icon: Activity, tone: 'teal' },
  { to: '/fleet', title: 'Manage Truck', sub: 'Fleet & expenses', icon: Truck, tone: 'amber' },
  { to: '/tracking', title: 'SIM Tracking', sub: 'Track goods by SIM', icon: MapPin, tone: 'blue' },
  { to: '/reports', title: 'Reports', sub: 'PDF & Excel', icon: ChartNoAxesCombined, tone: 'green' },
  { to: '/visiting-card', title: 'Visiting Card', sub: 'Share company contact card', icon: IdCard, tone: 'red' },
  { to: '/letterhead', title: 'Letterhead', sub: 'Document branding', icon: FileText, tone: 'navy' },
  { to: '/branches', title: 'Branches', sub: 'Multi-branch', icon: Building2, tone: 'teal' },
  { to: '/users', title: 'Office Staff', sub: 'Subuser access', icon: ShieldCheck, tone: 'orange' }
] as const

function DashTile({
  to, title, sub, icon: Icon, tone
}: {
  to: string
  title: string
  sub: string
  icon: typeof FileText
  tone: string
}) {
  return (
    <Link to={to} className={`tw-tile ${tone}`}>
      <span className="tw-tile-icon"><Icon size={20} /></span>
      <span className="tw-tile-text">
        <b>{title}</b>
        <small>{sub}</small>
      </span>
      <span className="tw-tile-chevron" aria-hidden>›</span>
    </Link>
  )
}

function Dashboard({
  data,
  loading,
  companyName
}: {
  data: DashboardData | null
  loading: boolean
  companyName: string
}) {
  const stats = (data?.stats?.length
    ? data.stats
    : [
        { label: 'Trips', value: data?.tripCount != null ? String(data.tripCount) : '—', tone: 'blue' },
        { label: 'Bookings', value: '—', tone: 'green' },
        { label: 'Pending POD', value: '—', tone: 'amber' },
        { label: 'Receivables', value: '—', tone: 'red' }
      ]
  ).slice(0, 4).map((s, i) => ({
    label: s.label,
    value: s.value,
    icon: [Truck, ClipboardList, Package, Wallet][i] ?? Truck
  }))

  const trips = data?.recentTrips?.slice(0, 5) ?? []
  const attention = data?.attention?.slice(0, 4) ?? []

  return (
    <div className="tw-home">
      <section className="tw-stage tw-stage-flat">
        <div className="tw-stage-copy">
          <div className="eyebrow">Transporter desk</div>
          <h1>{companyName}</h1>
          <p>Create bilty, invoice parties, hire trucks and track consignments from this workspace.</p>
          <div className="heading-actions">
            <Link to="/bilty" className="btn btn-primary"><FileText size={16} /> New bilty</Link>
            <Link to="/billing" className="btn btn-outline"><CreditCard size={16} /> Create invoice</Link>
            <Link to="/tracking" className="btn btn-outline"><MapPin size={16} /> SIM tracking</Link>
          </div>
        </div>
        <div className="tw-stage-metrics" aria-hidden>
          <div>
            <small>Today</small>
            <b>LR · Invoice · Track</b>
          </div>
          <div>
            <small>Workspace</small>
            <b>Documents ready</b>
          </div>
        </div>
      </section>

      <div className="tw-stats">
        {stats.map((s) => {
          const Icon = s.icon
          return (
            <div key={s.label} className="tw-stat">
              <span className="tw-stat-icon"><Icon size={18} /></span>
              <div>
                <small>{s.label}</small>
                <b>{loading ? '…' : s.value}</b>
              </div>
            </div>
          )
        })}
      </div>

      <div className="tw-desk-grid">
        <section className="tw-panel">
          <div className="tw-section-head">
            <h2>Recent trips</h2>
            <p>Live operational board</p>
          </div>
          <div className="tw-trip-list">
            {loading && <div className="empty-state">Loading trips…</div>}
            {!loading && trips.length === 0 && <div className="empty-state">No trips yet. Create a booking or bilty to get started.</div>}
            {trips.map((t) => (
              <Link key={t.id} to="/trips" className="tw-trip-row">
                <div>
                  <b>{t.route}</b>
                  <small>{t.customer} · {t.vehicle}</small>
                </div>
                <Status value={t.status} />
                <span className="amount">{t.freight}</span>
              </Link>
            ))}
          </div>
        </section>

        <section className="tw-panel">
          <div className="tw-section-head">
            <h2>Needs attention</h2>
            <p>Items waiting on your desk</p>
          </div>
          <div className="tw-attention-list">
            {loading && <div className="empty-state">Loading…</div>}
            {!loading && attention.length === 0 && <div className="empty-state">All clear — nothing pending.</div>}
            {attention.map((a) => {
              const Icon = attentionIcons[a.tone as keyof typeof attentionIcons] ?? FileText
              return (
                <Link key={a.title} to={a.href} className={`tw-attention ${a.tone}`}>
                  <span className="tw-attention-icon"><Icon size={16} /></span>
                  <div>
                    <b>{a.title}</b>
                    <small>{a.detail}</small>
                  </div>
                </Link>
              )
            })}
          </div>
        </section>
      </div>

      <section className="tw-section">
        <div className="tw-section-head">
          <h2>For customer</h2>
          <p>Documents and billing you share with consignors</p>
        </div>
        <div className="tw-tile-grid">
          {olrForCustomer.map((m) => <DashTile key={m.to} {...m} />)}
        </div>
      </section>

      <section className="tw-section">
        <div className="tw-section-head">
          <h2>For supplier & office</h2>
          <p>Hiring, fleet, accounts and administration</p>
        </div>
        <div className="tw-tile-grid">
          {olrForSupplier.map((m) => <DashTile key={m.to} {...m} />)}
        </div>
      </section>
    </div>
  )
}

function ModulePage({
  module,
  records,
  onAdd,
  loading
}: {
  module: string
  records: RecordItem[]
  onAdd: () => void
  loading: boolean
}) {
  const config = moduleConfigs[module]
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [filterOpen, setFilterOpen] = useState(false)

  const statusColumnIndex = useMemo(() => {
    const idx = config.columns.findIndex((c) => ['Status', 'Verification', 'Mode'].includes(c))
    return idx >= 1 ? idx - 1 : -1
  }, [config.columns])

  const statusOptions = useMemo(() => {
    if (statusColumnIndex < 0) return []
    return [...new Set(records.map((r) => r[String(statusColumnIndex)]).filter(Boolean))].sort()
  }, [records, statusColumnIndex])

  const rows = records.filter((r) => {
    const matchesQuery = Object.values(r).join(' ').toLowerCase().includes(query.toLowerCase())
    const matchesStatus = statusFilter === 'all' || statusColumnIndex < 0 || (r[String(statusColumnIndex)] ?? '') === statusFilter
    return matchesQuery && matchesStatus
  })

  const onExport = () => {
    const headers = config.columns
    const csvRows = rows.map((r) => [r.id, ...config.columns.slice(1).map((_, i) => r[String(i)] ?? '')])
    exportCsv(`transweb-${module}-${new Date().toISOString().slice(0, 10)}.csv`, headers, csvRows)
  }

  return (
    <div className="page-stack">
      <div className="page-heading">
        <div>
          <div className="eyebrow">TRANSWEB / OPERATIONS</div>
          <h1>{config.title}</h1>
          <p>{config.subtitle}</p>
        </div>
        <button className="btn btn-primary" onClick={onAdd}>
          <Plus size={17} /> New {config.singular}
        </button>
      </div>
      <div className="toolbar">
        <div className="search-box"><Search size={16} /><input placeholder={`Search ${config.title.toLowerCase()}...`} value={query} onChange={(e) => setQuery(e.target.value)} /></div>
        <div className="filter-wrap">
          <button type="button" className={`btn btn-outline ${filterOpen || statusFilter !== 'all' ? 'active-filter' : ''}`} onClick={() => setFilterOpen((v) => !v)}>
            Filter <ChevronDown size={15} />
          </button>
          {filterOpen && (
            <div className="filter-menu">
              <div className="filter-menu-head">Filter by status</div>
              <button type="button" className={statusFilter === 'all' ? 'active' : ''} onClick={() => { setStatusFilter('all'); setFilterOpen(false) }}>All records</button>
              {statusOptions.length === 0 && <small className="filter-empty">No status values in this list</small>}
              {statusOptions.map((opt) => (
                <button type="button" key={opt} className={statusFilter === opt ? 'active' : ''} onClick={() => { setStatusFilter(opt); setFilterOpen(false) }}>{opt}</button>
              ))}
            </div>
          )}
        </div>
        <button type="button" className="btn btn-outline" onClick={onExport} disabled={rows.length === 0}>
          <Download size={15} /> Export
        </button>
        <span className="record-count">{loading ? 'Loading…' : `${rows.length} of ${records.length} records`}</span>
      </div>
      {statusFilter !== 'all' && (
        <div className="active-filters">
          <span>Status: <b>{statusFilter}</b></span>
          <button type="button" className="btn btn-outline btn-sm" onClick={() => setStatusFilter('all')}>Clear filter</button>
        </div>
      )}
      <section className="panel data-panel">
        <div className="table-wrap">
          <table>
            <thead><tr>{config.columns.map((c) => <th key={c}>{c.toUpperCase()}</th>)}</tr></thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id}>
                  <td className="id-cell">{r.id}</td>
                  {config.columns.slice(1).map((c, i) => {
                    const val = r[String(i)] ?? '—'
                    return (
                      <td key={c}>
                        {['Status', 'Verification'].includes(c)
                          ? <Status value={val} />
                          : <span className={c.toLowerCase().includes('freight') || c === 'Amount' || c === 'Balance' ? 'amount' : ''}>{val}</span>}
                      </td>
                    )
                  })}
                </tr>
              ))}
            </tbody>
          </table>
          {!loading && rows.length === 0 && <div className="empty-state">No matching records found.</div>}
        </div>
        <div className="table-footer">Showing {rows.length} of {records.length} records</div>
      </section>
      {module === 'payments' && (
        <div className="demo-note warning">
          <ShieldCheck size={16} />
          <span>Payment records are stored in the API. Direct bank payouts stay disabled until a regulated provider is connected.</span>
        </div>
      )}
    </div>
  )
}

function SettingsPage({
  user,
  onUserRefresh
}: {
  user: AuthUser
  onUserRefresh: (next: AuthUser) => void
}) {
  const location = useLocation()
  const [payingPlan, setPayingPlan] = useState<string | null>(null)
  const [payError, setPayError] = useState('')
  const [payOk, setPayOk] = useState('')
  const [gatewayMode, setGatewayMode] = useState<'live' | 'link' | 'demo'>('demo')
  const [paymentLink, setPaymentLink] = useState<string | null>(null)
  const [ewayMode, setEwayMode] = useState<'mock' | 'live'>('mock')
  const [ewayNote, setEwayNote] = useState('Demo auto-fill is free. Real government data needs a paid GSP.')
  const [sub, setSub] = useState(user.subscription)

  useEffect(() => {
    void (async () => {
      try {
        const result = await fetchSubscription()
        setSub({
          planId: result.data.planId,
          planLabel: result.data.planLabel,
          planDays: result.data.planDays,
          planExpiresAt: result.data.planExpiresAt,
          active: result.data.active
        })
        setGatewayMode(result.gateway.mode)
        setPaymentLink(result.gateway.paymentLink ?? null)
      } catch {
        /* keep auth subscription snapshot */
      }
      try {
        const eway = await fetchEwayStatus()
        setEwayMode(eway.gateway.mode)
        setEwayNote(eway.gateway.note)
      } catch {
        /* keep defaults */
      }
    })()
  }, [user.companyId])

  const clearPayQuery = () => {
    const params = new URLSearchParams(location.search)
    if (!params.get('pay')) return
    params.delete('pay')
    const q = params.toString()
    window.history.replaceState({}, '', q ? `${location.pathname}?${q}` : location.pathname)
  }

  const finishActivation = async (result: { planLabel?: string | null; planExpiresAt?: string | null }) => {
    setPayOk(`${result.planLabel || 'Plan'} activated until ${result.planExpiresAt ? new Date(result.planExpiresAt).toLocaleDateString('en-IN') : '—'}`)
    const refreshed = await fetchMe()
    onUserRefresh(refreshed)
    setSub(refreshed.subscription)
    clearPayQuery()
  }

  const razorpayHref = paymentLink || getFallbackPaymentLink()

  const onPayPlan = (planId: PlanId, priceInr: number) => {
    setPayingPlan(planId)
    setPayError('')
    setPayOk('')
    void (async () => {
      try {
        const result = await startPlanCheckout(planId, { paymentLink })
        if (result && 'pendingActivation' in result && result.pendingActivation) {
          setPayOk(
            `${formatPlanAmount(result.amountInr || priceInr)} · ${result.planLabel} — finish payment on Razorpay, then click “I’ve paid — activate”.`
          )
          return
        }
        await finishActivation(result as { planLabel?: string | null; planExpiresAt?: string | null })
      } catch (err) {
        setPayError(err instanceof Error ? err.message : 'Payment failed')
      } finally {
        setPayingPlan(null)
      }
    })()
  }

  useEffect(() => {
    const plan = new URLSearchParams(location.search).get('pay') as PlanId | null
    if (plan && ['starter', 'growth', 'business', 'enterprise'].includes(plan)) {
      // Don't auto-open popup on page load (blocked). Just prepare message.
      setPayOk(`Selected plan: ${plan}. Click Pay ₹… on that plan below.`)
      clearPayQuery()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <div className="page-stack">
      <div className="page-heading">
        <div>
          <div className="eyebrow">ADMINISTRATION</div>
          <h1>Settings</h1>
          <p>Company profile, Razorpay subscription checkout and workspace integrations.</p>
        </div>
      </div>
      <div className="settings-grid">
        <section className="panel settings-card">
          <h2>Company Profile</h2>
          <p>Business identity used across documents and workspace.</p>
          <label>Company name<input defaultValue={user.companyName} readOnly /></label>
          <label>Registered email<input defaultValue={user.email} readOnly /></label>
          <label>Signed-in user<input defaultValue={user.name} readOnly /></label>
          <label>Subscription
            <input
              readOnly
              value={
                sub?.active && sub.planLabel
                  ? `${sub.planLabel} · active till ${sub.planExpiresAt ? new Date(sub.planExpiresAt).toLocaleDateString('en-IN') : '—'}`
                  : 'No active paid plan'
              }
            />
          </label>
        </section>
        <section className="panel settings-card">
          <h2>Workspace & Integrations</h2>
          <p>API auth is active. Configure letterhead for printed documents.</p>
          <Link className="btn btn-outline" to="/letterhead" style={{ marginBottom: 12, display: 'inline-flex' }}>Edit company letterhead</Link>
          {[
            ['Node.js API', true, 'Connected'],
            ['SQLite / Prisma', true, 'Connected'],
            ['JWT Authentication', true, 'Connected'],
            ['Printable LR / Receipts', true, 'Connected'],
            [
              'Razorpay payments',
              gatewayMode === 'live' || gatewayMode === 'link',
              gatewayMode === 'live'
                ? 'Live API keys connected'
                : gatewayMode === 'link'
                  ? 'Payment Link connected (rzp.io)'
                  : 'Demo mode — add payment link or API keys'
            ],
            ['SIM LBS API', false, 'Not connected — add vendor key'],
            [
              'E-way bill API',
              true,
              ewayMode === 'live'
                ? 'Live GSP keys present — wire vendor client'
                : ewayNote
            ]
          ].map(([x, on, detail]) => (
            <div className="integration-row" key={String(x)}>
              <div>
                <b>{x}</b>
                <small>{detail}</small>
              </div>
              <span className={`status ${on ? 'delivered' : 'pending'}`}>
                {x === 'E-way bill API'
                  ? (ewayMode === 'live' ? 'Live pending' : 'Mock (free)')
                  : on ? 'Connected' : 'Demo / pending'}
              </span>
            </div>
          ))}
        </section>
      </div>
      <section className="panel settings-card">
        <h2>Pay for a subscription</h2>
        <p>
          {gatewayMode === 'live'
            ? 'Each plan button opens Razorpay for that exact price. Plan days extend from today (or current expiry if still active).'
            : 'Click the plan price to pay that amount. Confirm the ₹ amount, finish on Razorpay, then “I’ve paid — activate”. Your shared link may show a fixed test amount until API keys or per-plan links are set.'}
        </p>
        {gatewayMode !== 'live' && (
          <div className="tw-cta-row" style={{ marginTop: 10, marginBottom: 12, gap: 8 }}>
            <a
              href={razorpayHref}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-outline"
            >
              Open shared Razorpay link
            </a>
          </div>
        )}
        {payError && <div className="api-error" style={{ marginBottom: 12 }}>{payError}</div>}
        {payOk && <div className="demo-note" style={{ marginBottom: 12 }}><ShieldCheck size={16} /><span>{payOk}</span></div>}
        <div className="settings-plans">
          {marketingPlans.map((p) => (
            <div className="settings-plan" key={p.id}>
              <b>{p.label}</b>
              <strong>{formatPlanAmount(p.price)}</strong>
              <small>{p.days} days · {p.note}</small>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                disabled={payingPlan !== null}
                onClick={() => onPayPlan(p.id as PlanId, p.price)}
              >
                {payingPlan === p.id ? 'Opening…' : `Pay ${formatPlanAmount(p.price)}`}
              </button>
              {gatewayMode !== 'live' && (
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  disabled={payingPlan !== null}
                  onClick={() => {
                    void (async () => {
                      setPayingPlan(p.id)
                      setPayError('')
                      try {
                        const result = await activatePlanAfterPaymentLink(p.id as PlanId)
                        await finishActivation(result)
                      } catch (err) {
                        setPayError(err instanceof Error ? err.message : 'Activation failed')
                      } finally {
                        setPayingPlan(null)
                      }
                    })()
                  }}
                >
                  I’ve paid — activate {formatPlanAmount(p.price)}
                </button>
              )}
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}

function CreateModal({
  module,
  onClose,
  onSave,
  saving
}: {
  module: string
  onClose: () => void
  onSave: (values: string[]) => void
  saving: boolean
}) {
  const config = moduleConfigs[module]
  const [values, setValues] = useState<string[]>(config.fields.map(() => ''))

  return (
    <div className="modal-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose() }}>
      <div className="modal">
        <div className="modal-head">
          <div><h2>Create {config.singular}</h2><p>Saved through the Node.js API.</p></div>
          <button className="icon-btn" onClick={onClose}><X /></button>
        </div>
        <form onSubmit={(e) => { e.preventDefault(); onSave(values) }}>
          <div className="form-grid">
            {config.fields.map((f, i) => {
              const lower = f.toLowerCase()
              const isPhone = lower.includes('mobile') || lower.includes('phone') || lower.includes('contact')
              const isAmount = lower.includes('amount') || lower.includes('freight') || lower.includes('debit') || lower.includes('credit') || lower.includes('capacity')
              return (
                <label key={f}>
                  {f}
                  {isPhone || isAmount ? (
                    <NumericInput
                      mode={isPhone ? 'phone' : 'decimal'}
                      required={i === 0}
                      placeholder={isPhone ? '9876543210' : `Enter ${f.toLowerCase()}`}
                      value={values[i]}
                      onChange={(next) => setValues((old) => old.map((v, j) => (j === i ? next : v)))}
                    />
                  ) : (
                    <input
                      required={i === 0}
                      placeholder={`Enter ${f.toLowerCase()}`}
                      value={values[i]}
                      onChange={(e) => setValues((old) => old.map((v, j) => (j === i ? e.target.value : v)))}
                    />
                  )}
                </label>
              )
            })}
          </div>
          <div className="modal-foot">
            <button type="button" className="btn btn-outline" onClick={onClose}>Cancel</button>
            <button className="btn btn-primary" type="submit" disabled={saving}>
              <Plus size={16} /> {saving ? 'Saving…' : `Save ${config.singular}`}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

export default function App() {
  const [user, setUser] = useState<AuthUser | null>(null)
  const [authChecking, setAuthChecking] = useState(true)
  const [records, setRecords] = useState<Record<string, RecordItem[]>>({})
  const [dashboard, setDashboard] = useState<DashboardData | null>(null)
  const [loadingData, setLoadingData] = useState(false)
  const [modal, setModal] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)

  useEffect(() => {
    if (!mobileOpen) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileOpen(false)
    }
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = ''
      window.removeEventListener('keydown', onKey)
    }
  }, [mobileOpen])
  const [error, setError] = useState('')
  const location = useLocation()
  const navigate = useNavigate()

  const loadWorkspace = async () => {
    setLoadingData(true)
    setError('')
    try {
      const [dash, modules] = await Promise.all([
        fetchDashboard(),
        fetchAllModules(Object.keys(moduleConfigs))
      ])
      setDashboard(dash)
      setRecords(modules)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load workspace')
      if (String(err).toLowerCase().includes('auth') || String(err).includes('401')) {
        setToken(null)
        setUser(null)
      }
    } finally {
      setLoadingData(false)
    }
  }

  useEffect(() => {
    const boot = async () => {
      const skipAuto = sessionStorage.getItem('transportos-skip-auto-login') === '1'
      const autoLogin =
        // Auto-login only in local/dev unless explicitly enabled for a demo host
        (import.meta.env.VITE_AUTO_LOGIN ?? (import.meta.env.PROD ? 'false' : 'true')) !== 'false' && !skipAuto
      const demoEmail = String(import.meta.env.VITE_DEMO_EMAIL ?? 'demo@onevision.in')
      const demoPassword = String(import.meta.env.VITE_DEMO_PASSWORD ?? 'Demo@123')

      try {
        if (getToken()) {
          const me = await fetchMe()
          setUser(me)
          return
        }
        if (autoLogin) {
          const me = await login(demoEmail, demoPassword)
          setUser(me)
          navigate('/', { replace: true })
        }
      } catch {
        setToken(null)
      } finally {
        setAuthChecking(false)
      }
    }
    void boot()
  }, [navigate])

  useEffect(() => {
    if (user) void loadWorkspace()
  }, [user])

  const onSave = async (values: string[]) => {
    if (!modal) return
    setSaving(true)
    setError('')
    try {
      const row = await createModuleRecord(modal, values)
      setRecords((old) => ({ ...old, [modal]: [row, ...(old[modal] ?? [])] }))
      if (modal === 'trips') {
        const dash = await fetchDashboard()
        setDashboard(dash)
      }
      setModal(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save record')
    } finally {
      setSaving(false)
    }
  }

  const logout = () => {
    sessionStorage.setItem('transportos-skip-auto-login', '1')
    setToken(null)
    setUser(null)
    setRecords({})
    setDashboard(null)
    setModal(null)
    setError('')
    setMobileOpen(false)
    navigate('/login', { replace: true })
  }

  if (location.pathname.startsWith('/driver-track/')) {
    return (
      <Routes>
        <Route path="/driver-track/:token" element={<DriverTrackConsentPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    )
  }

  if (authChecking) {
    return <div className="login-shell"><div className="login-card"><p>Checking session…</p></div></div>
  }

  if (!user) {
    return <PublicSite onSuccess={setUser} />
  }

  const active = location.pathname === '/' ? 'Dashboard' : pathTitle[location.pathname] ?? 'Workspace'
  const initials = user.name.split(' ').map((p) => p[0]).join('').slice(0, 2).toUpperCase()
  const fy = `${new Date().getFullYear()}-${(new Date().getFullYear() + 1).toString().slice(-2)}`

  return (
    <div className="app-shell tw-3d">
      {mobileOpen && <button type="button" className="sidebar-backdrop" aria-label="Close menu" onClick={() => setMobileOpen(false)} />}
      <aside className={`sidebar ${mobileOpen ? 'open' : ''}`}>
        <div className="brand">
          <div className="brand-mark"><Truck size={18} /></div>
          <div>
            <b>Trans<span>Web</span></b>
            <small>TRANSPORT ON THE WEB</small>
          </div>
          <button type="button" className="icon-btn sidebar-close" onClick={() => setMobileOpen(false)} aria-label="Close menu"><X /></button>
        </div>

        <Link to="/settings" className="workspace-switch" onClick={() => setMobileOpen(false)}>
          {user.companyLogo
            ? <img className="company-avatar company-logo" src={user.companyLogo} alt="" />
            : <div className="company-avatar">{initials}</div>}
          <div>
            <b>{user.companyName}</b>
            <small>FY {fy} · Settings</small>
          </div>
        </Link>

        <nav>
          {groups.map((group) => (
            <div key={group.label} className="nav-group">
              <div className="nav-label">{group.label}</div>
              {group.items.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === '/'}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
                >
                  <item.icon size={16} /> {item.label}
                </NavLink>
              ))}
            </div>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <Link to="/settings" className="help-card" onClick={() => setMobileOpen(false)}>
            <CircleHelp size={18} />
            <div><b>Support & settings</b><small>Letterhead, users, branches</small></div>
          </Link>
          <div className="profile">
            <div className="profile-avatar">{initials}</div>
            <div>
              <b>{user.name}</b>
              <small>{user.role.replaceAll('_', ' ')}</small>
            </div>
            <button type="button" className="icon-btn" title="Sign out" onClick={logout}><LogOut size={16} /></button>
          </div>
        </div>
      </aside>

      <div className="main-area">
        <header className="topbar">
          <div className="topbar-left">
            <button type="button" className="icon-btn menu-toggle" onClick={() => setMobileOpen(true)} aria-label="Open menu"><Menu /></button>
            <div className="breadcrumb">
              Workspace <span>/</span> <b>{active}</b>
            </div>
          </div>
          <div className="top-actions">
            <span className="demo-chip live"><i /> Online</span>
            <Link to="/settings" className="icon-btn" title="Settings"><CircleHelp size={18} /></Link>
            <div className="top-divider" />
            <div className="top-user" title={user.name}>{initials}</div>
            <button type="button" className="btn btn-outline logout-top" onClick={logout}><LogOut size={15} /> Sign out</button>
          </div>
        </header>

        <main className="content">
          {error && <div className="api-error">{error}</div>}
          <Routes>
            <Route path="/" element={<Dashboard data={dashboard} loading={loadingData} companyName={user.companyName} />} />
            <Route path="/bilty" element={<BiltyPage />} />
            <Route path="/loading" element={<OpsDocumentPage kind="loading" />} />
            <Route path="/quotations" element={<OpsDocumentPage kind="quotation" />} />
            <Route path="/hiring" element={<OpsDocumentPage kind="hiring" />} />
            <Route path="/memo" element={<OpsDocumentPage kind="memo" />} />
            <Route path="/pod" element={<OpsDocumentPage kind="pod" />} />
            <Route path="/expenses" element={<OpsDocumentPage kind="expense" />} />
            <Route path="/billing" element={<FinanceDocumentsPage />} />
            <Route path="/payment-receipts" element={<FinanceDocumentsPage initialMode="receipt" />} />
            <Route path="/paid-advice" element={<FinanceDocumentsPage initialMode="advice" />} />
            <Route path="/attendance" element={<AttendancePage />} />
            <Route path="/tracking" element={<TrackingPage />} />
            <Route path="/reports" element={<ReportsPage />} />
            <Route path="/letterhead" element={<LetterheadPage user={user} onLogoChange={(logoUrl) => setUser((u) => u ? { ...u, companyLogo: logoUrl } : u)} />} />
            <Route path="/directory" element={<Navigate to="/" replace />} />
            <Route path="/posts" element={<Navigate to="/" replace />} />
            <Route path="/visiting-card" element={<NetworkExtrasPage user={user} initialTab="visiting" />} />
            <Route path="/credit-notes" element={<NetworkExtrasPage user={user} initialTab="notes" />} />
            <Route
              path="/parties"
              element={
                <PartiesPage
                  customers={records.customers ?? []}
                  transporters={records.transporters ?? []}
                  onAddImporter={() => setModal('customers')}
                  onAddTransporter={() => setModal('transporters')}
                  loading={loadingData}
                />
              }
            />
            <Route path="/customers" element={<Navigate to="/parties" replace />} />
            <Route path="/transporters" element={<Navigate to="/parties" replace />} />
            <Route path="/invoices" element={<Navigate to="/billing" replace />} />
            <Route path="/payments" element={<Navigate to="/payment-receipts" replace />} />
            {Object.keys(moduleConfigs).filter((k) => !['customers', 'transporters', 'bilty', 'reports', 'loading', 'quotations', 'hiring', 'memo', 'pod', 'expenses', 'tracking', 'invoices', 'payments'].includes(k)).map((k) => (
              <Route
                key={k}
                path={`/${k}`}
                element={<ModulePage module={k} records={records[k] ?? []} onAdd={() => setModal(k)} loading={loadingData} />}
              />
            ))}
            <Route path="/settings" element={<SettingsPage user={user} onUserRefresh={setUser} />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
      </div>

      {modal && (modal === 'customers' || modal === 'transporters')
        ? <PartyRegisterModal type={modal} onClose={() => setModal(null)} onSave={onSave} saving={saving} />
        : modal && <CreateModal module={modal} onClose={() => setModal(null)} onSave={onSave} saving={saving} />}
    </div>
  )
}
