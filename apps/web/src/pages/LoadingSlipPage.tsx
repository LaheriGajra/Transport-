import { useEffect, useMemo, useState } from 'react'
import {
  ArrowRight,
  CheckSquare,
  Clock,
  Eye,
  FileText,
  Plus,
  Printer,
  Scale,
  Search,
  Share2,
  ShieldCheck,
  Square,
  Truck,
  X
} from 'lucide-react'
import { createBilty, fetchLetterhead, fetchModule } from '../api'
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

type LoadingStatus = 'Waiting at Gate' | 'Loading' | 'Loaded' | 'LR Created'

type InspectionFlags = {
  bodyDry: boolean
  tarpaulinOk: boolean
  floorClean: boolean
  lockSealOk: boolean
  docsValid: boolean
  reeferPreCooled: boolean
}

export type LoadingSlipRecord = {
  id: string
  slipNumber: string
  slipDate: string
  status: LoadingStatus
  party: string
  loadingPoint: string
  origin: string
  destination: string
  tripRef: string
  vehicleNumber: string
  vehicleType: string
  driverName: string
  driverPhone: string
  licenseNo: string
  transporter: string
  material: string
  packing: string
  packages: number
  tareWeightKg: number
  grossWeightKg: number
  gateInTime: string
  loadingStartTime: string
  gateOutTime: string
  freeHours: number
  detentionRatePerHr: number
  hamaliAmount: number
  driverAdvance: number
  sealNumber: string
  inspection: InspectionFlags
  remarks: string
  linkedLrNumber: string | null
}

const SLIPS_KEY = 'transportos-demo:loading-slips-v2'

function todayIso() {
  return new Date().toISOString().slice(0, 10)
}

function nowTime() {
  const d = new Date()
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
}

function hoursBetween(start: string, end: string): number {
  if (!start || !end) return 0
  const [sh, sm] = start.split(':').map(Number)
  const [eh, em] = end.split(':').map(Number)
  if (Number.isNaN(sh) || Number.isNaN(eh)) return 0
  let diff = (eh * 60 + em) - (sh * 60 + sm)
  if (diff < 0) diff += 24 * 60 // crossed midnight
  return Number((diff / 60).toFixed(1))
}

const SEEDED_SLIPS: LoadingSlipRecord[] = [
  {
    id: 'LS-301',
    slipNumber: 'LS-301',
    slipDate: todayIso(),
    status: 'Loaded',
    party: 'Arctic Foods Pvt Ltd',
    loadingPoint: 'Sanand GIDC Gate 3 · Cold Dock B',
    origin: 'Ahmedabad',
    destination: 'Mumbai',
    tripRef: 'TRP-1048',
    vehicleNumber: 'GJ-01-AQ-4821',
    vehicleType: '20 ft Cold-Chain Reefer',
    driverName: 'Ramesh Patel',
    driverPhone: '9876543210',
    licenseNo: 'GJ01-2016-0048219',
    transporter: 'One Vision Transport',
    material: 'Frozen Dairy & Ice Cream Tubs',
    packing: 'Insulated Boxes',
    packages: 140,
    tareWeightKg: 8200,
    grossWeightKg: 24400,
    gateInTime: '06:30',
    loadingStartTime: '08:00',
    gateOutTime: '11:45',
    freeHours: 4,
    detentionRatePerHr: 350,
    hamaliAmount: 1200,
    driverAdvance: 5000,
    sealNumber: 'SL-RF-99210',
    inspection: { bodyDry: true, tarpaulinOk: true, floorClean: true, lockSealOk: true, docsValid: true, reeferPreCooled: true },
    remarks: 'Pre-cool verified at -18.4°C before loading started.',
    linkedLrNumber: null
  },
  {
    id: 'LS-302',
    slipNumber: 'LS-302',
    slipDate: todayIso(),
    status: 'Loading',
    party: 'Nexus Industries',
    loadingPoint: 'Pandesara Textile Depot · Bay 2',
    origin: 'Surat',
    destination: 'Pune',
    tripRef: 'TRP-1047',
    vehicleNumber: 'GJ-05-BX-1189',
    vehicleType: '32 ft Multi-Axle Container',
    driverName: 'Mahesh Yadav',
    driverPhone: '9898112233',
    licenseNo: 'GJ05-2019-1122334',
    transporter: 'Swift Roadlines',
    material: 'Dyed Cotton Fabric Rolls',
    packing: 'Rolls',
    packages: 86,
    tareWeightKg: 9100,
    grossWeightKg: 0,
    gateInTime: '07:15',
    loadingStartTime: '11:00',
    gateOutTime: '',
    freeHours: 4,
    detentionRatePerHr: 300,
    hamaliAmount: 950,
    driverAdvance: 3000,
    sealNumber: '',
    inspection: { bodyDry: true, tarpaulinOk: true, floorClean: true, lockSealOk: false, docsValid: true, reeferPreCooled: false },
    remarks: 'Gross weighbridge slip pending after final roll loading.',
    linkedLrNumber: null
  },
  {
    id: 'LS-303',
    slipNumber: 'LS-303',
    slipDate: todayIso(),
    status: 'Waiting at Gate',
    party: 'Kaveri Auto Components',
    loadingPoint: 'Sriperumbudur Yard · Gate 1',
    origin: 'Chennai',
    destination: 'Bengaluru',
    tripRef: 'TRP-1043',
    vehicleNumber: 'TN-09-TR-6615',
    vehicleType: 'Heavy Steel Flatbed',
    driverName: 'Karthik Rajan',
    driverPhone: '9840778899',
    licenseNo: 'TN09-2014-3322110',
    transporter: 'One Vision Transport',
    material: 'Stamped Steel Chassis Frames',
    packing: 'Steel Skids',
    packages: 24,
    tareWeightKg: 10500,
    grossWeightKg: 0,
    gateInTime: '05:00',
    loadingStartTime: '',
    gateOutTime: '',
    freeHours: 4,
    detentionRatePerHr: 400,
    hamaliAmount: 0,
    driverAdvance: 4000,
    sealNumber: '',
    inspection: { bodyDry: true, tarpaulinOk: true, floorClean: true, lockSealOk: true, docsValid: true, reeferPreCooled: false },
    remarks: 'Waiting for overhead crane bay clearance (detention watch).',
    linkedLrNumber: null
  }
]

function loadSlips(): LoadingSlipRecord[] {
  try {
    const raw = localStorage.getItem(SLIPS_KEY)
    if (!raw) return SEEDED_SLIPS
    const parsed = JSON.parse(raw) as LoadingSlipRecord[]
    return Array.isArray(parsed) && parsed.length ? parsed : SEEDED_SLIPS
  } catch {
    return SEEDED_SLIPS
  }
}

function saveSlips(slips: LoadingSlipRecord[]) {
  localStorage.setItem(SLIPS_KEY, JSON.stringify(slips))
}

function makeEmptySlip(nextNum: number): LoadingSlipRecord {
  return {
    id: `LS-${nextNum}`,
    slipNumber: `LS-${nextNum}`,
    slipDate: todayIso(),
    status: 'Waiting at Gate',
    party: '',
    loadingPoint: '',
    origin: '',
    destination: '',
    tripRef: '',
    vehicleNumber: '',
    vehicleType: '32 ft Multi-Axle Container',
    driverName: '',
    driverPhone: '',
    licenseNo: '',
    transporter: 'One Vision Transport',
    material: '',
    packing: 'Cartons',
    packages: 0,
    tareWeightKg: 0,
    grossWeightKg: 0,
    gateInTime: nowTime(),
    loadingStartTime: '',
    gateOutTime: '',
    freeHours: 4,
    detentionRatePerHr: 300,
    hamaliAmount: 0,
    driverAdvance: 0,
    sealNumber: '',
    inspection: { bodyDry: true, tarpaulinOk: true, floorClean: true, lockSealOk: true, docsValid: true, reeferPreCooled: false },
    remarks: '',
    linkedLrNumber: null
  }
}

const INSPECTION_LABELS: Array<[keyof InspectionFlags, string]> = [
  ['bodyDry', 'Body Dry & Leak-Free'],
  ['tarpaulinOk', 'Tarpaulin & Ropes Ready'],
  ['floorClean', 'Floor Clean & Odor-Free'],
  ['lockSealOk', 'Door Lock / Seal Intact'],
  ['docsValid', 'RC / Insurance / PUC Valid'],
  ['reeferPreCooled', 'Reefer Pre-Cooled (if Cold)']
]

export default function LoadingSlipPage() {
  const [slips, setSlips] = useState<LoadingSlipRecord[]>(() => loadSlips())
  const [customers, setCustomers] = useState<RecordItem[]>([])
  const [fleet, setFleet] = useState<RecordItem[]>([])
  const [letterhead, setLetterhead] = useState<Letterhead | null>(null)
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [modalOpen, setModalOpen] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [form, setForm] = useState<LoadingSlipRecord>(() => makeEmptySlip(304))
  const [viewing, setViewing] = useState<LoadingSlipRecord | null>(null)
  const [inlineBilty, setInlineBilty] = useState<FullBilty | null>(null)
  const [inlineCopy, setInlineCopy] = useState<BiltyCopyType>('Consignor')
  const [notice, setNotice] = useState('')

  useEffect(() => {
    void (async () => {
      try {
        const [lh, cust, flt] = await Promise.all([
          fetchLetterhead(),
          fetchModule('customers'),
          fetchModule('fleet')
        ])
        setLetterhead(lh)
        setCustomers(cust)
        setFleet(flt)
      } catch {
        /* ok */
      }
    })()
  }, [])

  const updateSlips = (next: LoadingSlipRecord[]) => {
    setSlips(next)
    saveSlips(next)
  }

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return slips.filter((s) => {
      if (statusFilter !== 'all' && s.status !== statusFilter) return false
      if (!q) return true
      return `${s.slipNumber} ${s.party} ${s.vehicleNumber} ${s.driverName} ${s.loadingPoint} ${s.material} ${s.linkedLrNumber ?? ''}`
        .toLowerCase()
        .includes(q)
    })
  }, [slips, query, statusFilter])

  const openCreate = () => {
    setEditingId(null)
    setForm(makeEmptySlip(301 + slips.length + Math.floor(Math.random() * 5)))
    setModalOpen(true)
  }

  const openEdit = (s: LoadingSlipRecord) => {
    setEditingId(s.id)
    setForm(s)
    setModalOpen(true)
  }

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.party.trim() || !form.vehicleNumber.trim()) return
    if (editingId) {
      updateSlips(slips.map((s) => (s.id === editingId ? form : s)))
      setNotice(`Updated Loading Slip ${form.slipNumber}.`)
    } else {
      updateSlips([form, ...slips])
      setNotice(`Created Gate Entry Loading Slip ${form.slipNumber}.`)
    }
    setModalOpen(false)
    setViewing(form)
  }

  /** 1-Click Convert Loading Slip → Real Linked Bilty / LR */
  const convertToBilty = async (slip: LoadingSlipRecord) => {
    const templates = loadTemplates()
    const isReefer = slip.vehicleType.toLowerCase().includes('reefer')
    const tpl =
      (isReefer ? templates.find((t) => t.formatType === 'reefer') : templates.find((t) => t.isDefault)) ??
      templates[0]

    const netWt = Math.max(0, Number(slip.grossWeightKg || 0) - Number(slip.tareWeightKg || 0))
    const waitHrs = hoursBetween(slip.gateInTime, slip.gateOutTime || nowTime())
    const extraHrs = Math.max(0, waitHrs - Number(slip.freeHours || 4))
    const detentionFee = Math.round(extraHrs * Number(slip.detentionRatePerHr || 0))

    const bilty = createEmptyBilty(tpl)
    bilty.tripRef = slip.tripRef
    bilty.consignorName = slip.party
    bilty.origin = slip.origin
    bilty.destination = slip.destination
    bilty.vehicleNumber = slip.vehicleNumber
    bilty.vehicleType = slip.vehicleType
    bilty.transporterName = slip.transporter
    bilty.driverName = slip.driverName
    bilty.driverPhone = slip.driverPhone
    bilty.licenseNo = slip.licenseNo
    bilty.sealNumber = slip.sealNumber
    bilty.items = [
      {
        id: `it-${Date.now()}`,
        description: slip.material || 'Commercial Goods',
        hsnCode: '',
        packing: slip.packing || 'Cartons',
        packages: slip.packages,
        actualWeightKg: netWt,
        chargedWeightKg: netWt,
        rate: 0,
        rateUnit: 'Fixed',
        amount: 0
      }
    ]
    bilty.charges.hamali = slip.hamaliAmount
    bilty.charges.detention = detentionFee
    bilty.charges.advance = slip.driverAdvance
    bilty.remarks = `Converted from Loading Slip ${slip.slipNumber}. ${slip.remarks}`.trim()

    // Save into multi-format Bilty store & bump LR series number
    const existing = loadFullBilties()
    saveFullBilties([bilty, ...existing])
    saveTemplates(templates.map((t) => (t.id === tpl.id ? { ...t, nextNumber: t.nextNumber + 1 } : t)))

    try {
      await createBilty({
        lrNumber: bilty.lrNumber,
        tripRef: bilty.tripRef || null,
        issueDate: bilty.issueDate,
        consignor: bilty.consignorName,
        consignee: bilty.consigneeName || 'To be updated',
        origin: bilty.origin,
        destination: bilty.destination,
        truck: bilty.vehicleNumber,
        transporter: bilty.transporterName,
        goodsDesc: slip.material,
        packages: String(slip.packages),
        weight: netWt ? `${netWt} kg` : '',
        freight: detentionFee + slip.hamaliAmount,
        advance: slip.driverAdvance,
        paidBy: bilty.paymentTerms,
        driver: slip.driverName,
        driverPhone: slip.driverPhone,
        remarks: bilty.remarks,
        status: 'Loaded'
      })
    } catch {
      /* ignore */
    }

    updateSlips(
      slips.map((s) =>
        s.id === slip.id ? { ...s, status: 'LR Created', linkedLrNumber: bilty.lrNumber } : s
      )
    )
    setNotice(`Converted ${slip.slipNumber} → Bilty ${bilty.lrNumber}! Showing Bilty right here.`)
    setInlineCopy('Consignor')
    setInlineBilty(bilty)
  }

  const openLinkedBilty = (lrNumber: string) => {
    const found = loadFullBilties().find((b) => b.lrNumber === lrNumber)
    if (found) {
      setInlineCopy('Consignor')
      setInlineBilty(found)
    } else {
      setNotice(`LR ${lrNumber} not found in local store.`)
    }
  }

  const shareWhatsapp = (s: LoadingSlipRecord) => {
    const netWt = Math.max(0, s.grossWeightKg - s.tareWeightKg)
    const msg =
      `*LOADING SLIP / GATE PASS: ${s.slipNumber}*\n` +
      `Party: ${s.party}\nGate: ${s.loadingPoint}\n` +
      `Truck: *${s.vehicleNumber}* (${s.vehicleType})\n` +
      `Driver: ${s.driverName} (${s.driverPhone})\n` +
      `Goods: ${s.material} · ${s.packages} ${s.packing}\n` +
      `Net Weight: ${netWt ? `${netWt.toLocaleString('en-IN')} kg` : 'Pending'}\n` +
      `Gate-In: ${s.gateInTime || '—'} · Status: ${s.status}`
    window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, '_blank', 'noopener,noreferrer')
  }

  const netWeightForm = Math.max(0, Number(form.grossWeightKg || 0) - Number(form.tareWeightKg || 0))
  const waitHoursForm = hoursBetween(form.gateInTime, form.gateOutTime || nowTime())
  const detentionForm = Math.round(Math.max(0, waitHoursForm - Number(form.freeHours || 4)) * Number(form.detentionRatePerHr || 0))

  const waitingCount = slips.filter((s) => s.status === 'Waiting at Gate').length
  const loadingCount = slips.filter((s) => s.status === 'Loading').length
  const readyCount = slips.filter((s) => s.status === 'Loaded').length

  return (
    <div className="page-stack">
      <div className="page-heading">
        <div>
          <div className="eyebrow">PRE-BILTY GATE ENTRY &amp; DETENTION PROOF</div>
          <h1>Loading Slips (Gate Entry)</h1>
          <p>Authorize truck entry, inspect vehicle condition, log weighbridge weight, track waiting/detention hours &amp; convert to Bilty in 1 click.</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={openCreate}>
          <Plus size={16} /> New Loading Slip
        </button>
      </div>

      {/* Why Loading Slip Matters — crystal-clear plain-English strip */}
      <div className="demo-note" style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <ShieldCheck size={18} />
          <span>
            <b>Why transporters need this before Bilty:</b> Proves exact truck arrival time (to claim <b>detention/halting charges</b>), records <b>truck inspection &amp; seal</b> (blocks wet/damage claims), captures <b>weighbridge net weight</b>, and converts to <b>LR / Bilty in 1 click</b> without re-typing.
          </span>
        </div>
      </div>

      {notice && <div className="demo-note" style={{ background: '#ecfdf5', borderColor: '#a7f3d0', color: '#065f46' }}><b>✓ {notice}</b></div>}

      {/* KPI Strip */}
      <div className="stats-grid">
        <div className="stat-card"><span>Total Gate Slips</span><strong>{slips.length}</strong><small className="muted">Active &amp; completed</small></div>
        <div className="stat-card"><span>Waiting at Gate</span><strong style={{ color: '#d97706' }}>{waitingCount}</strong><small className="muted">Monitor detention hours</small></div>
        <div className="stat-card"><span>Currently Loading</span><strong style={{ color: '#0284c7' }}>{loadingCount}</strong><small className="muted">Inside factory bay</small></div>
        <div className="stat-card"><span>Ready for Bilty</span><strong style={{ color: '#059669' }}>{readyCount}</strong><small className="positive">Click Convert → LR</small></div>
      </div>

      {/* Toolbar */}
      <div className="toolbar">
        <div className="search-box">
          <Search size={16} />
          <input placeholder="Search slip no., truck, party, gate, material…" value={query} onChange={(e) => setQuery(e.target.value)} />
        </div>
        <div className="copy-tabs" style={{ margin: 0 }}>
          {(['all', 'Waiting at Gate', 'Loading', 'Loaded', 'LR Created'] as const).map((st) => (
            <button key={st} type="button" className={statusFilter === st ? 'active' : ''} onClick={() => setStatusFilter(st)}>
              {st === 'all' ? 'All' : st}
            </button>
          ))}
        </div>
        <span className="record-count">{filtered.length} slips</span>
      </div>

      {/* Loading Slip Register Table */}
      <section className="panel data-panel">
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>SLIP NO.</th>
                <th>PARTY &amp; GATE</th>
                <th>TRUCK &amp; DRIVER</th>
                <th>WEIGHT / GOODS</th>
                <th>GATE TIME &amp; DETENTION</th>
                <th>STATUS</th>
                <th>ACTIONS</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((s) => {
                const netWt = Math.max(0, Number(s.grossWeightKg || 0) - Number(s.tareWeightKg || 0))
                const hrs = hoursBetween(s.gateInTime, s.gateOutTime || nowTime())
                const detAmt = Math.round(Math.max(0, hrs - s.freeHours) * s.detentionRatePerHr)
                const checksPassed = Object.values(s.inspection).filter(Boolean).length
                return (
                  <tr key={s.id}>
                    <td>
                      <button
                        type="button"
                        onClick={() => setViewing(s)}
                        style={{ border: 0, background: 'transparent', padding: 0, cursor: 'pointer', textAlign: 'left' }}
                      >
                        <span className="id-cell" style={{ textDecoration: 'underline' }}>{s.slipNumber}</span>
                        <small className="sub-cell">{s.slipDate}</small>
                      </button>
                    </td>
                    <td>
                      <b>{s.party}</b>
                      <small className="sub-cell">{s.loadingPoint || '—'} · {s.origin} → {s.destination}</small>
                    </td>
                    <td>
                      <b>{s.vehicleNumber}</b>
                      <small className="sub-cell">{s.driverName} · {s.driverPhone}</small>
                    </td>
                    <td>
                      <b>{s.packages} {s.packing}</b>
                      <small className="sub-cell">{netWt ? `${netWt.toLocaleString('en-IN')} kg net` : 'Weight pending'} · {checksPassed}/6 checks</small>
                    </td>
                    <td>
                      <b style={{ fontSize: 12 }}>{s.gateInTime || '—'} → {s.gateOutTime || 'In Yard'} ({hrs}h)</b>
                      <small className="sub-cell" style={{ color: detAmt > 0 ? '#dc2626' : '#059669' }}>
                        {detAmt > 0 ? `Detention: ${formatInr(detAmt)}` : 'Within free time'}
                      </small>
                    </td>
                    <td>
                      <span className={`status ${s.status === 'Loaded' || s.status === 'LR Created' ? 'delivered' : s.status === 'Loading' ? 'in-transit' : 'pending'}`}>
                        {s.status}
                      </span>
                      {s.linkedLrNumber && <small className="sub-cell">LR: <b>{s.linkedLrNumber}</b></small>}
                    </td>
                    <td>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
                        <button type="button" className="btn btn-outline btn-sm" onClick={() => setViewing(s)}>
                          <Eye size={13} /> View
                        </button>
                        <button type="button" className="btn btn-outline btn-sm" onClick={() => openEdit(s)}>
                          Edit
                        </button>
                        {!s.linkedLrNumber ? (
                          <button type="button" className="btn btn-primary btn-sm" onClick={() => void convertToBilty(s)}>
                            <ArrowRight size={13} /> Convert to LR
                          </button>
                        ) : (
                          <button type="button" className="btn btn-outline btn-sm" onClick={() => openLinkedBilty(s.linkedLrNumber!)}>
                            <FileText size={13} /> View LR
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
          {!filtered.length && <div className="empty-state">No loading slips found. Click New Loading Slip to authorize a truck gate entry.</div>}
        </div>
      </section>

      {/* Create / Edit Modal */}
      {modalOpen && (
        <div className="modal-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) setModalOpen(false) }}>
          <div className="modal modal-wide" style={{ width: 'min(920px, 96vw)' }}>
            <div className="modal-head">
              <div>
                <h2>{editingId ? `Edit Loading Slip · ${form.slipNumber}` : 'New Loading Slip / Gate Entry'}</h2>
                <p>Complete gate arrival, inspection checklist, weighbridge weight &amp; loading advance.</p>
              </div>
              <button type="button" className="icon-btn" onClick={() => setModalOpen(false)}><X /></button>
            </div>
            <form onSubmit={handleSave}>
              <div className="form-grid">
                <label>Slip Number *<input required value={form.slipNumber} onChange={(e) => setForm({ ...form, slipNumber: e.target.value })} /></label>
                <label>Status
                  <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as LoadingStatus })}>
                    <option>Waiting at Gate</option>
                    <option>Loading</option>
                    <option>Loaded</option>
                  </select>
                </label>
                <label>Party / Consignor *
                  <input required list="ls-cust" value={form.party} onChange={(e) => setForm({ ...form, party: e.target.value })} />
                  <datalist id="ls-cust">{customers.map((c) => <option key={c.id} value={c['0']} />)}</datalist>
                </label>
                <label>Loading Point / Factory Gate
                  <input value={form.loadingPoint} placeholder="Sanand GIDC Gate 3" onChange={(e) => setForm({ ...form, loadingPoint: e.target.value })} />
                </label>
                <label>Origin City<input value={form.origin} onChange={(e) => setForm({ ...form, origin: e.target.value })} /></label>
                <label>Destination City<input value={form.destination} onChange={(e) => setForm({ ...form, destination: e.target.value })} /></label>
                <label>Vehicle Number *
                  <input required list="ls-flt" value={form.vehicleNumber} onChange={(e) => setForm({ ...form, vehicleNumber: e.target.value.toUpperCase() })} />
                  <datalist id="ls-flt">{fleet.map((f) => <option key={f.id} value={f['0']} />)}</datalist>
                </label>
                <label>Vehicle Type<input value={form.vehicleType} onChange={(e) => setForm({ ...form, vehicleType: e.target.value })} /></label>
                <label>Driver Name<input value={form.driverName} onChange={(e) => setForm({ ...form, driverName: e.target.value })} /></label>
                <label>Driver Mobile<input value={form.driverPhone} maxLength={10} onChange={(e) => setForm({ ...form, driverPhone: e.target.value.replace(/\D/g, '') })} /></label>

                <label>Goods / Material Description<input value={form.material} onChange={(e) => setForm({ ...form, material: e.target.value })} /></label>
                <label>Packages Count &amp; Packing
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6, marginTop: 6 }}>
                    <input style={{ marginTop: 0 }} type="number" placeholder="Qty" value={form.packages || ''} onChange={(e) => setForm({ ...form, packages: Number(e.target.value || 0) })} />
                    <input style={{ marginTop: 0 }} placeholder="Boxes/Rolls" value={form.packing} onChange={(e) => setForm({ ...form, packing: e.target.value })} />
                  </div>
                </label>

                <label><Scale size={12} style={{ verticalAlign: 'middle' }} /> Tare Weight (Empty Truck kg)
                  <input type="number" value={form.tareWeightKg || ''} onChange={(e) => setForm({ ...form, tareWeightKg: Number(e.target.value || 0) })} />
                </label>
                <label><Scale size={12} style={{ verticalAlign: 'middle' }} /> Gross Weight (Loaded kg) — Net: <b>{netWeightForm.toLocaleString('en-IN')} kg</b>
                  <input type="number" value={form.grossWeightKg || ''} onChange={(e) => setForm({ ...form, grossWeightKg: Number(e.target.value || 0) })} />
                </label>

                <label><Clock size={12} style={{ verticalAlign: 'middle' }} /> Gate-In Time
                  <input type="time" value={form.gateInTime} onChange={(e) => setForm({ ...form, gateInTime: e.target.value })} />
                </label>
                <label>Loading Start Time
                  <input type="time" value={form.loadingStartTime} onChange={(e) => setForm({ ...form, loadingStartTime: e.target.value })} />
                </label>
                <label>Gate-Out Time (Wait: <b>{waitHoursForm}h</b>)
                  <input type="time" value={form.gateOutTime} onChange={(e) => setForm({ ...form, gateOutTime: e.target.value })} />
                </label>
                <label>Free Hrs / Detention Rate (₹/hr) — Est: <b style={{ color: detentionForm > 0 ? '#dc2626' : '#059669' }}>{formatInr(detentionForm)}</b>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6, marginTop: 6 }}>
                    <input style={{ marginTop: 0 }} type="number" placeholder="Free hrs" value={form.freeHours} onChange={(e) => setForm({ ...form, freeHours: Number(e.target.value || 0) })} />
                    <input style={{ marginTop: 0 }} type="number" placeholder="₹/hr" value={form.detentionRatePerHr} onChange={(e) => setForm({ ...form, detentionRatePerHr: Number(e.target.value || 0) })} />
                  </div>
                </label>

                <label>Hamali / Loading Labor (₹)<input type="number" value={form.hamaliAmount || ''} onChange={(e) => setForm({ ...form, hamaliAmount: Number(e.target.value || 0) })} /></label>
                <label>Gate Advance to Driver (₹)<input type="number" value={form.driverAdvance || ''} onChange={(e) => setForm({ ...form, driverAdvance: Number(e.target.value || 0) })} /></label>
                <label>Container / Door Seal No.<input value={form.sealNumber} onChange={(e) => setForm({ ...form, sealNumber: e.target.value })} /></label>
                <label>Trip Reference<input value={form.tripRef} onChange={(e) => setForm({ ...form, tripRef: e.target.value })} /></label>

                <div className="full">
                  <b style={{ display: 'block', fontSize: 12.5, color: '#334155', marginBottom: 8 }}>Pre-Loading Vehicle Inspection Checklist</b>
                  <div className="blt-toggle-grid" style={{ gridTemplateColumns: 'repeat(3, minmax(0, 1fr))' }}>
                    {INSPECTION_LABELS.map(([key, label]) => (
                      <label key={key} className="blt-switch">
                        <input
                          type="checkbox"
                          checked={form.inspection[key]}
                          onChange={() => setForm({ ...form, inspection: { ...form.inspection, [key]: !form.inspection[key] } })}
                        />
                        <span>{label}</span>
                      </label>
                    ))}
                  </div>
                </div>

                <label className="full">Remarks / Security Notes
                  <input value={form.remarks} onChange={(e) => setForm({ ...form, remarks: e.target.value })} />
                </label>
              </div>
              <div className="modal-foot">
                <button type="button" className="btn btn-outline" onClick={() => setModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary"><Truck size={15} /> Save Loading Slip</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Printable Gate Pass / Loading Slip Modal */}
      {viewing && (
        <div className="modal-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) setViewing(null) }}>
          <div className="modal modal-wide print-modal">
            <div className="modal-head no-print">
              <div>
                <h2>Loading Slip / Gate Pass · {viewing.slipNumber}</h2>
                <p>Share with security gate &amp; driver, or convert directly into a Bilty / LR.</p>
              </div>
              <button type="button" className="icon-btn" onClick={() => setViewing(null)}><X /></button>
            </div>
            <div className="modal-body-pad">
              <div className="blt-sheet print-sheet" style={{ '--blt-accent': '#0f6b56' } as React.CSSProperties}>
                <div className="blt-jur-bar">
                  <span>{letterhead?.name?.toUpperCase() || 'ONE VISION TRANSPORT'}</span>
                  <span>LOADING SLIP / VEHICLE PLACEMENT GATE PASS</span>
                </div>
                <div className="blt-header">
                  <div>
                    <div className="blt-company-name">{letterhead?.name || 'One Vision Transport'}</div>
                    <div className="blt-address">{letterhead?.address || 'Transport Nagar, Aslali, Ahmedabad'}</div>
                    <div className="blt-contact">Ph: {letterhead?.phone || '9876543210'} · GSTIN: {letterhead?.gstin || '24AAACA1234A1Z5'}</div>
                  </div>
                  <div className="blt-doc-box">
                    <div className="blt-doc-tag">GATE ENTRY SLIP</div>
                    <div className="blt-lr-no">{viewing.slipNumber}</div>
                    <div className="blt-doc-meta">
                      <div><span>Date:</span> <b>{viewing.slipDate}</b></div>
                      <div><span>Status:</span> <b className="blt-term-pill">{viewing.status}</b></div>
                      {viewing.linkedLrNumber && <div><span>LR No.:</span> <b>{viewing.linkedLrNumber}</b></div>}
                    </div>
                  </div>
                </div>
                <div className="blt-party-grid">
                  <div className="blt-box">
                    <div className="blt-box-title">PARTY &amp; LOADING GATE</div>
                    <b className="blt-party-name">{viewing.party}</b>
                    <div className="blt-party-meta">{viewing.loadingPoint || '—'}</div>
                    <div className="blt-party-meta">{viewing.origin} → {viewing.destination}</div>
                  </div>
                  <div className="blt-box">
                    <div className="blt-box-title">TRUCK &amp; DRIVER</div>
                    <b className="blt-party-name">{viewing.vehicleNumber}</b>
                    <div className="blt-party-meta">{viewing.vehicleType}</div>
                    <div className="blt-party-meta">{viewing.driverName} · {viewing.driverPhone}</div>
                  </div>
                  <div className="blt-box blt-route-meta">
                    <div className="blt-box-title">TIMING &amp; WEIGHBRIDGE</div>
                    <div><span>Gate-In:</span> <b>{viewing.gateInTime || '—'}</b></div>
                    <div><span>Load Start:</span> <b>{viewing.loadingStartTime || '—'}</b></div>
                    <div><span>Gate-Out:</span> <b>{viewing.gateOutTime || 'Pending'}</b></div>
                    <div><span>Tare / Gross:</span> <b>{viewing.tareWeightKg} / {viewing.grossWeightKg} kg</b></div>
                    <div><span>Net Cargo:</span> <b>{Math.max(0, viewing.grossWeightKg - viewing.tareWeightKg)} kg</b></div>
                  </div>
                </div>
                <div style={{ padding: '10px 12px', borderBottom: '1px solid #cbd5e1', display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: 10 }}>
                  <div><b>Material:</b> {viewing.material || '—'} ({viewing.packages} {viewing.packing})</div>
                  <div><b>Seal:</b> {viewing.sealNumber || '—'} · <b>Hamali:</b> {formatInr(viewing.hamaliAmount)} · <b>Advance:</b> {formatInr(viewing.driverAdvance)}</div>
                </div>
                <div style={{ padding: '8px 12px', borderBottom: '1px solid #cbd5e1' }}>
                  <div className="blt-box-title">VEHICLE INSPECTION CHECKLIST</div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 6, marginTop: 4 }}>
                    {INSPECTION_LABELS.map(([key, label]) => (
                      <div key={key} style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 10 }}>
                        {viewing.inspection[key] ? <CheckSquare size={12} color="#059669" /> : <Square size={12} color="#94a3b8" />}
                        <span>{label}</span>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="blt-footer-grid">
                  <div className="blt-terms-text">
                    <b>Remarks:</b> {viewing.remarks || '—'}{'\n'}
                    Detention / halting applies after {viewing.freeHours} free hours at {formatInr(viewing.detentionRatePerHr)}/hr.
                  </div>
                  <div className="blt-sign-col">
                    <div><span>Security Gate</span></div>
                    <div><span>Loading Supervisor</span></div>
                    <div><span>Driver Signature</span></div>
                  </div>
                </div>
              </div>
            </div>
            <div className="modal-foot no-print" style={{ flexWrap: 'wrap' }}>
              <button type="button" className="btn btn-outline" onClick={() => setViewing(null)}>Close</button>
              <button type="button" className="btn btn-outline" onClick={() => shareWhatsapp(viewing)}><Share2 size={14} /> WhatsApp</button>
              <button type="button" className="btn btn-outline" onClick={() => window.print()}><Printer size={14} /> Print / PDF</button>
              {!viewing.linkedLrNumber && (
                <button type="button" className="btn btn-primary" onClick={() => { setViewing(null); void convertToBilty(viewing) }}>
                  <ArrowRight size={14} /> Convert to Bilty / LR
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Inline Converted Bilty / LR Viewer (Stays right on Loading Slips — zero navigation!) */}
      {inlineBilty && (
        <div className="modal-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) setInlineBilty(null) }}>
          <div className="modal modal-wide print-modal" style={{ width: 'min(1040px, 96vw)' }}>
            <div className="modal-head no-print">
              <div>
                <h2>Lorry Receipt / Bilty · {inlineBilty.lrNumber}</h2>
                <p>Shown right inside Loading Slips — you stay on this page without navigating away.</p>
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
              <button type="button" className="btn btn-outline" onClick={() => setInlineBilty(null)}>Back to Loading Slips</button>
              <button type="button" className="btn btn-primary" onClick={() => window.print()}><Printer size={15} /> Print / Save PDF</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
