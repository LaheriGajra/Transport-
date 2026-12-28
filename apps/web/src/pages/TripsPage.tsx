import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Clock,
  FileText,
  Fuel,
  Gauge,
  Globe,
  LayoutGrid,
  List,
  Navigation,
  Phone,
  Plus,
  Search,
  Truck,
  X
} from 'lucide-react'
import { HUB_BY_ID, INDIA_HUBS, formatEta, formatInr, type LiveTruck, type TruckBodyType } from '../lib/liveFleet'

export default function TripsPage({
  fleet,
  onSelectTruck,
  onDispatchTruck
}: {
  fleet: LiveTruck[]
  onSelectTruck: (id: string) => void
  onDispatchTruck: (input: {
    vehicleNumber: string
    driverName: string
    driverPhone: string
    customer: string
    originCity: string
    destinationCity: string
    freightInr: number
    bodyType: TruckBodyType
  }) => void
}) {
  const navigate = useNavigate()
  const [view, setView] = useState<'board' | 'table'>('board')
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<'all' | LiveTruck['status']>('all')
  const [modalOpen, setModalOpen] = useState(false)
  const [form, setForm] = useState({
    vehicleNumber: 'GJ-01-TW-7700',
    driverName: 'Kiran Patel',
    driverPhone: '9876543211',
    customer: 'Arctic Foods Pvt Ltd',
    originCity: 'ahmedabad',
    destinationCity: 'mumbai',
    freightInr: '48500',
    bodyType: 'container32' as TruckBodyType
  })

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return fleet.filter((t) => {
      if (statusFilter !== 'all' && t.status !== statusFilter) return false
      if (!q) return true
      const o = HUB_BY_ID[t.originId]?.name ?? ''
      const d = HUB_BY_ID[t.destinationId]?.name ?? ''
      return `${t.tripRef} ${t.lrNumber} ${t.vehicleNumber} ${t.driverName} ${t.customer} ${o} ${d}`.toLowerCase().includes(q)
    })
  }, [fleet, query, statusFilter])

  const totalRevenue = filtered.reduce((s, t) => s + t.freightInr, 0)
  const delayedCount = fleet.filter((t) => t.status === 'DELAYED').length

  const submitTrip = (e: React.FormEvent) => {
    e.preventDefault()
    onDispatchTruck({
      ...form,
      freightInr: Number(form.freightInr) || 48000
    })
    setModalOpen(false)
  }

  return (
    <div className="page-stack">
      <div className="page-heading">
        <div>
          <div className="eyebrow">LIVE DISPATCH &amp; FLEET CONTROL</div>
          <h1>Trips &amp; Active Runs</h1>
          <p>Real-time trip board synced directly with the 3D India Command Center, Highway Tracker, and Bilty Studio.</p>
        </div>
        <div className="heading-actions">
          <button type="button" className="btn btn-outline" onClick={() => navigate('/live-3d')}>
            <Globe size={15} /> Open 3D Tower
          </button>
          <button type="button" className="btn btn-primary" onClick={() => setModalOpen(true)}>
            <Plus size={16} /> Dispatch New Trip
          </button>
        </div>
      </div>

      <div className="stats-grid">
        <div className="stat-card"><span>Active Trips</span><strong>{fleet.length}</strong><small className="positive">Moving live on 3D map</small></div>
        <div className="stat-card"><span>In Transit</span><strong>{fleet.filter((t) => t.status === 'EN_ROUTE').length}</strong><small className="muted">On highway corridors</small></div>
        <div className="stat-card"><span>Delayed Alerts</span><strong style={{ color: delayedCount > 0 ? '#dc2626' : '#059669' }}>{delayedCount}</strong><small className="muted">Check driver status</small></div>
        <div className="stat-card"><span>Active Freight</span><strong>{formatInr(totalRevenue)}</strong><small className="muted">Filtered trips revenue</small></div>
      </div>

      <div className="toolbar">
        <div className="search-box"><Search size={16} /><input placeholder="Search trip, LR, truck, customer, route…" value={query} onChange={(e) => setQuery(e.target.value)} /></div>
        <div className="copy-tabs" style={{ margin: 0 }}>
          {(['all', 'EN_ROUTE', 'LOADING', 'DELAYED'] as const).map((st) => (
            <button key={st} type="button" className={statusFilter === st ? 'active' : ''} onClick={() => setStatusFilter(st)}>
              {st === 'all' ? 'All' : st === 'EN_ROUTE' ? 'In Transit' : st === 'LOADING' ? 'Loading' : 'Delayed'}
            </button>
          ))}
        </div>
        <div className="copy-tabs" style={{ margin: 0 }}>
          <button type="button" className={view === 'board' ? 'active' : ''} onClick={() => setView('board')}><LayoutGrid size={13} /> Board</button>
          <button type="button" className={view === 'table' ? 'active' : ''} onClick={() => setView('table')}><List size={13} /> Table</button>
        </div>
      </div>

      {view === 'board' ? (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(330px, 1fr))', gap: 14 }}>
          {filtered.map((t) => {
            const origin = HUB_BY_ID[t.originId]?.name ?? t.originId
            const dest = HUB_BY_ID[t.destinationId]?.name ?? t.destinationId
            return (
              <article key={t.id} className="panel" style={{ padding: 18, display: 'grid', gap: 12 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
                  <div>
                    <span className="id-cell">{t.tripRef}</span> · <small style={{ color: '#64748b', fontWeight: 600 }}>{t.lrNumber}</small>
                    <h3 style={{ margin: '4px 0 0', fontSize: 17, fontWeight: 800, color: '#0f172a' }}>{t.vehicleNumber}</h3>
                    <small style={{ color: '#64748b' }}>{t.customer}</small>
                  </div>
                  <span className={`status ${t.status === 'DELAYED' ? 'delayed' : t.status === 'LOADING' ? 'pending' : 'in-transit'}`}>
                    {t.status === 'EN_ROUTE' ? 'In Transit' : t.status === 'DELAYED' ? 'Delayed' : 'Loading'}
                  </span>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 10, padding: '8px 12px' }}>
                  <b style={{ fontSize: 13 }}>{origin}</b>
                  <Navigation size={14} color={t.accentColor} />
                  <b style={{ fontSize: 13 }}>{dest}</b>
                </div>

                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11.5, color: '#475569', marginBottom: 4 }}>
                    <span>Near {t.nearestHub}</span>
                    <b>{Math.round(t.progress * 100)}%</b>
                  </div>
                  <div className="tw-hero3d-bar" style={{ background: '#e2e8f0' }}>
                    <i style={{ width: `${Math.round(t.progress * 100)}%`, background: t.accentColor }} />
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8, fontSize: 11.5, color: '#475569' }}>
                  <div><Gauge size={12} style={{ verticalAlign: 'middle' }} /> <b>{t.speedKmph} km/h</b></div>
                  <div><Clock size={12} style={{ verticalAlign: 'middle' }} /> <b>{formatEta(t.etaMinutes)}</b></div>
                  <div><Fuel size={12} style={{ verticalAlign: 'middle' }} /> <b>{Math.round(t.fuelPct)}%</b></div>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: 6, borderTop: '1px solid #e2e8f0' }}>
                  <div>
                    <small style={{ display: 'block', fontSize: 10, color: '#64748b' }}>Freight · {t.driverName}</small>
                    <b className="amount" style={{ fontSize: 15 }}>{formatInr(t.freightInr)}</b>
                  </div>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <a href={`tel:+91${t.driverPhone}`} className="btn btn-outline btn-sm" title="Call driver"><Phone size={13} /></a>
                    <button type="button" className="btn btn-outline btn-sm" onClick={() => navigate('/bilty')} title="Open Bilty"><FileText size={13} /></button>
                    <button type="button" className="btn btn-primary btn-sm" onClick={() => { onSelectTruck(t.id); navigate('/tracking') }}>
                      <Truck size={13} /> Track 3D
                    </button>
                  </div>
                </div>
              </article>
            )
          })}
        </div>
      ) : (
        <section className="panel data-panel">
          <div className="table-wrap">
            <table>
              <thead><tr><th>TRIP / LR</th><th>CUSTOMER</th><th>ROUTE</th><th>TRUCK &amp; DRIVER</th><th>SPEED / ETA</th><th>FREIGHT</th><th>STATUS</th><th></th></tr></thead>
              <tbody>
                {filtered.map((t) => (
                  <tr key={t.id}>
                    <td><span className="id-cell">{t.tripRef}</span><small className="sub-cell">{t.lrNumber}</small></td>
                    <td><b>{t.customer}</b></td>
                    <td>{HUB_BY_ID[t.originId]?.name} → {HUB_BY_ID[t.destinationId]?.name}</td>
                    <td><b>{t.vehicleNumber}</b><small className="sub-cell">{t.driverName}</small></td>
                    <td>{t.speedKmph} km/h<small className="sub-cell">ETA {formatEta(t.etaMinutes)} · {Math.round(t.progress * 100)}%</small></td>
                    <td className="amount">{formatInr(t.freightInr)}</td>
                    <td><span className={`status ${t.status === 'DELAYED' ? 'delayed' : t.status === 'LOADING' ? 'pending' : 'in-transit'}`}>{t.status === 'EN_ROUTE' ? 'In Transit' : t.status === 'DELAYED' ? 'Delayed' : 'Loading'}</span></td>
                    <td><button type="button" className="btn btn-primary btn-sm" onClick={() => { onSelectTruck(t.id); navigate('/tracking') }}>Track 3D</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {modalOpen && (
        <div className="modal-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) setModalOpen(false) }}>
          <div className="modal">
            <div className="modal-head"><div><h2>Dispatch New Live Trip</h2><p>Spawns a real moving 3D truck onto the India highway network.</p></div><button type="button" className="icon-btn" onClick={() => setModalOpen(false)}><X /></button></div>
            <form onSubmit={submitTrip}>
              <div className="form-grid">
                <label>Vehicle Number *<input required value={form.vehicleNumber} onChange={(e) => setForm({ ...form, vehicleNumber: e.target.value.toUpperCase() })} /></label>
                <label>Body Type
                  <select value={form.bodyType} onChange={(e) => setForm({ ...form, bodyType: e.target.value as TruckBodyType })}>
                    <option value="container32">32 ft Container</option><option value="reefer20">20 ft Reefer</option>
                    <option value="flatbed">Heavy Flatbed</option><option value="tanker">Tanker</option><option value="openbody">Open Body</option>
                  </select>
                </label>
                <label>Origin Hub<select value={form.originCity} onChange={(e) => setForm({ ...form, originCity: e.target.value })}>{INDIA_HUBS.map((h) => <option key={h.id} value={h.id}>{h.name}</option>)}</select></label>
                <label>Destination Hub<select value={form.destinationCity} onChange={(e) => setForm({ ...form, destinationCity: e.target.value })}>{INDIA_HUBS.map((h) => <option key={h.id} value={h.id}>{h.name}</option>)}</select></label>
                <label>Driver Name<input value={form.driverName} onChange={(e) => setForm({ ...form, driverName: e.target.value })} /></label>
                <label>Driver Phone<input value={form.driverPhone} maxLength={10} onChange={(e) => setForm({ ...form, driverPhone: e.target.value.replace(/\D/g, '') })} /></label>
                <label>Customer<input value={form.customer} onChange={(e) => setForm({ ...form, customer: e.target.value })} /></label>
                <label>Freight (₹)<input type="number" value={form.freightInr} onChange={(e) => setForm({ ...form, freightInr: e.target.value })} /></label>
              </div>
              <div className="modal-foot">
                <button type="button" className="btn btn-outline" onClick={() => setModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary"><Truck size={15} /> Launch Trip</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
