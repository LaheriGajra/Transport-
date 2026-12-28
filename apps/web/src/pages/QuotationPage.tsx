import { useEffect, useMemo, useState } from 'react'
import {
  ArrowRight,
  CheckCircle2,
  CheckSquare,
  Eye,
  FileText,
  Plus,
  Printer,
  Search,
  Share2,
  ShieldCheck,
  Square,
  Trash2,
  TrendingUp,
  X
} from 'lucide-react'
import { fetchLetterhead, fetchModule } from '../api'
import {
  createEmptyBilty,
  loadFullBilties,
  loadTemplates,
  saveFullBilties,
  saveTemplates
} from '../lib/biltyStore'
import BiltyPaperRenderer from '../components/bilty/BiltyPaperRenderer'
import type { BiltyCopyType, FullBilty } from '../types/bilty'
import { formatInr } from '../lib/format'
import type { Letterhead } from '../types/documents'
import type { RecordItem } from '../types'

type QuoteStatus = 'Draft' | 'Sent' | 'Negotiation' | 'Accepted' | 'Rejected' | 'Expired'

export type QuoteLine = {
  id: string
  origin: string
  destination: string
  vehicleType: string
  capacityTons: number
  transitDays: number
  quotedRate: number
  estimatedCost: number
}

type Inclusions = {
  hamaliIncluded: boolean
  tollIncluded: boolean
  doorDeliveryIncluded: boolean
  insuranceIncluded: boolean
}

export type QuotationRecord = {
  id: string
  quoteNumber: string
  quoteDate: string
  validUntil: string
  status: QuoteStatus
  customerName: string
  contactPerson: string
  customerPhone: string
  customerGstin: string
  gstMode: 'RCM 5%' | 'Forward Charge 12%' | 'Exempt'
  paymentTerms: string
  freeHours: number
  detentionPerDay: number
  inclusions: Inclusions
  lines: QuoteLine[]
  remarks: string
  convertedRef: string | null
}

const QUOTES_KEY = 'transportos-demo:quotations-v2'
const SLIPS_KEY = 'transportos-demo:loading-slips-v2'

function datePlus(days: number) {
  const d = new Date()
  d.setDate(d.getDate() + days)
  return d.toISOString().slice(0, 10)
}

const SEEDED_QUOTES: QuotationRecord[] = [
  {
    id: 'QT-209',
    quoteNumber: 'QT-209',
    quoteDate: datePlus(-1),
    validUntil: datePlus(10),
    status: 'Sent',
    customerName: 'Arctic Foods Pvt Ltd',
    contactPerson: 'Rajesh Patel (Logistics Head)',
    customerPhone: '9876543210',
    customerGstin: '24AAACA1234A1Z5',
    gstMode: 'RCM 5%',
    paymentTerms: '15 Days Credit after POD',
    freeHours: 8,
    detentionPerDay: 3500,
    inclusions: { hamaliIncluded: false, tollIncluded: true, doorDeliveryIncluded: true, insuranceIncluded: false },
    lines: [
      { id: 'ql1', origin: 'Ahmedabad', destination: 'Delhi NCR', vehicleType: '20 ft Cold-Chain Reefer', capacityTons: 12, transitDays: 2, quotedRate: 64000, estimatedCost: 49500 },
      { id: 'ql2', origin: 'Ahmedabad', destination: 'Mumbai', vehicleType: '20 ft Cold-Chain Reefer', capacityTons: 12, transitDays: 1, quotedRate: 46000, estimatedCost: 35800 }
    ],
    remarks: 'Continuous -18°C temperature logger report provided with every POD. Rate subject to diesel price ±5%.',
    convertedRef: null
  },
  {
    id: 'QT-208',
    quoteNumber: 'QT-208',
    quoteDate: datePlus(-4),
    validUntil: datePlus(6),
    status: 'Accepted',
    customerName: 'Nexus Industries',
    contactPerson: 'Meena Shah',
    customerPhone: '9898112233',
    customerGstin: '24AAACN5678B1Z2',
    gstMode: 'RCM 5%',
    paymentTerms: '50% Advance / 50% on Delivery',
    freeHours: 12,
    detentionPerDay: 2500,
    inclusions: { hamaliIncluded: true, tollIncluded: true, doorDeliveryIncluded: true, insuranceIncluded: false },
    lines: [
      { id: 'ql3', origin: 'Surat', destination: 'Pune', vehicleType: '32 ft Multi-Axle Container', capacityTons: 20, transitDays: 2, quotedRate: 36200, estimatedCost: 29400 }
    ],
    remarks: 'Waterproof sealed container guaranteed for fabric & yarn rolls.',
    convertedRef: 'OVT/LTL/20310'
  },
  {
    id: 'QT-207',
    quoteNumber: 'QT-207',
    quoteDate: datePlus(-14),
    validUntil: datePlus(-2),
    status: 'Expired',
    customerName: 'Kaveri Auto Components',
    contactPerson: 'S. Subramanian',
    customerPhone: '9840778899',
    customerGstin: '33AAACK6655F1Z7',
    gstMode: 'Forward Charge 12%',
    paymentTerms: '30 Days Credit after POD',
    freeHours: 12,
    detentionPerDay: 4000,
    inclusions: { hamaliIncluded: false, tollIncluded: true, doorDeliveryIncluded: false, insuranceIncluded: true },
    lines: [
      { id: 'ql4', origin: 'Chennai', destination: 'Bengaluru', vehicleType: 'Heavy Steel Flatbed', capacityTons: 25, transitDays: 1, quotedRate: 54900, estimatedCost: 44000 }
    ],
    remarks: 'Quote expired — revise rate before dispatching new truck.',
    convertedRef: null
  }
]

function loadQuotes(): QuotationRecord[] {
  try {
    const raw = localStorage.getItem(QUOTES_KEY)
    if (!raw) return SEEDED_QUOTES
    const parsed = JSON.parse(raw) as QuotationRecord[]
    return Array.isArray(parsed) && parsed.length ? parsed : SEEDED_QUOTES
  } catch {
    return SEEDED_QUOTES
  }
}

function saveQuotes(items: QuotationRecord[]) {
  localStorage.setItem(QUOTES_KEY, JSON.stringify(items))
}

function makeEmptyQuote(num: number): QuotationRecord {
  return {
    id: `QT-${num}`,
    quoteNumber: `QT-${num}`,
    quoteDate: datePlus(0),
    validUntil: datePlus(10),
    status: 'Draft',
    customerName: '',
    contactPerson: '',
    customerPhone: '',
    customerGstin: '',
    gstMode: 'RCM 5%',
    paymentTerms: '15 Days Credit after POD',
    freeHours: 12,
    detentionPerDay: 2500,
    inclusions: { hamaliIncluded: false, tollIncluded: true, doorDeliveryIncluded: true, insuranceIncluded: false },
    lines: [
      { id: `ql-${Date.now()}`, origin: 'Ahmedabad', destination: 'Mumbai', vehicleType: '32 ft Multi-Axle Container', capacityTons: 18, transitDays: 2, quotedRate: 45000, estimatedCost: 36000 }
    ],
    remarks: 'Rates valid till mentioned date. Subject to truck availability & diesel variation beyond ±5%.',
    convertedRef: null
  }
}

function quoteTotals(q: QuotationRecord) {
  const revenue = q.lines.reduce((s, l) => s + Number(l.quotedRate || 0), 0)
  const cost = q.lines.reduce((s, l) => s + Number(l.estimatedCost || 0), 0)
  const profit = revenue - cost
  const margin = revenue > 0 ? Math.round((profit / revenue) * 100) : 0
  return { revenue, cost, profit, margin }
}

const INCLUSION_ITEMS: Array<[keyof Inclusions, string]> = [
  ['tollIncluded', 'Toll & State Border Tax'],
  ['hamaliIncluded', 'Hamali / Loading & Unloading'],
  ['doorDeliveryIncluded', 'Door Pickup & Delivery'],
  ['insuranceIncluded', 'Transit Cargo Insurance']
]

export default function QuotationPage() {
  const [quotes, setQuotes] = useState<QuotationRecord[]>(() => loadQuotes())
  const [customers, setCustomers] = useState<RecordItem[]>([])
  const [letterhead, setLetterhead] = useState<Letterhead | null>(null)
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [modalOpen, setModalOpen] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [form, setForm] = useState<QuotationRecord>(() => makeEmptyQuote(210))
  const [viewing, setViewing] = useState<QuotationRecord | null>(null)
  const [inlineBilty, setInlineBilty] = useState<FullBilty | null>(null)
  const [inlineCopy, setInlineCopy] = useState<BiltyCopyType>('Consignor')
  const [notice, setNotice] = useState('')

  useEffect(() => {
    void (async () => {
      try {
        const [lh, cust] = await Promise.all([fetchLetterhead(), fetchModule('customers')])
        setLetterhead(lh)
        setCustomers(cust)
      } catch {
        /* local fallback */
      }
    })()
  }, [])

  const updateQuotes = (next: QuotationRecord[]) => {
    setQuotes(next)
    saveQuotes(next)
  }

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return quotes.filter((item) => {
      if (statusFilter !== 'all' && item.status !== statusFilter) return false
      if (!q) return true
      const routes = item.lines.map((l) => `${l.origin} ${l.destination} ${l.vehicleType}`).join(' ')
      return `${item.quoteNumber} ${item.customerName} ${item.contactPerson} ${routes}`.toLowerCase().includes(q)
    })
  }, [quotes, query, statusFilter])

  const openCreate = () => {
    setEditingId(null)
    setForm(makeEmptyQuote(210 + quotes.length))
    setModalOpen(true)
  }

  const openEdit = (q: QuotationRecord) => {
    setEditingId(q.id)
    setForm(q)
    setModalOpen(true)
  }

  const updateLine = (id: string, patch: Partial<QuoteLine>) => {
    setForm((old) => ({
      ...old,
      lines: old.lines.map((l) => (l.id === id ? { ...l, ...patch } : l))
    }))
  }

  const addLine = () => {
    setForm((old) => ({
      ...old,
      lines: [
        ...old.lines,
        { id: `ql-${Date.now()}`, origin: '', destination: '', vehicleType: '32 ft Multi-Axle Container', capacityTons: 18, transitDays: 2, quotedRate: 0, estimatedCost: 0 }
      ]
    }))
  }

  const removeLine = (id: string) => {
    setForm((old) => (old.lines.length <= 1 ? old : { ...old, lines: old.lines.filter((l) => l.id !== id) }))
  }

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.customerName.trim()) return
    if (editingId) {
      updateQuotes(quotes.map((q) => (q.id === editingId ? form : q)))
      setNotice(`Updated Quotation ${form.quoteNumber}.`)
    } else {
      updateQuotes([form, ...quotes])
      setNotice(`Created Quotation ${form.quoteNumber} ready to share on WhatsApp.`)
    }
    setModalOpen(false)
    setViewing(form)
  }

  /** 1-Click Convert Accepted Quote → Loading Slip */
  const convertToLoadingSlip = (q: QuotationRecord) => {
    const first = q.lines[0]
    const raw = localStorage.getItem(SLIPS_KEY)
    const slips = raw ? (JSON.parse(raw) as Array<Record<string, unknown>>) : []
    const slipNo = `LS-${310 + slips.length}`
    const newSlip = {
      id: slipNo,
      slipNumber: slipNo,
      slipDate: datePlus(0),
      status: 'Waiting at Gate',
      party: q.customerName,
      loadingPoint: `${first?.origin || ''} Factory Gate`,
      origin: first?.origin || '',
      destination: first?.destination || '',
      tripRef: q.quoteNumber,
      vehicleNumber: 'TBA',
      vehicleType: first?.vehicleType || '32 ft Container',
      driverName: '',
      driverPhone: '',
      licenseNo: '',
      transporter: letterhead?.name || 'One Vision Transport',
      material: 'As per approved quotation',
      packing: 'Cartons',
      packages: 0,
      tareWeightKg: 0,
      grossWeightKg: 0,
      gateInTime: '09:00',
      loadingStartTime: '',
      gateOutTime: '',
      freeHours: q.freeHours,
      detentionRatePerHr: Math.round(q.detentionPerDay / 24),
      hamaliAmount: 0,
      driverAdvance: 0,
      sealNumber: '',
      inspection: { bodyDry: true, tarpaulinOk: true, floorClean: true, lockSealOk: true, docsValid: true, reeferPreCooled: false },
      remarks: `Created from Quotation ${q.quoteNumber} @ ${formatInr(first?.quotedRate || 0)}`,
      linkedLrNumber: null
    }
    localStorage.setItem(SLIPS_KEY, JSON.stringify([newSlip, ...slips]))
    updateQuotes(quotes.map((x) => (x.id === q.id ? { ...x, status: 'Accepted', convertedRef: slipNo } : x)))
    setNotice(`Accepted ${q.quoteNumber} → created Loading Slip ${slipNo} (saved under Loading Slips without leaving this page).`)
  }

  /** 1-Click Convert Accepted Quote → Multi-Format Bilty */
  const convertToBilty = (q: QuotationRecord) => {
    const first = q.lines[0]
    const templates = loadTemplates()
    const isReefer = (first?.vehicleType || '').toLowerCase().includes('reefer')
    const tpl =
      (isReefer ? templates.find((t) => t.formatType === 'reefer') : templates.find((t) => t.isDefault)) ??
      templates[0]
    const bilty = createEmptyBilty(tpl)
    bilty.tripRef = q.quoteNumber
    bilty.consignorName = q.customerName
    bilty.consignorGstin = q.customerGstin
    bilty.consignorPhone = q.customerPhone
    bilty.origin = first?.origin || ''
    bilty.destination = first?.destination || ''
    bilty.vehicleType = first?.vehicleType || bilty.vehicleType
    bilty.charges.basicFreight = first?.quotedRate || 0
    bilty.remarks = `Booked under Quotation ${q.quoteNumber}. ${q.remarks}`.trim()
    saveFullBilties([bilty, ...loadFullBilties()])
    saveTemplates(templates.map((t) => (t.id === tpl.id ? { ...t, nextNumber: t.nextNumber + 1 } : t)))
    updateQuotes(quotes.map((x) => (x.id === q.id ? { ...x, status: 'Accepted', convertedRef: bilty.lrNumber } : x)))
    setNotice(`Accepted ${q.quoteNumber} → created Bilty ${bilty.lrNumber}! Showing Bilty right here.`)
    setInlineCopy('Consignor')
    setInlineBilty(bilty)
  }

  const shareWhatsapp = (q: QuotationRecord) => {
    const lines = q.lines
      .map((l) => `• ${l.origin} → ${l.destination} (${l.vehicleType}, ${l.capacityTons}T): *${formatInr(l.quotedRate)}* (${l.transitDays}d transit)`)
      .join('\n')
    const msg =
      `*FREIGHT QUOTATION: ${q.quoteNumber}*\n` +
      `From: ${letterhead?.name || 'One Vision Transport'}\n` +
      `To: ${q.customerName}\n\n` +
      `${lines}\n\n` +
      `GST: ${q.gstMode} | Terms: ${q.paymentTerms}\n` +
      `Halting: ${formatInr(q.detentionPerDay)}/day after ${q.freeHours} free hrs\n` +
      `Valid Until: *${q.validUntil}*`
    window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, '_blank', 'noopener,noreferrer')
  }

  const formTotals = quoteTotals(form)
  const pipelineVal = quotes.filter((q) => ['Draft', 'Sent', 'Negotiation'].includes(q.status)).reduce((s, q) => s + quoteTotals(q).revenue, 0)
  const wonVal = quotes.filter((q) => q.status === 'Accepted').reduce((s, q) => s + quoteTotals(q).revenue, 0)

  return (
    <div className="page-stack">
      <div className="page-heading">
        <div>
          <div className="eyebrow">SALES, RATE OFFERS &amp; MARGIN CONTROL</div>
          <h1>Freight Quotations</h1>
          <p>Compare routes &amp; truck sizes, check expected profit margin before quoting, lock terms &amp; convert accepted deals straight into Loading Slips or Bilties.</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={openCreate}>
          <Plus size={16} /> New Quotation
        </button>
      </div>

      {/* Plain-English purpose strip */}
      <div className="demo-note" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <ShieldCheck size={18} />
        <span>
          <b>Why transporters send Quotations first:</b> Locks your exact freight rate, <b>inclusions vs. extras</b> (toll, hamali, insurance), <b>GST mode</b>, and <b>detention/halting rate</b> in writing — stops invoice arguments later and protects your profit margin before hiring a truck!
        </span>
      </div>

      {notice && <div className="demo-note" style={{ background: '#ecfdf5', borderColor: '#a7f3d0', color: '#065f46' }}><b>✓ {notice}</b></div>}

      {/* KPI Strip */}
      <div className="stats-grid">
        <div className="stat-card"><span>Total Quotes</span><strong>{quotes.length}</strong><small className="muted">All offers</small></div>
        <div className="stat-card"><span>Open Pipeline</span><strong>{formatInr(pipelineVal)}</strong><small className="muted">Draft / Sent / Negotiation</small></div>
        <div className="stat-card"><span>Accepted (Won)</span><strong style={{ color: '#059669' }}>{formatInr(wonVal)}</strong><small className="positive">{quotes.filter((q) => q.status === 'Accepted').length} deals locked</small></div>
        <div className="stat-card"><span>Avg Margin Check</span><strong>{quotes.length ? Math.round(quotes.reduce((s, q) => s + quoteTotals(q).margin, 0) / quotes.length) : 0}%</strong><small className="muted">Internal only (hidden on PDF)</small></div>
      </div>

      {/* Toolbar */}
      <div className="toolbar">
        <div className="search-box">
          <Search size={16} />
          <input placeholder="Search quote no., customer, route, truck…" value={query} onChange={(e) => setQuery(e.target.value)} />
        </div>
        <div className="copy-tabs" style={{ margin: 0 }}>
          {(['all', 'Draft', 'Sent', 'Accepted', 'Expired'] as const).map((st) => (
            <button key={st} type="button" className={statusFilter === st ? 'active' : ''} onClick={() => setStatusFilter(st)}>
              {st === 'all' ? 'All' : st}
            </button>
          ))}
        </div>
        <span className="record-count">{filtered.length} quotes</span>
      </div>

      {/* Register Table */}
      <section className="panel data-panel">
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>QUOTE NO.</th>
                <th>CUSTOMER</th>
                <th>ROUTES / TRUCKS</th>
                <th>QUOTED VALUE</th>
                <th>EST. MARGIN</th>
                <th>VALIDITY</th>
                <th>STATUS</th>
                <th>ACTIONS</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((q) => {
                const t = quoteTotals(q)
                const expired = q.status !== 'Accepted' && q.validUntil < datePlus(0)
                return (
                  <tr key={q.id}>
                    <td>
                      <button
                        type="button"
                        onClick={() => setViewing(q)}
                        style={{ border: 0, background: 'transparent', padding: 0, cursor: 'pointer', textAlign: 'left' }}
                      >
                        <span className="id-cell" style={{ textDecoration: 'underline' }}>{q.quoteNumber}</span>
                        <small className="sub-cell">{q.quoteDate}</small>
                      </button>
                    </td>
                    <td>
                      <b>{q.customerName}</b>
                      <small className="sub-cell">{q.contactPerson || q.customerPhone || '—'}</small>
                    </td>
                    <td>
                      <b>{q.lines[0]?.origin} → {q.lines[0]?.destination}</b>
                      <small className="sub-cell">
                        {q.lines[0]?.vehicleType}{q.lines.length > 1 ? ` +${q.lines.length - 1} more` : ''}
                      </small>
                    </td>
                    <td className="amount">{formatInr(t.revenue)}</td>
                    <td>
                      <b style={{ color: t.profit >= 0 ? '#059669' : '#dc2626', fontSize: 12 }}>
                        {t.margin}% ({formatInr(t.profit)})
                      </b>
                      <small className="sub-cell">Cost: {formatInr(t.cost)}</small>
                    </td>
                    <td>
                      <span style={{ color: expired ? '#dc2626' : '#334155', fontWeight: expired ? 700 : 500 }}>
                        {q.validUntil}
                      </span>
                      {expired && <small className="sub-cell" style={{ color: '#dc2626' }}>Expired</small>}
                    </td>
                    <td>
                      <span className={`status ${q.status === 'Accepted' ? 'delivered' : q.status === 'Expired' || q.status === 'Rejected' ? 'delayed' : q.status === 'Sent' ? 'in-transit' : 'pending'}`}>
                        {q.status}
                      </span>
                      {q.convertedRef && <small className="sub-cell">→ {q.convertedRef}</small>}
                    </td>
                    <td>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
                        <button type="button" className="btn btn-outline btn-sm" onClick={() => setViewing(q)}><Eye size={13} /> View</button>
                        <button type="button" className="btn btn-outline btn-sm" onClick={() => openEdit(q)}>Edit</button>
                        <button type="button" className="btn btn-outline btn-sm" onClick={() => shareWhatsapp(q)} title="Send via WhatsApp"><Share2 size={13} /></button>
                        <button type="button" className="btn btn-primary btn-sm" onClick={() => convertToBilty(q)}>
                          <ArrowRight size={13} /> To LR
                        </button>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
          {!filtered.length && <div className="empty-state">No quotations found. Click New Quotation to send a professional rate offer.</div>}
        </div>
      </section>

      {/* Create / Edit Modal */}
      {modalOpen && (
        <div className="modal-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) setModalOpen(false) }}>
          <div className="modal modal-wide" style={{ width: 'min(980px, 96vw)' }}>
            <div className="modal-head">
              <div>
                <h2>{editingId ? `Edit Quotation · ${form.quoteNumber}` : 'Create Freight Quotation'}</h2>
                <p>Estimated Cost &amp; Profit Margin are strictly internal — they NEVER print on the customer PDF.</p>
              </div>
              <button type="button" className="icon-btn" onClick={() => setModalOpen(false)}><X /></button>
            </div>
            <form onSubmit={handleSave}>
              <div className="form-grid">
                <label>Quote Number *<input required value={form.quoteNumber} onChange={(e) => setForm({ ...form, quoteNumber: e.target.value })} /></label>
                <label>Status
                  <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as QuoteStatus })}>
                    <option>Draft</option><option>Sent</option><option>Negotiation</option><option>Accepted</option><option>Rejected</option>
                  </select>
                </label>
                <label>Customer / Company *
                  <input required list="qt-cust" value={form.customerName} onChange={(e) => setForm({ ...form, customerName: e.target.value })} />
                  <datalist id="qt-cust">{customers.map((c) => <option key={c.id} value={c['0']} />)}</datalist>
                </label>
                <label>Contact Person<input value={form.contactPerson} placeholder="Logistics Manager" onChange={(e) => setForm({ ...form, contactPerson: e.target.value })} /></label>
                <label>Customer Mobile<input value={form.customerPhone} maxLength={10} onChange={(e) => setForm({ ...form, customerPhone: e.target.value.replace(/\D/g, '') })} /></label>
                <label>Valid Until Date<input type="date" value={form.validUntil} onChange={(e) => setForm({ ...form, validUntil: e.target.value })} /></label>
                <label>GST Mode
                  <select value={form.gstMode} onChange={(e) => setForm({ ...form, gstMode: e.target.value as QuotationRecord['gstMode'] })}>
                    <option>RCM 5%</option>
                    <option>Forward Charge 12%</option>
                    <option>Exempt</option>
                  </select>
                </label>
                <label>Payment Terms
                  <input value={form.paymentTerms} onChange={(e) => setForm({ ...form, paymentTerms: e.target.value })} />
                </label>
                <label>Free Loading/Unloading Hrs<input type="number" value={form.freeHours} onChange={(e) => setForm({ ...form, freeHours: Number(e.target.value || 0) })} /></label>
                <label>Detention / Halting Rate (₹/day)<input type="number" value={form.detentionPerDay} onChange={(e) => setForm({ ...form, detentionPerDay: Number(e.target.value || 0) })} /></label>

                <div className="full">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                    <b style={{ fontSize: 12.5, color: '#334155' }}>Route &amp; Truck Rate Options (Compare Multiple Vehicles)</b>
                    <button type="button" className="btn btn-outline btn-sm" onClick={addLine}><Plus size={13} /> Add Route Option</button>
                  </div>
                  <div className="blt-items-wrap">
                    {form.lines.map((l) => {
                      const profit = l.quotedRate - l.estimatedCost
                      return (
                        <div key={l.id} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1.25fr 0.6fr 0.55fr 0.8fr 0.8fr auto auto', gap: 6, alignItems: 'center', background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 9, padding: 8 }}>
                          <input style={{ minHeight: 34, marginTop: 0 }} placeholder="From" value={l.origin} onChange={(e) => updateLine(l.id, { origin: e.target.value })} />
                          <input style={{ minHeight: 34, marginTop: 0 }} placeholder="To" value={l.destination} onChange={(e) => updateLine(l.id, { destination: e.target.value })} />
                          <input style={{ minHeight: 34, marginTop: 0 }} placeholder="Vehicle type" value={l.vehicleType} onChange={(e) => updateLine(l.id, { vehicleType: e.target.value })} />
                          <input style={{ minHeight: 34, marginTop: 0 }} type="number" placeholder="Tons" value={l.capacityTons || ''} onChange={(e) => updateLine(l.id, { capacityTons: Number(e.target.value || 0) })} />
                          <input style={{ minHeight: 34, marginTop: 0 }} type="number" placeholder="Days" value={l.transitDays || ''} onChange={(e) => updateLine(l.id, { transitDays: Number(e.target.value || 0) })} />
                          <input style={{ minHeight: 34, marginTop: 0 }} type="number" placeholder="Quote ₹" value={l.quotedRate || ''} onChange={(e) => updateLine(l.id, { quotedRate: Number(e.target.value || 0) })} />
                          <input style={{ minHeight: 34, marginTop: 0 }} type="number" placeholder="Est cost ₹" value={l.estimatedCost || ''} onChange={(e) => updateLine(l.id, { estimatedCost: Number(e.target.value || 0) })} />
                          <b style={{ fontSize: 11.5, color: profit >= 0 ? '#059669' : '#dc2626', whiteSpace: 'nowrap' }}>{formatInr(profit)}</b>
                          <button type="button" className="icon-btn" onClick={() => removeLine(l.id)}><Trash2 size={14} /></button>
                        </div>
                      )
                    })}
                  </div>
                </div>

                <div className="full">
                  <b style={{ display: 'block', fontSize: 12.5, color: '#334155', marginBottom: 8 }}>Included in Rate? (Unchecked = Extra / Customer Pays)</b>
                  <div className="blt-toggle-grid" style={{ gridTemplateColumns: 'repeat(4, minmax(0, 1fr))' }}>
                    {INCLUSION_ITEMS.map(([key, label]) => (
                      <label key={key} className="blt-switch">
                        <input
                          type="checkbox"
                          checked={form.inclusions[key]}
                          onChange={() => setForm({ ...form, inclusions: { ...form.inclusions, [key]: !form.inclusions[key] } })}
                        />
                        <span>{label}</span>
                      </label>
                    ))}
                  </div>
                </div>

                <label className="full">Terms &amp; Remarks
                  <textarea rows={2} value={form.remarks} onChange={(e) => setForm({ ...form, remarks: e.target.value })} />
                </label>
              </div>

              <div className="blt-summary-strip">
                <div>
                  <small>Total Quoted Offer</small>
                  <b>{formatInr(formTotals.revenue)}</b>
                </div>
                <div>
                  <small><TrendingUp size={12} style={{ verticalAlign: 'middle' }} /> Internal Profit Margin (Hidden on PDF)</small>
                  <b style={{ color: formTotals.profit >= 0 ? '#059669' : '#dc2626' }}>
                    {formatInr(formTotals.profit)} ({formTotals.margin}%)
                  </b>
                </div>
                <div style={{ display: 'flex', gap: 8 }}>
                  <button type="button" className="btn btn-outline" onClick={() => setModalOpen(false)}>Cancel</button>
                  <button type="submit" className="btn btn-primary"><CheckCircle2 size={15} /> Save Quotation</button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Printable Quotation Letter Modal */}
      {viewing && (
        <div className="modal-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) setViewing(null) }}>
          <div className="modal modal-wide print-modal">
            <div className="modal-head no-print">
              <div>
                <h2>Freight Quotation · {viewing.quoteNumber}</h2>
                <p>Estimated cost &amp; profit margin are automatically hidden on this customer offer.</p>
              </div>
              <button type="button" className="icon-btn" onClick={() => setViewing(null)}><X /></button>
            </div>
            <div className="modal-body-pad">
              <div className="blt-sheet print-sheet" style={{ '--blt-accent': '#0f6b56' } as React.CSSProperties}>
                <div className="blt-jur-bar">
                  <span>{letterhead?.name?.toUpperCase() || 'ONE VISION TRANSPORT'}</span>
                  <span>FREIGHT RATE QUOTATION / COMMERCIAL OFFER</span>
                </div>
                <div className="blt-header">
                  <div>
                    <div className="blt-company-name">{letterhead?.name || 'One Vision Transport'}</div>
                    <div className="blt-address">{letterhead?.address || 'Transport Nagar, Aslali, Ahmedabad'}</div>
                    <div className="blt-contact">GSTIN: {letterhead?.gstin || '24AAACA1234A1Z5'} · Ph: {letterhead?.phone || '9876543210'}</div>
                  </div>
                  <div className="blt-doc-box">
                    <div className="blt-doc-tag">QUOTATION NO.</div>
                    <div className="blt-lr-no">{viewing.quoteNumber}</div>
                    <div className="blt-doc-meta">
                      <div><span>Date:</span> <b>{viewing.quoteDate}</b></div>
                      <div><span>Valid Till:</span> <b>{viewing.validUntil}</b></div>
                      <div><span>Status:</span> <b className="blt-term-pill">{viewing.status}</b></div>
                    </div>
                  </div>
                </div>
                <div style={{ padding: '10px 14px', borderBottom: '1px solid #cbd5e1', background: '#f8fafc' }}>
                  <div className="blt-box-title">TO (CUSTOMER)</div>
                  <b style={{ fontSize: 13 }}>{viewing.customerName}</b>
                  <div style={{ fontSize: 10.5, color: '#475569' }}>
                    {viewing.contactPerson && <>Attn: {viewing.contactPerson} · </>}
                    {viewing.customerPhone && <>Ph: {viewing.customerPhone} · </>}
                    {viewing.customerGstin && <>GSTIN: {viewing.customerGstin}</>}
                  </div>
                </div>
                <table className="blt-table">
                  <thead>
                    <tr>
                      <th>ROUTE (ORIGIN → DESTINATION)</th>
                      <th>VEHICLE TYPE</th>
                      <th>CAPACITY</th>
                      <th>TRANSIT</th>
                      <th style={{ textAlign: 'right' }}>FREIGHT RATE (₹)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {viewing.lines.map((l) => (
                      <tr key={l.id}>
                        <td><b>{l.origin} → {l.destination}</b></td>
                        <td>{l.vehicleType}</td>
                        <td className="num">{l.capacityTons} MT</td>
                        <td className="num">{l.transitDays} day(s)</td>
                        <td className="num"><b>{formatInr(l.quotedRate)}</b></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <div style={{ padding: '10px 14px', borderTop: '1px solid #cbd5e1', borderBottom: '1px solid #cbd5e1' }}>
                  <div className="blt-box-title">INCLUSIONS &amp; EXCLUSIONS</div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8, marginTop: 4 }}>
                    {INCLUSION_ITEMS.map(([key, label]) => (
                      <div key={key} style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 10 }}>
                        {viewing.inclusions[key] ? <CheckSquare size={12} color="#059669" /> : <Square size={12} color="#dc2626" />}
                        <span>{label} ({viewing.inclusions[key] ? 'Incl.' : 'Extra'})</span>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="blt-footer-grid">
                  <div className="blt-terms-text">
                    <b>GST:</b> {viewing.gstMode} · <b>Payment:</b> {viewing.paymentTerms}{'\n'}
                    <b>Halting / Detention:</b> {formatInr(viewing.detentionPerDay)}/day after {viewing.freeHours} free hours.{'\n'}
                    <b>Notes:</b> {viewing.remarks}
                  </div>
                  <div className="blt-sign-col" style={{ gridTemplateColumns: '1fr 1fr' }}>
                    <div><span>Customer Acceptance</span></div>
                    <div><span>For {letterhead?.name || 'One Vision Transport'}</span></div>
                  </div>
                </div>
              </div>
            </div>
            <div className="modal-foot no-print" style={{ flexWrap: 'wrap' }}>
              <button type="button" className="btn btn-outline" onClick={() => setViewing(null)}>Close</button>
              <button type="button" className="btn btn-outline" onClick={() => shareWhatsapp(viewing)}><Share2 size={14} /> WhatsApp Offer</button>
              <button type="button" className="btn btn-outline" onClick={() => window.print()}><Printer size={14} /> Print / PDF</button>
              <button type="button" className="btn btn-outline" onClick={() => { setViewing(null); convertToLoadingSlip(viewing) }}>
                <ArrowRight size={14} /> Convert to Loading Slip
              </button>
              <button type="button" className="btn btn-primary" onClick={() => { setViewing(null); convertToBilty(viewing) }}>
                <FileText size={14} /> Convert to Bilty / LR
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Inline Converted Bilty / LR Viewer (Stays right on Quotations — zero navigation!) */}
      {inlineBilty && (
        <div className="modal-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) setInlineBilty(null) }}>
          <div className="modal modal-wide print-modal" style={{ width: 'min(1040px, 96vw)' }}>
            <div className="modal-head no-print">
              <div>
                <h2>Lorry Receipt / Bilty · {inlineBilty.lrNumber}</h2>
                <p>Shown right inside Quotations — you stay on this page without navigating away.</p>
              </div>
              <button type="button" className="icon-btn" onClick={() => setInlineBilty(null)}><X /></button>
            </div>
            <div className="modal-body-pad">
              <div className="copy-tabs no-print" style={{ marginBottom: 12 }}>
                {(['Consignor', 'Consignee', 'Transporter', 'Driver', 'Office'] as BiltyCopyType[]).map((c) => (
                  <button key={c} type="button" className={inlineCopy === c ? 'active' : ''} onClick={() => setInlineCopy(c)}>
                    {c} Copy
                  </button>
                ))}
              </div>
              <BiltyPaperRenderer
                bilty={inlineBilty}
                template={loadTemplates().find((t) => t.id === inlineBilty.templateId) ?? loadTemplates()[0]}
                letterhead={letterhead}
                copy={inlineCopy}
              />
            </div>
            <div className="modal-foot no-print">
              <button type="button" className="btn btn-outline" onClick={() => setInlineBilty(null)}>Back to Quotations</button>
              <button type="button" className="btn btn-primary" onClick={() => window.print()}><Printer size={15} /> Print / Save PDF</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
