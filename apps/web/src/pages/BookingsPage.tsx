import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowRight, Calendar, Plus, Search, Share2, ShieldCheck, Truck, X } from 'lucide-react'
import { fetchModule } from '../api'
import { formatInr } from '../lib/format'
import type { TruckBodyType } from '../lib/liveFleet'
import type { RecordItem } from '../types'

type BookingStatus = 'Pending' | 'Truck Assigned' | 'Dispatched' | 'Cancelled'

export type BookingRecord = {
  id: string
  bookingNumber: string
  bookingDate: string
  pickupDate: string
  priority: 'Normal' | 'Urgent' | 'Express'
  status: BookingStatus
  customer: string
  contactPhone: string
  origin: string
  destination: string
  material: string
  weightTons: number
  vehicleType: string
  targetFreight: number
  assignedTruck: string
  driverName: string
  remarks: string
}

const KEY = 'transportos-demo:bookings-v2'
const dPlus = (n: number) => { const d = new Date(); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10) }

const SEEDED: BookingRecord[] = [
  {
    id: 'BK-204', bookingNumber: 'BK-204', bookingDate: dPlus(-1), pickupDate: dPlus(0),
    priority: 'Urgent', status: 'Pending', customer: 'Arctic Foods Pvt Ltd', contactPhone: '9876543210',
    origin: 'Ahmedabad', destination: 'Delhi NCR', material: 'Frozen Dairy Cartons', weightTons: 12,
    vehicleType: '20 ft Cold-Chain Reefer', targetFreight: 64000, assignedTruck: '', driverName: '',
    remarks: 'Pre-cooled truck required at Sanand gate by 10 AM.'
  },
  {
    id: 'BK-205', bookingNumber: 'BK-205', bookingDate: dPlus(-2), pickupDate: dPlus(0),
    priority: 'Normal', status: 'Truck Assigned', customer: 'Nexus Industries', contactPhone: '9898112233',
    origin: 'Surat', destination: 'Pune', material: 'Textile & Yarn Rolls', weightTons: 19,
    vehicleType: '32 ft Multi-Axle Container', targetFreight: 36200, assignedTruck: 'GJ-05-BX-1189', driverName: 'Mahesh Yadav',
    remarks: 'Tarpaulin check required before dispatch.'
  },
  {
    id: 'BK-206', bookingNumber: 'BK-206', bookingDate: dPlus(-3), pickupDate: dPlus(-1),
    priority: 'Express', status: 'Dispatched', customer: 'Bharat Electronics', contactPhone: '9811556677',
    origin: 'Delhi NCR', destination: 'Mumbai', material: 'Solar Inverters & Racks', weightTons: 14.8,
    vehicleType: '32 ft Multi-Axle Container', targetFreight: 89400, assignedTruck: 'DL-01-HG-9034', driverName: 'Sandeep Kumar',
    remarks: 'Live 3D GPS active on NH-48 corridor.'
  }
]

const load = (): BookingRecord[] => {
  try { const raw = localStorage.getItem(KEY); return raw ? JSON.parse(raw) : SEEDED } catch { return SEEDED }
}
const save = (items: BookingRecord[]) => localStorage.setItem(KEY, JSON.stringify(items))

function bodyFromType(t: string): TruckBodyType {
  const l = t.toLowerCase()
  if (l.includes('reefer')) return 'reefer20'
  if (l.includes('tank')) return 'tanker'
  if (l.includes('flat')) return 'flatbed'
  if (l.includes('open')) return 'openbody'
  return 'container32'
}

export default function BookingsPage({
  onDispatchLiveTruck
}: {
  onDispatchLiveTruck?: (input: {
    vehicleNumber: string
    driverName?: string
    customer?: string
    originCity?: string
    destinationCity?: string
    tripRef?: string
    freightInr?: number
    bodyType?: TruckBodyType
  }) => void
}) {
  const navigate = useNavigate()
  const [items, setItems] = useState<BookingRecord[]>(() => load())
  const [customers, setCustomers] = useState<RecordItem[]>([])
  const [fleet, setFleet] = useState<RecordItem[]>([])
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<'all' | BookingStatus>('all')
  const [modalOpen, setModalOpen] = useState(false)
  const [assigning, setAssigning] = useState<BookingRecord | null>(null)
  const [assignForm, setAssignForm] = useState({ vehicleNumber: 'GJ-01-AQ-4821', driverName: 'Ramesh Patel' })
  const [notice, setNotice] = useState('')
  const [form, setForm] = useState<BookingRecord>({
    id: 'BK-207', bookingNumber: 'BK-207', bookingDate: dPlus(0), pickupDate: dPlus(1),
    priority: 'Normal', status: 'Pending', customer: '', contactPhone: '', origin: 'Ahmedabad',
    destination: 'Mumbai', material: '', weightTons: 16, vehicleType: '32 ft Multi-Axle Container',
    targetFreight: 48000, assignedTruck: '', driverName: '', remarks: ''
  })

  useEffect(() => {
    void (async () => {
      try {
        const [c, f] = await Promise.all([fetchModule('customers'), fetchModule('fleet')])
        setCustomers(c); setFleet(f)
      } catch { /* ignore */ }
    })()
  }, [])

  const update = (next: BookingRecord[]) => { setItems(next); save(next) }
  const filtered = useMemo(() => {
    const q = query.toLowerCase()
    return items.filter((b) => {
      if (statusFilter !== 'all' && b.status !== statusFilter) return false
      return `${b.bookingNumber} ${b.customer} ${b.origin} ${b.destination} ${b.material} ${b.assignedTruck}`.toLowerCase().includes(q)
    })
  }, [items, query, statusFilter])

  const confirmDispatch = (e: React.FormEvent) => {
    e.preventDefault()
    if (!assigning) return
    onDispatchLiveTruck?.({
      vehicleNumber: assignForm.vehicleNumber,
      driverName: assignForm.driverName,
      customer: assigning.customer,
      originCity: assigning.origin,
      destinationCity: assigning.destination,
      tripRef: assigning.bookingNumber,
      freightInr: assigning.targetFreight,
      bodyType: bodyFromType(assigning.vehicleType)
    })
    update(
      items.map((x) =>
        x.id === assigning.id
          ? { ...x, status: 'Dispatched', assignedTruck: assignForm.vehicleNumber, driverName: assignForm.driverName }
          : x
      )
    )
    setNotice(`Dispatched ${assignForm.vehicleNumber} for ${assigning.bookingNumber} — live on 3D Map!`)
    setAssigning(null)
  }

  const shareWa = (b: BookingRecord) => {
    const msg =
      `*BOOKING CONFIRMATION: ${b.bookingNumber}*\n` +
      `Customer: ${b.customer}\nRoute: ${b.origin} → ${b.destination}\n` +
      `Pickup Date: ${b.pickupDate} | Priority: ${b.priority}\n` +
      `Truck: ${b.assignedTruck || b.vehicleType}\n` +
      `Freight: ${formatInr(b.targetFreight)} | Status: ${b.status}`
    window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, '_blank', 'noopener,noreferrer')
  }

  return (
    <div className="page-stack">
      <div className="page-heading">
        <div>
          <div className="eyebrow">CUSTOMER ORDER INTAKE &amp; ALLOCATION</div>
          <h1>Bookings</h1>
          <p>Capture customer load requests, track priority pickups, assign fleet trucks &amp; dispatch live onto the 3D highway network.</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={() => {
          const next = `BK-${207 + items.length}`
          setForm({ ...form, id: next, bookingNumber: next })
          setModalOpen(true)
        }}>
          <Plus size={16} /> New Booking
        </button>
      </div>

      <div className="demo-note" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <ShieldCheck size={18} />
        <span><b>Order-to-Dispatch flow:</b> Register incoming customer loads here before a truck is available. Tap <b>Assign &amp; Dispatch</b> to attach a vehicle and launch it directly into <b>Trips</b> and the <b>Live 3D Command Center</b>.</span>
      </div>

      {notice && (
        <div className="demo-note" style={{ background: '#ecfdf5', borderColor: '#a7f3d0', color: '#065f46', justifyContent: 'space-between' }}>
          <b>✓ {notice}</b>
          <button type="button" className="btn btn-outline btn-sm" onClick={() => navigate('/live-3d')}>Watch on 3D Map</button>
        </div>
      )}

      <div className="stats-grid">
        <div className="stat-card"><span>Total Bookings</span><strong>{items.length}</strong><small className="muted">All customer orders</small></div>
        <div className="stat-card"><span>Pending Truck</span><strong style={{ color: '#d97706' }}>{items.filter((i) => i.status === 'Pending').length}</strong><small className="muted">Need vehicle allocation</small></div>
        <div className="stat-card"><span>Dispatched Live</span><strong style={{ color: '#059669' }}>{items.filter((i) => i.status === 'Dispatched').length}</strong><small className="positive">On 3D highway map</small></div>
        <div className="stat-card"><span>Order Value</span><strong>{formatInr(items.filter((i) => i.status !== 'Cancelled').reduce((s, i) => s + i.targetFreight, 0))}</strong><small className="muted">Target freight</small></div>
      </div>

      <div className="toolbar">
        <div className="search-box"><Search size={16} /><input placeholder="Search booking, customer, city, truck…" value={query} onChange={(e) => setQuery(e.target.value)} /></div>
        <div className="copy-tabs" style={{ margin: 0 }}>
          {(['all', 'Pending', 'Truck Assigned', 'Dispatched'] as const).map((st) => (
            <button key={st} type="button" className={statusFilter === st ? 'active' : ''} onClick={() => setStatusFilter(st)}>
              {st === 'all' ? 'All' : st}
            </button>
          ))}
        </div>
        <span className="record-count">{filtered.length} bookings</span>
      </div>

      <section className="panel data-panel">
        <div className="table-wrap">
          <table>
            <thead><tr><th>BOOKING</th><th>CUSTOMER &amp; PRIORITY</th><th>ROUTE &amp; PICKUP</th><th>MATERIAL / TRUCK</th><th>RATE</th><th>STATUS</th><th>ACTIONS</th></tr></thead>
            <tbody>
              {filtered.map((b) => (
                <tr key={b.id}>
                  <td><span className="id-cell">{b.bookingNumber}</span><small className="sub-cell">{b.bookingDate}</small></td>
                  <td>
                    <b>{b.customer}</b>
                    <small className="sub-cell" style={{ color: b.priority === 'Urgent' ? '#dc2626' : b.priority === 'Express' ? '#d97706' : '#64748b', fontWeight: 600 }}>
                      {b.priority} · {b.contactPhone || '—'}
                    </small>
                  </td>
                  <td>
                    <b>{b.origin} → {b.destination}</b>
                    <small className="sub-cell"><Calendar size={10} style={{ verticalAlign: 'middle' }} /> Pickup: {b.pickupDate}</small>
                  </td>
                  <td>
                    <b>{b.material || 'General Freight'} ({b.weightTons}T)</b>
                    <small className="sub-cell">{b.assignedTruck ? `Truck: ${b.assignedTruck}` : b.vehicleType}</small>
                  </td>
                  <td className="amount">{formatInr(b.targetFreight)}</td>
                  <td><span className={`status ${b.status === 'Dispatched' ? 'delivered' : b.status === 'Truck Assigned' ? 'in-transit' : b.status === 'Cancelled' ? 'delayed' : 'pending'}`}>{b.status}</span></td>
                  <td>
                    <div style={{ display: 'flex', gap: 5 }}>
                      {b.status !== 'Dispatched' && b.status !== 'Cancelled' && (
                        <button type="button" className="btn btn-primary btn-sm" onClick={() => {
                          setAssigning(b)
                          setAssignForm({ vehicleNumber: b.assignedTruck || fleet[0]?.['0'] || 'GJ-01-AQ-4821', driverName: b.driverName || fleet[0]?.['2'] || 'Ramesh Patel' })
                        }}>
                          <Truck size={13} /> Assign &amp; Dispatch
                        </button>
                      )}
                      <button type="button" className="btn btn-outline btn-sm" onClick={() => shareWa(b)} title="Share on WhatsApp"><Share2 size={13} /></button>
                      <button type="button" className="btn btn-outline btn-sm" onClick={() => navigate('/loading')} title="Open Loading Slips"><ArrowRight size={13} /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {modalOpen && (
        <div className="modal-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) setModalOpen(false) }}>
          <div className="modal modal-wide">
            <div className="modal-head"><div><h2>New Customer Booking</h2><p>Register a freight request before vehicle dispatch.</p></div><button type="button" className="icon-btn" onClick={() => setModalOpen(false)}><X /></button></div>
            <form onSubmit={(e) => { e.preventDefault(); update([form, ...items]); setModalOpen(false) }}>
              <div className="form-grid">
                <label>Booking No. *<input required value={form.bookingNumber} onChange={(e) => setForm({ ...form, bookingNumber: e.target.value })} /></label>
                <label>Priority
                  <select value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value as BookingRecord['priority'] })}>
                    <option>Normal</option><option>Urgent</option><option>Express</option>
                  </select>
                </label>
                <label>Customer *<input required list="bk-cust" value={form.customer} onChange={(e) => setForm({ ...form, customer: e.target.value })} /><datalist id="bk-cust">{customers.map((c) => <option key={c.id} value={c['0']} />)}</datalist></label>
                <label>Contact Phone<input value={form.contactPhone} maxLength={10} onChange={(e) => setForm({ ...form, contactPhone: e.target.value.replace(/\D/g, '') })} /></label>
                <label>Pickup City *<input required value={form.origin} onChange={(e) => setForm({ ...form, origin: e.target.value })} /></label>
                <label>Delivery City *<input required value={form.destination} onChange={(e) => setForm({ ...form, destination: e.target.value })} /></label>
                <label>Pickup Date<input type="date" value={form.pickupDate} onChange={(e) => setForm({ ...form, pickupDate: e.target.value })} /></label>
                <label>Required Vehicle Type
                  <select value={form.vehicleType} onChange={(e) => setForm({ ...form, vehicleType: e.target.value })}>
                    <option>32 ft Multi-Axle Container</option><option>20 ft Cold-Chain Reefer</option>
                    <option>Heavy Steel Flatbed</option><option>Bulk Liquid Tanker</option><option>Open Body Carrier</option>
                  </select>
                </label>
                <label>Material / Cargo<input value={form.material} onChange={(e) => setForm({ ...form, material: e.target.value })} /></label>
                <label>Weight (MT) / Target Freight (₹)
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6, marginTop: 6 }}>
                    <input style={{ marginTop: 0 }} type="number" placeholder="Tons" value={form.weightTons || ''} onChange={(e) => setForm({ ...form, weightTons: Number(e.target.value || 0) })} />
                    <input style={{ marginTop: 0 }} type="number" placeholder="₹ Rate" value={form.targetFreight || ''} onChange={(e) => setForm({ ...form, targetFreight: Number(e.target.value || 0) })} />
                  </div>
                </label>
                <label className="full">Instructions / Remarks<input value={form.remarks} onChange={(e) => setForm({ ...form, remarks: e.target.value })} /></label>
              </div>
              <div className="modal-foot">
                <button type="button" className="btn btn-outline" onClick={() => setModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Save Booking</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {assigning && (
        <div className="modal-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) setAssigning(null) }}>
          <div className="modal">
            <div className="modal-head"><div><h2>Assign Truck &amp; Dispatch Live</h2><p>{assigning.bookingNumber} · {assigning.origin} → {assigning.destination}</p></div><button type="button" className="icon-btn" onClick={() => setAssigning(null)}><X /></button></div>
            <form onSubmit={confirmDispatch}>
              <div className="form-grid">
                <label className="full">Select / Enter Vehicle *
                  <input required list="bk-flt" value={assignForm.vehicleNumber} onChange={(e) => setAssignForm({ ...assignForm, vehicleNumber: e.target.value.toUpperCase() })} />
                  <datalist id="bk-flt">{fleet.map((f) => <option key={f.id} value={f['0']} />)}</datalist>
                </label>
                <label className="full">Driver Name *
                  <input required value={assignForm.driverName} onChange={(e) => setAssignForm({ ...assignForm, driverName: e.target.value })} />
                </label>
              </div>
              <div className="modal-foot">
                <button type="button" className="btn btn-outline" onClick={() => setAssigning(null)}>Cancel</button>
                <button type="submit" className="btn btn-primary"><Truck size={15} /> Launch on 3D Map</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
