import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, NavLink, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import {
  Activity, ArrowLeft, ArrowUpRight, BadgeIndianRupee, BookMarked, BookOpen, Box, Building2,
  CalendarCheck2, ChartNoAxesCombined, Check, ChevronDown, ChevronsDownUp, ChevronsUpDown,
  CircleHelp, ClipboardCheck, ClipboardList, CreditCard, Download, FileDiff, FileText, Fuel,
  Globe, Handshake, IdCard, LayoutDashboard, LogOut, MapPin, Menu, Package, PackageCheck, Plus,
  ReceiptIndianRupee, Route as RouteIcon, ScrollText, Search, Settings, ShieldCheck, Stamp,
  Truck, Upload, UserCheck, Users, Wallet, X
} from 'lucide-react'
import {
  createModuleRecord, exportWorkspaceBackupJson, fetchAllModules, fetchDashboard, fetchEwayStatus, fetchMe,
  fetchSubscription, getToken, importWorkspaceBackupJson, login, setToken,
  type AuthUser, type DashboardData, type PlanId
} from './api'
import { moduleConfigs } from './data'
import { exportCsv } from './lib/exportCsv'
import type { RecordItem } from './types'
import BiltyPage from './pages/BiltyPage'
import PublicBiltyViewPage from './pages/PublicBiltyViewPage'
import FinanceDocumentsPage from './pages/FinanceDocumentsPage'
import AttendancePage from './pages/AttendancePage'
import ReportsPage from './pages/ReportsPage'
import LetterheadPage from './pages/LetterheadPage'
import LedgersPage from './pages/LedgersPage'
import ExpensesPage from './pages/ExpensesPage'
import BranchesPage from './pages/BranchesPage'
import UsersRolesPage from './pages/UsersRolesPage'
import LoadingSlipPage from './pages/LoadingSlipPage'
import QuotationPage from './pages/QuotationPage'
import TruckHiringPage from './pages/TruckHiringPage'
import MemoPage from './pages/MemoPage'
import PodPage from './pages/PodPage'
import BookingsPage from './pages/BookingsPage'
import TripsPage from './pages/TripsPage'
import NetworkPartiesPage from './pages/PartiesPage'
import NetworkExtrasPage from './pages/NetworkExtrasPage'
import TrackingPage from './pages/TrackingPage'
import LiveOps3DPage from './pages/LiveOps3DPage'
import Fleet3DPage from './pages/Fleet3DPage'
import CommandCenter3D from './components/three/CommandCenter3D'
import {
  HUB_BY_ID,
  createInitialFleet,
  createLiveTruckFromInput,
  formatEta,
  loadSavedCustomTrucks,
  saveCustomTruck,
  stepFleetSimulation,
  type LiveTruck,
  type TruckBodyType
} from './lib/liveFleet'
import DriverTrackConsentPage from './pages/DriverTrackConsentPage'
import NumericInput from './components/NumericInput'
import GuideDrawer from './components/GuideDrawer'
import PublicSite from './marketing/PublicSite'
import { marketingPlans } from './marketing/content'
import { isValidGstin, isValidIndianMobile } from './lib/validation'
import { THEME_OPTIONS, getThemeForUser, setThemeForUser, type AppThemeId } from './lib/theme'
import { GROUP_LABELS, LANG_OPTIONS, NAV_LABELS, UI_TEXT, loadLang, saveLang, type AppLang } from './lib/i18n'
import { applyFullAppTranslation, startTranslationObserver } from './lib/autoTranslate'
import { loadFullBilties } from './lib/biltyStore'
import { activatePlanAfterPaymentLink, formatPlanAmount, getFallbackPaymentLink, startPlanCheckout } from './lib/checkout'

type NavItem = {
  to: string
  label: string
  icon: typeof LayoutDashboard
  step?: string
}

type NavGroup = {
  label: string
  items: NavItem[]
}

const groups: NavGroup[] = [
  {
    label: 'WORKSPACE',
    items: [
      { to: '/', label: 'Dashboard', icon: LayoutDashboard },
      { to: '/live-3d', label: 'Live 3D Command', icon: Globe }
    ]
  },
  {
    label: 'DOCUMENTS',
    items: [
      { to: '/quotations', label: 'Quotations', icon: BadgeIndianRupee, step: '1' },
      { to: '/loading', label: 'Loading Slips', icon: PackageCheck, step: '2' },
      { to: '/bilty', label: 'Lorry Receipt / Bilty', icon: FileText, step: '3' },
      { to: '/hiring', label: 'Truck Hiring Notes', icon: Handshake, step: '4' },
      { to: '/memo', label: 'Memo / Transit Pass', icon: ScrollText, step: '5' },
      { to: '/pod', label: 'Delivery & POD', icon: ClipboardCheck, step: '6' }
    ]
  },
  {
    label: 'OPERATIONS',
    items: [
      { to: '/bookings', label: 'Bookings', icon: CalendarCheck2 },
      { to: '/trips', label: 'Trips', icon: RouteIcon },
      { to: '/tracking', label: 'Live 3D & SIM Track', icon: MapPin },
      { to: '/attendance', label: 'Driver Attendance', icon: UserCheck }
    ]
  },
  {
    label: 'NETWORK',
    items: [
      { to: '/parties', label: 'Parties & Transporters', icon: Users },
      { to: '/fleet', label: 'Fleet & Drivers', icon: Truck },
      { to: '/visiting-card', label: 'Visiting Card', icon: IdCard }
    ]
  },
  {
    label: 'FINANCE',
    items: [
      { to: '/billing', label: 'Invoices & Billing', icon: ReceiptIndianRupee },
      { to: '/payment-receipts', label: 'Payment Receipts', icon: Wallet },
      { to: '/paid-advice', label: 'Paid Advice', icon: ArrowUpRight },
      { to: '/credit-notes', label: 'Credit / Debit Notes', icon: FileDiff },
      { to: '/expenses', label: 'Expenses & Vouchers', icon: Fuel },
      { to: '/ledgers', label: 'Ledgers', icon: BookMarked },
      { to: '/reports', label: 'Reports', icon: ChartNoAxesCombined }
    ]
  },
  {
    label: 'ADMINISTRATION',
    items: [
      { to: '/branches', label: 'Branches', icon: Building2 },
      { to: '/users', label: 'Users & Roles', icon: ShieldCheck },
      { to: '/letterhead', label: 'Letterhead', icon: Stamp },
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
  { to: '/hiring', title: 'Truck Hiring Note', sub: 'Supplier note', icon: Handshake, tone: 'amber' },
  { to: '/memo', title: 'Transit Pass / Memo', sub: 'Share with truck supplier', icon: ScrollText, tone: 'blue' },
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
  to, title, sub, icon: Icon, tone, onOpen
}: {
  to: string
  title: string
  sub: string
  icon: typeof FileText
  tone: string
  onOpen: (path: string, title: string) => void
}) {
  return (
    <button
      type="button"
      onClick={() => onOpen(to, title)}
      className={`tw-tile ${tone}`}
      style={{ width: '100%', textAlign: 'left', cursor: 'pointer', font: 'inherit' }}
    >
      <span className="tw-tile-icon"><Icon size={20} /></span>
      <span className="tw-tile-text">
        <b>{title}</b>
        <small>{sub}</small>
      </span>
      <span className="tw-tile-chevron" aria-hidden>›</span>
    </button>
  )
}

function Dashboard({
  data,
  loading,
  companyName,
  userName,
  fleet,
  selectedTruckId,
  onSelectTruck,
  onOpenGuide,
  renderInlineModule
}: {
  data: DashboardData | null
  loading: boolean
  companyName: string
  userName: string
  fleet: LiveTruck[]
  selectedTruckId: string | null
  onSelectTruck: (id: string) => void
  onOpenGuide: () => void
  renderInlineModule: (path: string) => React.ReactNode
}) {
  const [inlineView, setInlineView] = useState<{ path: string; title: string } | null>(null)
  const openInline = (path: string, title?: string) => {
    setInlineView({ path, title: title || pathTitle[path] || 'Module' })
  }

  useEffect(() => {
    if (!inlineView) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setInlineView(null)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [inlineView])
  const ewbAlerts = useMemo(() => {
    const today = Date.now()
    return loadFullBilties()
      .filter((b) => b.ewayBillNo && b.ewayValidUpto)
      .map((b) => {
        const hrsLeft = Math.round((new Date(b.ewayValidUpto).getTime() - today) / (1000 * 60 * 60))
        return { lr: b.lrNumber, ewb: b.ewayBillNo, truck: b.vehicleNumber, validUpto: b.ewayValidUpto, hrsLeft }
      })
      .filter((x) => x.hrsLeft <= 72)
      .sort((a, b) => a.hrsLeft - b.hrsLeft)
  }, [])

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

  const activeTruck = fleet.find((t) => t.id === selectedTruckId) ?? fleet[0] ?? null
  const trips = data?.recentTrips?.slice(0, 5) ?? []
  const attention = data?.attention?.slice(0, 4) ?? []

  return (
    <div className="tw-home">
      <div className="tw-dashboard-heading">
        <div>
          <span>Live 3D Operations · {companyName}</span>
          <h2>Good morning, {userName.split(' ')[0] || 'there'}</h2>
        </div>
        <div className="heading-actions">
          <button type="button" className="btn btn-outline" onClick={onOpenGuide}><BookOpen size={15} /> How it works</button>
          <button type="button" className="btn btn-primary" onClick={() => openInline('/live-3d', 'Live 3D Command')}><Globe size={15} /> Open Full 3D Tower</button>
          <div className="tw-date-chip">
            <span>{new Date().toLocaleDateString('en-IN', { weekday: 'short' })}</span>
            <b>{new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}</b>
          </div>
        </div>
      </div>

      {/* Live Interactive 3D India Digital Twin right on the Dashboard */}
      <section className="tw-hero3d-dash">
        <div className="tw-hero3d-dash-canvas">
          <CommandCenter3D
            fleet={fleet}
            selectedTruckId={activeTruck?.id ?? null}
            onSelectTruck={onSelectTruck}
            height={440}
            compact
          />
        </div>
        <div className="tw-hero3d-dash-side">
          <div className="eyebrow" style={{ color: '#38bdf8' }}>LIVE TELEMETRY</div>
          <h3>{activeTruck ? activeTruck.vehicleNumber : 'India Fleet Network'}</h3>
          {activeTruck ? (
            <>
              <p className="tw-hero3d-route">
                {HUB_BY_ID[activeTruck.originId]?.name} → {HUB_BY_ID[activeTruck.destinationId]?.name}
              </p>
              <div className="tw-hero3d-metrics">
                <div><small>Speed</small><b>{activeTruck.speedKmph} km/h</b></div>
                <div><small>ETA</small><b>{formatEta(activeTruck.etaMinutes)}</b></div>
                <div><small>Fuel</small><b>{Math.round(activeTruck.fuelPct)}%</b></div>
                <div><small>Progress</small><b>{Math.round(activeTruck.progress * 100)}%</b></div>
              </div>
              <div className="tw-hero3d-bar">
                <i style={{ width: `${Math.round(activeTruck.progress * 100)}%`, background: activeTruck.accentColor }} />
              </div>
              <small className="tw-hero3d-meta">
                Driver: {activeTruck.driverName} · {activeTruck.lrNumber} · near {activeTruck.nearestHub}
              </small>
            </>
          ) : null}
          <div className="tw-hero3d-btns">
            <button type="button" className="btn btn-primary" onClick={() => openInline('/live-3d', 'Live 3D Command')}><Globe size={14} /> Full 3D Map</button>
            <button type="button" className="btn btn-outline tw-btn-glass" onClick={() => openInline('/tracking', 'Live 3D & SIM Track')}><Truck size={14} /> 3D Highway</button>
            <button type="button" className="btn btn-outline tw-btn-glass" onClick={() => openInline('/fleet', 'Fleet & Drivers')}><Box size={14} /> 3D Fleet</button>
          </div>
          <div className="tw-hero3d-ticker">
            {fleet.slice(0, 4).map((t) => (
              <button
                type="button"
                key={t.id}
                className={activeTruck?.id === t.id ? 'active' : ''}
                onClick={() => onSelectTruck(t.id)}
              >
                <i style={{ background: t.accentColor }} />
                <span>{t.vehicleNumber}</span>
                <em>{t.speedKmph} km/h</em>
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className="tw-lifecycle-bar" aria-label="Bilty to billing workflow">
        <div className="tw-lifecycle-head">
          <div>
            <b>Bilty-to-Billing Lifecycle</b>
            <small>Follow steps 1 → 8 to run every consignment end-to-end</small>
          </div>
          <button type="button" className="btn btn-outline btn-sm" onClick={onOpenGuide}>
            <BookOpen size={13} /> Open full guide &amp; glossary
          </button>
        </div>
        <div className="tw-lifecycle-steps">
          {[
            ['1', 'Quotation', '/quotations'],
            ['2', 'Loading Slip', '/loading'],
            ['3', 'Bilty / LR', '/bilty'],
            ['4', 'Hiring & Memo', '/hiring'],
            ['5', 'Live 3D Track', '/live-3d'],
            ['6', 'Delivery POD', '/pod'],
            ['7', 'GST Invoice', '/billing'],
            ['8', 'Receipt & P&L', '/reports']
          ].map(([num, label, to]) => (
            <button key={num} type="button" onClick={() => openInline(to, label)} className="tw-lifecycle-step" style={{ cursor: 'pointer', font: 'inherit', textAlign: 'left' }}>
              <em>{num}</em>
              <span>{label}</span>
            </button>
          ))}
        </div>
      </section>

      <section className="tw-quick-grid" aria-label="Quick actions">
        <button type="button" onClick={() => openInline('/bilty', 'Lorry Receipt / Bilty')} className="tw-quick red" style={{ width: '100%', textAlign: 'left', cursor: 'pointer', font: 'inherit' }}>
          <span className="tw-quick-icon"><FileText size={20} /></span>
          <span><b>Create Lorry Receipt</b><small>Start a consignment document</small></span>
          <i className="tw-quick-badge">POPULAR</i>
        </button>
        <button type="button" onClick={() => openInline('/tracking', 'Live 3D & SIM Track')} className="tw-quick blue" style={{ width: '100%', textAlign: 'left', cursor: 'pointer', font: 'inherit' }}>
          <span className="tw-quick-icon"><MapPin size={20} /></span>
          <span><b>Track a shipment</b><small>View live route and SIM status</small></span>
        </button>
        <button type="button" onClick={() => openInline('/billing', 'Invoices & Billing')} className="tw-quick green" style={{ width: '100%', textAlign: 'left', cursor: 'pointer', font: 'inherit' }}>
          <span className="tw-quick-icon"><CreditCard size={20} /></span>
          <span><b>Prepare invoice</b><small>Bill completed consignments</small></span>
        </button>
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

      {/* Live E-Way Bill Expiry Alert Strip (Solves #1 Indian Highway Penalty Pain Point!) */}
      {ewbAlerts.length > 0 && (
        <section className="panel" style={{ padding: '14px 18px', borderColor: '#fde68a', background: '#fffbeb' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 10 }}>
            <b style={{ fontSize: 13.5, color: '#92400e' }}>
              ⏱ E-Way Bill Expiry Watch ({ewbAlerts.length} approaching deadline — extend Part-B to avoid RTO penalty)
            </b>
            <button type="button" className="btn btn-outline btn-sm" onClick={() => openInline('/bilty', 'Lorry Receipt / Bilty')}>
              Open Bilty Studio
            </button>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 8 }}>
            {ewbAlerts.slice(0, 4).map((a) => (
              <div key={a.lr} style={{ background: '#fff', border: '1px solid #fde68a', borderRadius: 9, padding: '8px 11px', fontSize: 12 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <b>{a.lr}</b>
                  <span style={{ color: a.hrsLeft < 0 ? '#dc2626' : '#d97706', fontWeight: 700 }}>
                    {a.hrsLeft < 0 ? `Expired ${Math.abs(a.hrsLeft)}h ago` : `${a.hrsLeft}h left`}
                  </span>
                </div>
                <small style={{ color: '#64748b' }}>EWB: {a.ewb} · {a.truck}</small>
              </div>
            ))}
          </div>
        </section>
      )}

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
              <button key={t.id} type="button" onClick={() => openInline('/trips', 'Trips & Active Runs')} className="tw-trip-row" style={{ width: '100%', textAlign: 'left', cursor: 'pointer', font: 'inherit' }}>
                <div>
                  <b>{t.route}</b>
                  <small>{t.customer} · {t.vehicle}</small>
                </div>
                <Status value={t.status} />
                <span className="amount">{t.freight}</span>
              </button>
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
                <button key={a.title} type="button" onClick={() => openInline(a.href, a.title)} className={`tw-attention ${a.tone}`} style={{ width: '100%', textAlign: 'left', cursor: 'pointer', font: 'inherit' }}>
                  <span className="tw-attention-icon"><Icon size={16} /></span>
                  <div>
                    <b>{a.title}</b>
                    <small>{a.detail}</small>
                  </div>
                </button>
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
          {olrForCustomer.map((m) => <DashTile key={m.to} {...m} onOpen={openInline} />)}
        </div>
      </section>

      <section className="tw-section">
        <div className="tw-section-head">
          <h2>For supplier & office</h2>
          <p>Hiring, fleet, accounts and administration</p>
        </div>
        <div className="tw-tile-grid">
          {olrForSupplier.map((m) => <DashTile key={m.to} {...m} onOpen={openInline} />)}
        </div>
      </section>

      {/* Inline Module Sheet — opens ANY Dashboard item right on the Dashboard without navigating! */}
      {inlineView && (
        <div className="tw-inline-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) setInlineView(null) }}>
          <div className="tw-inline-sheet" role="dialog" aria-modal="true" aria-label={inlineView.title}>
            <div className="tw-inline-head no-print">
              <div>
                <small>OPENED INSIDE DASHBOARD · NO NAVIGATION</small>
                <b>{inlineView.title}</b>
              </div>
              <button type="button" className="btn btn-outline btn-sm" onClick={() => setInlineView(null)}>
                <ArrowLeft size={14} /> Back to Dashboard
              </button>
            </div>
            <div className="tw-inline-body">
              {renderInlineModule(inlineView.path)}
            </div>
          </div>
        </div>
      )}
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
          <span>Payment records are stored locally in this browser demo. Direct bank payouts are not executed.</span>
        </div>
      )}
    </div>
  )
}

function SettingsPage({
  user,
  onUserRefresh,
  theme,
  onThemeChange
}: {
  user: AuthUser
  onUserRefresh: (next: AuthUser) => void
  theme: AppThemeId
  onThemeChange: (next: AppThemeId) => void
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
          <div style={{ marginTop: 18 }}>
            <small style={{ display: 'block', fontSize: 12.5, fontWeight: 600, color: 'var(--tw-ink-2)', marginBottom: 8 }}>
              My workspace theme (saved per account)
            </small>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
              {THEME_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onThemeChange(opt.id)}
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'flex-start',
                    gap: 4,
                    padding: '10px 11px',
                    borderRadius: 10,
                    border: theme === opt.id ? `2px solid ${opt.primary}` : '1px solid var(--tw-border-strong)',
                    background: theme === opt.id ? 'var(--tw-primary-soft)' : '#ffffff',
                    cursor: 'pointer',
                    textAlign: 'left'
                  }}
                >
                  <span style={{ display: 'inline-flex', gap: 4 }}>
                    <i style={{ width: 13, height: 13, borderRadius: '50%', background: opt.rail, display: 'inline-block' }} />
                    <i style={{ width: 13, height: 13, borderRadius: '50%', background: opt.primary, display: 'inline-block' }} />
                    <i style={{ width: 13, height: 13, borderRadius: '50%', background: opt.accent, display: 'inline-block' }} />
                  </span>
                  <b style={{ fontSize: 12, color: 'var(--tw-ink)' }}>{opt.label}</b>
                  <small style={{ fontSize: 10.5, color: 'var(--tw-muted)' }}>{opt.tagline}</small>
                </button>
              ))}
            </div>
          </div>
        </section>
        <section className="panel settings-card">
          <h2>Workspace & Integrations</h2>
          <p>Offline-safe local storage keeps your desk working even when highway internet drops. Export a JSON backup anytime.</p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 14 }}>
            <Link className="btn btn-outline" to="/letterhead">Edit company letterhead</Link>
            <button
              type="button"
              className="btn btn-outline"
              onClick={() => {
                const json = exportWorkspaceBackupJson()
                const blob = new Blob([json], { type: 'application/json' })
                const a = document.createElement('a')
                a.href = URL.createObjectURL(blob)
                a.download = `transweb-backup-${new Date().toISOString().slice(0, 10)}.json`
                a.click()
                setPayOk('Offline JSON backup downloaded successfully.')
              }}
            >
              <Download size={14} /> Backup JSON
            </button>
            <label className="btn btn-outline" style={{ margin: 0, cursor: 'pointer', display: 'inline-flex', alignItems: 'center' }}>
              <Upload size={14} /> Restore JSON
              <input
                type="file"
                accept="application/json"
                style={{ display: 'none' }}
                onChange={(e) => {
                  const file = e.target.files?.[0]
                  if (!file) return
                  void file.text().then((text) => {
                    try {
                      const count = importWorkspaceBackupJson(text)
                      setPayOk(`Restored ${count} workspace stores. Refreshing…`)
                      window.setTimeout(() => window.location.reload(), 600)
                    } catch {
                      setPayError('Invalid backup JSON file.')
                    }
                  })
                }}
              />
            </label>
          </div>
          {[
            ['Standalone frontend', true, 'Active'],
            ['Browser localStorage', true, 'Active'],
            ['Demo session', true, 'Active'],
            ['Printable LR / Receipts', true, 'Active'],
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
          <div><h2>Create {config.singular}</h2><p>Saved locally in this browser demo.</p></div>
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
  const [workspaceSearch, setWorkspaceSearch] = useState('')
  const [error, setError] = useState('')
  const location = useLocation()
  const navigate = useNavigate()
  const [liveFleet, setLiveFleet] = useState<LiveTruck[]>(() => {
    const saved = loadSavedCustomTrucks()
    const base = createInitialFleet()
    const known = new Set(base.map((t) => t.vehicleNumber))
    return [...saved.filter((s) => !known.has(s.vehicleNumber)), ...base]
  })
  const [selectedTruckId, setSelectedTruckId] = useState<string | null>(() => createInitialFleet()[0]?.id ?? null)
  const [cmdOpen, setCmdOpen] = useState(false)
  const [guideOpen, setGuideOpen] = useState(false)
  const [menuFilter, setMenuFilter] = useState('')
  const [lang, setLang] = useState<AppLang>(() => loadLang())
  const langRef = useRef<AppLang>(lang)
  langRef.current = lang

  const changeLang = (next: AppLang) => {
    setLang(next)
    langRef.current = next
    saveLang(next)
    // Apply immediately across the ENTIRE page (headings, tables, cards, modals, buttons, placeholders)
    window.setTimeout(() => applyFullAppTranslation(next), 30)
  }

  useEffect(() => {
    applyFullAppTranslation(lang)
    const stop = startTranslationObserver(() => langRef.current)
    return stop
  }, [lang, location.pathname, user])
  const [theme, setTheme] = useState<AppThemeId>(() => getThemeForUser())

  // Load each signed-in user's own saved theme automatically
  useEffect(() => {
    if (user?.email) {
      const next = getThemeForUser(user.email)
      setTheme(next)
      setThemeForUser(next, user.email)
    } else {
      setThemeForUser(theme, null)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.email])

  const changeUserTheme = (next: AppThemeId) => {
    setTheme(next)
    setThemeForUser(next, user?.email ?? null)
  }
  const searchInputRef = useRef<HTMLInputElement>(null)
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({
    WORKSPACE: true,
    DOCUMENTS: true,
    OPERATIONS: true,
    NETWORK: true,
    FINANCE: true,
    ADMINISTRATION: true
  })
  // Auto-expand sidebar group whenever active view changes
  useEffect(() => {
    const matchGroup = groups.find((g) => g.items.some((i) => i.to === location.pathname))
    if (matchGroup) {
      setOpenGroups((prev) => (prev[matchGroup.label] ? prev : { ...prev, [matchGroup.label]: true }))
    }
  }, [location.pathname])

  // Real Cmd/Ctrl + K quick-jump shortcut
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        searchInputRef.current?.focus()
        setCmdOpen(true)
      } else if (e.key === 'Escape') {
        setCmdOpen(false)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const allNavItems = useMemo(
    () => groups.flatMap((g) => g.items.map((item) => ({ ...item, group: g.label }))),
    []
  )
  const cmdMatches = useMemo(() => {
    const q = workspaceSearch.trim().toLowerCase()
    if (!q) return allNavItems.slice(0, 8)
    return allNavItems
      .filter((item) => {
        const navLoc = NAV_LABELS[item.to]
        const grpLoc = GROUP_LABELS[item.group]
        const hay = [
          item.label,
          item.group,
          item.to,
          navLoc?.hi,
          navLoc?.gu,
          navLoc?.mr,
          grpLoc?.hi,
          grpLoc?.gu,
          grpLoc?.mr
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase()
        return hay.includes(q)
      })
      .slice(0, 10)
  }, [allNavItems, workspaceSearch])

  const allGroupsExpanded = groups.every((g) => openGroups[g.label] ?? true)
  const toggleAllGroups = () => {
    const nextState = !allGroupsExpanded
    setOpenGroups(Object.fromEntries(groups.map((g) => [g.label, nextState])))
  }

  const filteredGroups = useMemo(() => {
    const q = menuFilter.trim().toLowerCase()
    if (!q) return groups
    return groups
      .map((g) => {
        const grpLabel = GROUP_LABELS[g.label]
        const groupMatches = `${g.label} ${grpLabel?.hi ?? ''} ${grpLabel?.gu ?? ''} ${grpLabel?.mr ?? ''}`.toLowerCase().includes(q)
        const items = groupMatches
          ? g.items
          : g.items.filter((item) => {
              const loc = NAV_LABELS[item.to]
              return `${item.label} ${item.to} ${loc?.hi ?? ''} ${loc?.gu ?? ''} ${loc?.mr ?? ''}`.toLowerCase().includes(q)
            })
        return { ...g, items }
      })
      .filter((g) => g.items.length > 0)
  }, [menuFilter])

  // Continuous live telemetry simulation tick (shared across Dashboard, Live 3D Tower & Highway Tracking)
  useEffect(() => {
    if (!user) return
    let last = performance.now()
    const timer = window.setInterval(() => {
      const now = performance.now()
      const dt = Math.min(0.4, (now - last) / 1000)
      last = now
      setLiveFleet((prev) => stepFleetSimulation(prev, dt, 1))
    }, 120)
    return () => window.clearInterval(timer)
  }, [user])

  const handleDispatchLiveTruck = (input: {
    vehicleNumber: string
    driverName?: string
    driverPhone?: string
    customer?: string
    originCity?: string
    destinationCity?: string
    tripRef?: string
    freightInr?: number
    bodyType?: TruckBodyType
  }) => {
    const truck = createLiveTruckFromInput(input)
    saveCustomTruck(truck)
    setLiveFleet((prev) => [truck, ...prev.filter((t) => t.vehicleNumber !== truck.vehicleNumber)])
    setSelectedTruckId(truck.id)
    return truck
  }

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
        handleDispatchLiveTruck({
          customer: values[0],
          originCity: values[1],
          destinationCity: values[2],
          vehicleNumber: values[3] || `GJ-01-TW-${Date.now().toString().slice(-4)}`,
          freightInr: Number(values[4]) || 48000,
          tripRef: row.id
        })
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

  if (location.pathname.startsWith('/view-bilty/')) {
    return (
      <Routes>
        <Route path="/view-bilty/:lrNumber" element={<PublicBiltyViewPage />} />
        <Route path="*" element={<Navigate to="/bilty" replace />} />
      </Routes>
    )
  }

  if (authChecking) {
    return (
      <div className="tw-boot-screen">
        <div className="tw-boot-card">
          <div className="tw-boot-mark"><Truck size={24} /></div>
          <b>Trans<span>Web</span></b>
          <small>Loading live 3D transport workspace…</small>
          <div className="tw-boot-bar"><i /></div>
        </div>
      </div>
    )
  }

  if (!user) {
    return <PublicSite onSuccess={setUser} />
  }

  const active =
    location.pathname === '/'
      ? (NAV_LABELS['/']?.[lang] ?? 'Dashboard')
      : (NAV_LABELS[location.pathname]?.[lang] ?? pathTitle[location.pathname] ?? 'Workspace')
  const activeGroupObj = groups.find((g) => g.items.some((i) => i.to === location.pathname))
  const initials = user.name.split(' ').map((p) => p[0]).join('').slice(0, 2).toUpperCase()
  const fy = `${new Date().getFullYear()}-${(new Date().getFullYear() + 1).toString().slice(-2)}`

  return (
    <div className="app-shell tw-3d">
      {mobileOpen && <button type="button" className="sidebar-backdrop" aria-label="Close menu" onClick={() => setMobileOpen(false)} />}
      <aside className={`sidebar ${mobileOpen ? 'open' : ''}`} aria-label="Main navigation">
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
          <div style={{ minWidth: 0 }}>
            <b>{user.companyName}</b>
            <small>FY {fy} · Settings</small>
          </div>
        </Link>

        <div className="tw-nav-tools">
          <label className="tw-nav-search" aria-label="Filter menu">
            <Search size={13} />
            <input
              type="text"
              value={menuFilter}
              onChange={(e) => setMenuFilter(e.target.value)}
              placeholder={lang === 'hi' ? 'मेनू खोजें…' : lang === 'gu' ? 'મેનૂ શોધો…' : lang === 'mr' ? 'मेनू शोधा…' : 'Filter menu…'}
            />
            {menuFilter && (
              <button type="button" className="tw-nav-clear" aria-label="Clear filter" onClick={() => setMenuFilter('')}>
                <X size={12} />
              </button>
            )}
          </label>
          <button
            type="button"
            className="tw-nav-collapse-btn"
            onClick={toggleAllGroups}
            title={allGroupsExpanded ? 'Collapse all' : 'Expand all'}
            aria-label={allGroupsExpanded ? 'Collapse all' : 'Expand all'}
          >
            {allGroupsExpanded ? <ChevronsDownUp size={14} /> : <ChevronsUpDown size={14} />}
          </button>
        </div>

        <nav className="tw-nav-scroll">
          {filteredGroups.length === 0 ? (
            <div className="tw-nav-empty">
              <span>{lang === 'hi' ? 'कोई मेनू नहीं मिला' : lang === 'gu' ? 'કોઈ મેનૂ મળ્યું નથી' : lang === 'mr' ? 'कोणतेही मेनू आढळले नाही' : 'No menu items match'}</span>
              <button type="button" onClick={() => setMenuFilter('')}>
                {lang === 'hi' ? 'फ़िल्टर हटाएं' : lang === 'gu' ? 'ફિલ્ટર દૂર કરો' : lang === 'mr' ? 'फिल्टर काढा' : 'Clear filter'}
              </button>
            </div>
          ) : (
            filteredGroups.map((group) => {
              const isSearching = Boolean(menuFilter.trim())
              const isOpen = isSearching || (openGroups[group.label] ?? true)
              const hasActive = activeGroupObj?.label === group.label
              return (
                <div key={group.label} className={`tw-nav-group ${hasActive ? 'has-active' : ''}`}>
                  <button
                    type="button"
                    className={`tw-nav-group-btn ${isOpen ? 'open' : ''}`}
                    onClick={() => setOpenGroups((prev) => ({ ...prev, [group.label]: !(prev[group.label] ?? true) }))}
                    aria-expanded={isOpen}
                  >
                    <span className="tw-nav-group-label">
                      {hasActive && !isOpen && <i className="tw-nav-active-dot" />}
                      {GROUP_LABELS[group.label]?.[lang] ?? group.label}
                    </span>
                    <span className="tw-nav-group-meta">
                      <em className="tw-nav-count">{group.items.length}</em>
                      <ChevronDown size={13} className="tw-caret" />
                    </span>
                  </button>
                  {isOpen && (
                    <div className="tw-nav-items">
                      {group.items.map((item) => {
                        const localizedLabel = NAV_LABELS[item.to]?.[lang] ?? item.label
                        return (
                          <NavLink
                            key={item.to}
                            to={item.to}
                            end={item.to === '/'}
                            title={localizedLabel}
                            onClick={() => setMobileOpen(false)}
                            className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
                          >
                            <item.icon size={16} />
                            <span className="tw-nav-text">{localizedLabel}</span>
                            {item.step && <em className="tw-nav-step">{item.step}</em>}
                            {item.to === '/live-3d' && (
                              <span className="tw-nav-live-badge"><i /> LIVE</span>
                            )}
                          </NavLink>
                        )
                      })}
                    </div>
                  )}
                </div>
              )
            })
          )}
        </nav>

        <div className="sidebar-bottom">
          <button
            type="button"
            className="tw-nav-guide-btn"
            onClick={() => {
              setMobileOpen(false)
              setGuideOpen(true)
            }}
          >
            <BookOpen size={14} />
            <span>{lang === 'hi' ? 'कार्यप्रणाली गाइड (1→8)' : lang === 'gu' ? 'કાર્યપ્રણાલી ગાઇડ (1→8)' : lang === 'mr' ? 'कार्यपद्धती मार्गदर्शिका (1→8)' : 'Workflow guide (1→8)'}</span>
          </button>
          <div className="profile">
            <div className="profile-avatar">{initials}</div>
            <div style={{ minWidth: 0 }}>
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
              {location.pathname !== '/' && (
                <button
                  type="button"
                  className="tw-topbar-back"
                  onClick={() => navigate('/')}
                  title="Back to Dashboard"
                >
                  <ArrowLeft size={14} /> Back
                </button>
              )}
              {activeGroupObj ? (GROUP_LABELS[activeGroupObj.label]?.[lang] ?? activeGroupObj.label) : 'Workspace'} <span>/</span> <b>{active}</b>
            </div>
          </div>
          <div className="tw-cmd-wrap">
            <form
              className="workspace-search"
              onSubmit={(e) => {
                e.preventDefault()
                if (cmdMatches[0]) {
                  navigate(cmdMatches[0].to)
                  setWorkspaceSearch('')
                  setCmdOpen(false)
                  searchInputRef.current?.blur()
                }
              }}
            >
              <Search size={15} />
              <input
                ref={searchInputRef}
                value={workspaceSearch}
                onFocus={() => setCmdOpen(true)}
                onBlur={() => window.setTimeout(() => setCmdOpen(false), 160)}
                onChange={(e) => {
                  setWorkspaceSearch(e.target.value)
                  setCmdOpen(true)
                }}
                placeholder={UI_TEXT.searchPlaceholder[lang]}
                aria-label="Search workspace"
              />
              <kbd>⌘ K</kbd>
            </form>
            {cmdOpen && (
              <div className="tw-cmd-dropdown" role="listbox">
                <div className="tw-cmd-head">{workspaceSearch.trim() ? 'Matching pages' : 'Quick navigation'}</div>
                {cmdMatches.length === 0 ? (
                  <div style={{ padding: '12px 10px', fontSize: 12.5, color: '#94a3b8' }}>No matching page found</div>
                ) : (
                  cmdMatches.map((item) => (
                    <button
                      type="button"
                      key={item.to}
                      className="tw-cmd-option"
                      onMouseDown={(e) => {
                        e.preventDefault()
                        navigate(item.to)
                        setWorkspaceSearch('')
                        setCmdOpen(false)
                      }}
                    >
                      <item.icon size={15} />
                      <span>{NAV_LABELS[item.to]?.[lang] ?? item.label}</span>
                      <small>{GROUP_LABELS[item.group]?.[lang] ?? item.group}</small>
                    </button>
                  ))
                )}
              </div>
            )}
          </div>
          <div className="top-actions">
            <div className="tw-lang-switch" title="Language / भाषा / ભાષા">
              {LANG_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  title={opt.native}
                  className={lang === opt.id ? 'active' : ''}
                  onClick={() => changeLang(opt.id)}
                >
                  {opt.label}
                </button>
              ))}
            </div>
            <div className="tw-theme-switcher" title="Switch color theme">
              {THEME_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  aria-label={`Theme: ${opt.label}`}
                  title={opt.label}
                  className={`tw-theme-dot ${theme === opt.id ? 'active' : ''}`}
                  style={{ background: opt.primary }}
                  onClick={() => changeUserTheme(opt.id)}
                />
              ))}
            </div>
            <span className="demo-chip live"><i /> Online</span>
            <button type="button" className="icon-btn" title="Transporter Workflow Guide" onClick={() => setGuideOpen(true)}><CircleHelp size={18} /></button>
            <div className="top-divider" />
            <div className="top-user" title={user.name}>{initials}</div>
            <button type="button" className="btn btn-outline logout-top" onClick={logout}><LogOut size={15} /> Sign out</button>
          </div>
        </header>

        <main className={`content ${location.pathname === '/live-3d' ? 'content-live3d' : ''}`}>
          {error && <div className="api-error">{error}</div>}
          <Routes>
            <Route
              path="/"
              element={
                <Dashboard
                  data={dashboard}
                  loading={loadingData}
                  companyName={user.companyName}
                  userName={user.name}
                  fleet={liveFleet}
                  selectedTruckId={selectedTruckId}
                  onSelectTruck={setSelectedTruckId}
                  onOpenGuide={() => setGuideOpen(true)}
                  renderInlineModule={(path) => {
                    switch (path) {
                      case '/live-3d':
                        return <LiveOps3DPage fleet={liveFleet} selectedTruckId={selectedTruckId} onSelectTruck={setSelectedTruckId} onDispatchTruck={handleDispatchLiveTruck} />
                      case '/quotations':
                        return <QuotationPage />
                      case '/loading':
                        return <LoadingSlipPage />
                      case '/bilty':
                        return <BiltyPage />
                      case '/hiring':
                        return <TruckHiringPage />
                      case '/memo':
                        return <MemoPage />
                      case '/pod':
                        return <PodPage />
                      case '/bookings':
                        return <BookingsPage onDispatchLiveTruck={handleDispatchLiveTruck} />
                      case '/trips':
                        return <TripsPage fleet={liveFleet} onSelectTruck={setSelectedTruckId} onDispatchTruck={handleDispatchLiveTruck} />
                      case '/tracking':
                        return <TrackingPage fleet={liveFleet} selectedTruckId={selectedTruckId} onSelectTruck={setSelectedTruckId} onTrackVehicle={(truck) => { saveCustomTruck(truck); setLiveFleet((prev) => [truck, ...prev.filter((t) => t.vehicleNumber !== truck.vehicleNumber)]); setSelectedTruckId(truck.id) }} />
                      case '/attendance':
                        return <AttendancePage />
                      case '/parties':
                        return <NetworkPartiesPage />
                      case '/fleet':
                        return <Fleet3DPage records={records.fleet ?? []} onAdd={() => setModal('fleet')} loading={loadingData} />
                      case '/visiting-card':
                        return <NetworkExtrasPage user={user} initialTab="visiting" />
                      case '/credit-notes':
                        return <NetworkExtrasPage user={user} initialTab="notes" />
                      case '/billing':
                        return <FinanceDocumentsPage />
                      case '/payment-receipts':
                        return <FinanceDocumentsPage initialMode="receipt" />
                      case '/paid-advice':
                        return <FinanceDocumentsPage initialMode="advice" />
                      case '/expenses':
                        return <ExpensesPage />
                      case '/ledgers':
                        return <LedgersPage />
                      case '/reports':
                        return <ReportsPage />
                      case '/branches':
                        return <BranchesPage />
                      case '/users':
                        return <UsersRolesPage />
                      case '/letterhead':
                        return <LetterheadPage user={user} onLogoChange={(logoUrl) => setUser((u) => u ? { ...u, companyLogo: logoUrl } : u)} />
                      case '/settings':
                        return <SettingsPage user={user} onUserRefresh={setUser} theme={theme} onThemeChange={changeUserTheme} />
                      default:
                        return <BiltyPage />
                    }
                  }}
                />
              }
            />
            <Route
              path="/live-3d"
              element={
                <LiveOps3DPage
                  fleet={liveFleet}
                  selectedTruckId={selectedTruckId}
                  onSelectTruck={setSelectedTruckId}
                  onDispatchTruck={handleDispatchLiveTruck}
                />
              }
            />
            <Route path="/bilty" element={<BiltyPage />} />
            <Route path="/loading" element={<LoadingSlipPage />} />
            <Route path="/quotations" element={<QuotationPage />} />
            <Route path="/hiring" element={<TruckHiringPage />} />
            <Route path="/memo" element={<MemoPage />} />
            <Route path="/pod" element={<PodPage />} />
            <Route path="/bookings" element={<BookingsPage onDispatchLiveTruck={handleDispatchLiveTruck} />} />
            <Route path="/trips" element={<TripsPage fleet={liveFleet} onSelectTruck={setSelectedTruckId} onDispatchTruck={handleDispatchLiveTruck} />} />
            <Route path="/expenses" element={<ExpensesPage />} />
            <Route path="/ledgers" element={<LedgersPage />} />
            <Route path="/branches" element={<BranchesPage />} />
            <Route path="/users" element={<UsersRolesPage />} />
            <Route path="/billing" element={<FinanceDocumentsPage />} />
            <Route path="/payment-receipts" element={<FinanceDocumentsPage initialMode="receipt" />} />
            <Route path="/paid-advice" element={<FinanceDocumentsPage initialMode="advice" />} />
            <Route path="/attendance" element={<AttendancePage />} />
            <Route
              path="/tracking"
              element={
                <TrackingPage
                  fleet={liveFleet}
                  selectedTruckId={selectedTruckId}
                  onSelectTruck={setSelectedTruckId}
                  onTrackVehicle={(truck) => {
                    saveCustomTruck(truck)
                    setLiveFleet((prev) => [truck, ...prev.filter((t) => t.vehicleNumber !== truck.vehicleNumber)])
                    setSelectedTruckId(truck.id)
                  }}
                />
              }
            />
            <Route
              path="/fleet"
              element={
                <Fleet3DPage
                  records={records.fleet ?? []}
                  onAdd={() => setModal('fleet')}
                  loading={loadingData}
                />
              }
            />
            <Route path="/reports" element={<ReportsPage />} />
            <Route path="/letterhead" element={<LetterheadPage user={user} onLogoChange={(logoUrl) => setUser((u) => u ? { ...u, companyLogo: logoUrl } : u)} />} />
            <Route path="/directory" element={<Navigate to="/" replace />} />
            <Route path="/posts" element={<Navigate to="/" replace />} />
            <Route path="/visiting-card" element={<NetworkExtrasPage user={user} initialTab="visiting" />} />
            <Route path="/credit-notes" element={<NetworkExtrasPage user={user} initialTab="notes" />} />
            <Route path="/parties" element={<NetworkPartiesPage />} />
            <Route path="/customers" element={<Navigate to="/parties" replace />} />
            <Route path="/transporters" element={<Navigate to="/parties" replace />} />
            <Route path="/invoices" element={<Navigate to="/billing" replace />} />
            <Route path="/payments" element={<Navigate to="/payment-receipts" replace />} />
            {Object.keys(moduleConfigs).filter((k) => !['customers', 'transporters', 'bilty', 'reports', 'loading', 'quotations', 'hiring', 'memo', 'pod', 'expenses', 'tracking', 'invoices', 'payments', 'fleet', 'bookings', 'trips', 'ledgers', 'branches', 'users'].includes(k)).map((k) => (
              <Route
                key={k}
                path={`/${k}`}
                element={<ModulePage module={k} records={records[k] ?? []} onAdd={() => setModal(k)} loading={loadingData} />}
              />
            ))}
            <Route path="/settings" element={<SettingsPage user={user} onUserRefresh={setUser} theme={theme} onThemeChange={changeUserTheme} />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
      </div>

      {modal && (modal === 'customers' || modal === 'transporters')
        ? <PartyRegisterModal type={modal} onClose={() => setModal(null)} onSave={onSave} saving={saving} />
        : modal && <CreateModal module={modal} onClose={() => setModal(null)} onSave={onSave} saving={saving} />}
      <GuideDrawer open={guideOpen} onClose={() => setGuideOpen(false)} />
    </div>
  )
}
