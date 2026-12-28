import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Clock,
  CreditCard,
  FileText,
  Fuel,
  Gauge,
  MapPin,
  Navigation,
  Phone,
  Plus,
  Search,
  Thermometer,
  Truck,
  X
} from 'lucide-react'
import CommandCenter3D, { type CameraMode, type EnvMode } from '../components/three/CommandCenter3D'
import {
  HUB_BY_ID,
  INDIA_HUBS,
  formatEta,
  formatInr,
  type HubCity,
  type LiveTruck,
  type TruckBodyType
} from '../lib/liveFleet'

export type LiveOps3DPageProps = {
  fleet: LiveTruck[]
  selectedTruckId: string | null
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
}

const statusLabels: Record<LiveTruck['status'], string> = {
  EN_ROUTE: 'In Transit',
  LOADING: 'Loading',
  UNLOADING: 'Unloading',
  DELAYED: 'Delayed',
  DELIVERED: 'Delivered'
}

export default function LiveOps3DPage({
  fleet,
  selectedTruckId,
  onSelectTruck,
  onDispatchTruck
}: LiveOps3DPageProps) {
  const [query, setQuery] = useState('')
  const [cameraMode, setCameraMode] = useState<CameraMode>('overview')
  const [envMode, setEnvMode] = useState<EnvMode>('night')
  const [paused, setPaused] = useState(false)
  const [simSpeed, setSimSpeed] = useState(1)
  const [selectedHub, setSelectedHub] = useState<HubCity | null>(null)
  const [dispatchOpen, setDispatchOpen] = useState(false)
  const [form, setForm] = useState({
    vehicleNumber: 'GJ-01-TW-9901',
    driverName: 'Arjun Solanki',
    driverPhone: '9876501234',
    customer: 'Apex Logistics Ltd',
    originCity: 'ahmedabad',
    destinationCity: 'delhi',
    freightInr: '54000',
    bodyType: 'container32' as TruckBodyType
  })

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return fleet
    return fleet.filter((t) => {
      const o = HUB_BY_ID[t.originId]?.name ?? ''
      const d = HUB_BY_ID[t.destinationId]?.name ?? ''
      return `${t.vehicleNumber} ${t.driverName} ${t.customer} ${t.lrNumber} ${o} ${d}`
        .toLowerCase()
        .includes(q)
    })
  }, [fleet, query])

  const selected = useMemo(
    () => fleet.find((t) => t.id === selectedTruckId) ?? fleet[0] ?? null,
    [fleet, selectedTruckId]
  )

  const totalFreight = useMemo(() => fleet.reduce((sum, t) => sum + t.freightInr, 0), [fleet])
  const avgSpeed = useMemo(() => {
    const moving = fleet.filter((t) => t.speedKmph > 0)
    if (!moving.length) return 0
    return Math.round(moving.reduce((s, t) => s + t.speedKmph, 0) / moving.length)
  }, [fleet])

  const handleDispatch = (e: React.FormEvent) => {
    e.preventDefault()
    onDispatchTruck({
      vehicleNumber: form.vehicleNumber,
      driverName: form.driverName,
      driverPhone: form.driverPhone,
      customer: form.customer,
      originCity: form.originCity,
      destinationCity: form.destinationCity,
      freightInr: Number(form.freightInr) || 48000,
      bodyType: form.bodyType
    })
    setDispatchOpen(false)
    setCameraMode('follow')
  }

  return (
    <div className="ops3d-page">
      {/* Header strip */}
      <div className="ops3d-topbar">
        <div>
          <div className="eyebrow">REAL-TIME DIGITAL TWIN · INDIA NETWORK</div>
          <h1>Live 3D Command Tower</h1>
        </div>
        <div className="ops3d-kpis">
          <div>
            <small>Active Fleet</small>
            <b>{fleet.length} Trucks</b>
          </div>
          <div>
            <small>Avg Speed</small>
            <b>{avgSpeed} km/h</b>
          </div>
          <div>
            <small>Freight in Motion</small>
            <b>{formatInr(totalFreight)}</b>
          </div>
        </div>
        <button type="button" className="btn btn-primary" onClick={() => setDispatchOpen(true)}>
          <Plus size={16} /> Dispatch 3D Truck
        </button>
      </div>

      {/* Main 3-column live spatial grid */}
      <div className="ops3d-grid">
        {/* Left live fleet selector */}
        <aside className="ops3d-rail">
          <div className="ops3d-search">
            <Search size={14} />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search truck, route, driver…"
            />
          </div>
          <div className="ops3d-list">
            {filtered.map((t) => {
              const origin = HUB_BY_ID[t.originId]?.name ?? t.originId
              const dest = HUB_BY_ID[t.destinationId]?.name ?? t.destinationId
              const active = selected?.id === t.id
              return (
                <button
                  type="button"
                  key={t.id}
                  className={`ops3d-item ${active ? 'active' : ''}`}
                  onClick={() => {
                    onSelectTruck(t.id)
                    setSelectedHub(null)
                    if (cameraMode === 'overview' || cameraMode === 'top') {
                      setCameraMode('follow')
                    }
                  }}
                >
                  <div className="ops3d-item-top">
                    <span className="ops3d-dot" style={{ background: t.status === 'DELAYED' ? '#ef4444' : t.accentColor }} />
                    <b>{t.vehicleNumber}</b>
                    <em>{t.speedKmph} km/h</em>
                  </div>
                  <div className="ops3d-item-route">{origin} → {dest}</div>
                  <div className="ops3d-item-meta">
                    <span>{t.driverName}</span>
                    <span className={`ops3d-status ${t.status.toLowerCase()}`}>{statusLabels[t.status]}</span>
                  </div>
                  <div className="ops3d-item-bar">
                    <i style={{ width: `${Math.round(t.progress * 100)}%`, background: t.accentColor }} />
                  </div>
                </button>
              )
            })}
          </div>
        </aside>

        {/* Full Interactive 3D Canvas */}
        <div className="ops3d-canvas-wrap">
          <CommandCenter3D
            fleet={fleet}
            selectedTruckId={selected?.id ?? null}
            onSelectTruck={(id) => {
              onSelectTruck(id)
              setSelectedHub(null)
            }}
            onSelectHub={(hub) => setSelectedHub(hub)}
            cameraMode={cameraMode}
            onCameraModeChange={setCameraMode}
            envMode={envMode}
            onEnvModeChange={setEnvMode}
            paused={paused}
            onPausedChange={setPaused}
            simSpeed={simSpeed}
            onSimSpeedChange={setSimSpeed}
            height="100%"
          />
        </div>

        {/* Right live telemetry inspector */}
        <aside className="ops3d-inspector">
          {selectedHub ? (
            <div className="ops3d-card">
              <div className="ops3d-card-head">
                <div>
                  <span className="ops3d-tag">{selectedHub.role.toUpperCase()} HUB</span>
                  <h3>{selectedHub.name}</h3>
                  <small>{selectedHub.state}</small>
                </div>
                <button type="button" className="icon-btn" onClick={() => setSelectedHub(null)}>
                  <X size={16} />
                </button>
              </div>
              <div className="ops3d-stats">
                <div><small>Coordinates</small><b>{selectedHub.lat.toFixed(2)}, {selectedHub.lng.toFixed(2)}</b></div>
                <div><small>Loading Docks</small><b>{selectedHub.dockCount} Bays</b></div>
                <div>
                  <small>Inbound Trucks</small>
                  <b>{fleet.filter((t) => t.destinationId === selectedHub.id).length}</b>
                </div>
                <div>
                  <small>Outbound Trucks</small>
                  <b>{fleet.filter((t) => t.originId === selectedHub.id).length}</b>
                </div>
              </div>
              <button
                type="button"
                className="btn btn-outline"
                style={{ width: '100%' }}
                onClick={() => setSelectedHub(null)}
              >
                Back to selected truck
              </button>
            </div>
          ) : selected ? (
            <div className="ops3d-card">
              <div className="ops3d-card-head">
                <div>
                  <span className={`ops3d-status ${selected.status.toLowerCase()}`}>
                    {statusLabels[selected.status]}
                  </span>
                  <h3>{selected.vehicleNumber}</h3>
                  <small>{selected.lrNumber} · {selected.tripRef}</small>
                </div>
                <div className="ops3d-badge-icon" style={{ background: selected.accentColor }}>
                  <Truck size={18} />
                </div>
              </div>

              <div className="ops3d-route-box">
                <div>
                  <small>Origin</small>
                  <b>{HUB_BY_ID[selected.originId]?.name}</b>
                </div>
                <Navigation size={15} className="ops3d-route-arrow" />
                <div style={{ textAlign: 'right' }}>
                  <small>Destination</small>
                  <b>{HUB_BY_ID[selected.destinationId]?.name}</b>
                </div>
              </div>

              <div className="ops3d-progress">
                <div>
                  <span>Trip Progress</span>
                  <b>{Math.round(selected.progress * 100)}%</b>
                </div>
                <div className="ops3d-item-bar lg">
                  <i style={{ width: `${Math.round(selected.progress * 100)}%`, background: selected.accentColor }} />
                </div>
                <small>Nearest hub: {selected.nearestHub} · {Math.round(selected.distanceKm * (1 - selected.progress))} km remaining</small>
              </div>

              <div className="ops3d-stats">
                <div>
                  <small><Gauge size={11} /> Live Speed</small>
                  <b>{selected.speedKmph} km/h</b>
                </div>
                <div>
                  <small><Clock size={11} /> ETA</small>
                  <b>{formatEta(selected.etaMinutes)}</b>
                </div>
                <div>
                  <small><Fuel size={11} /> Fuel Level</small>
                  <b>{Math.round(selected.fuelPct)}%</b>
                </div>
                <div>
                  <small><MapPin size={11} /> Heading</small>
                  <b>{Math.round(selected.headingDeg)}°</b>
                </div>
              </div>

              {selected.cargoTempC != null && (
                <div className="ops3d-reefer">
                  <Thermometer size={15} />
                  <span>Cold-Chain Reefer Temp</span>
                  <b>{selected.cargoTempC}°C</b>
                </div>
              )}

              <div className="ops3d-detail-list">
                <div><span>Customer</span><b>{selected.customer}</b></div>
                <div><span>Cargo</span><b>{selected.cargo}</b></div>
                <div><span>Weight</span><b>{selected.weightTons} Tons</b></div>
                <div><span>Freight</span><b>{formatInr(selected.freightInr)}</b></div>
                <div><span>Driver</span><b>{selected.driverName}</b></div>
                <div><span>GPS</span><b>{selected.currentLat.toFixed(4)}, {selected.currentLng.toFixed(4)}</b></div>
              </div>

              <div className="ops3d-actions">
                <Link to="/tracking" className="btn btn-primary">
                  <Navigation size={14} /> 3D Highway View
                </Link>
                <a href={`tel:+91${selected.driverPhone}`} className="btn btn-outline">
                  <Phone size={14} /> Call Driver
                </a>
                <Link to="/bilty" className="btn btn-outline">
                  <FileText size={14} /> Bilty / LR
                </Link>
                <Link to="/billing" className="btn btn-outline">
                  <CreditCard size={14} /> Invoice
                </Link>
              </div>
            </div>
          ) : null}
        </aside>
      </div>

      {/* Dispatch Live 3D Truck Modal */}
      {dispatchOpen && (
        <div className="modal-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) setDispatchOpen(false) }}>
          <div className="modal">
            <div className="modal-head">
              <div>
                <h2>Dispatch Live 3D Truck</h2>
                <p>Spawn a real-time vehicle onto India highway corridors.</p>
              </div>
              <button type="button" className="icon-btn" onClick={() => setDispatchOpen(false)}><X /></button>
            </div>
            <form onSubmit={handleDispatch}>
              <div className="form-grid">
                <label>
                  Vehicle number *
                  <input
                    required
                    value={form.vehicleNumber}
                    onChange={(e) => setForm({ ...form, vehicleNumber: e.target.value.toUpperCase() })}
                  />
                </label>
                <label>
                  Body type
                  <select
                    value={form.bodyType}
                    onChange={(e) => setForm({ ...form, bodyType: e.target.value as TruckBodyType })}
                  >
                    <option value="container32">32 ft Container</option>
                    <option value="reefer20">20 ft Cold-Chain Reefer</option>
                    <option value="flatbed">Heavy Flatbed</option>
                    <option value="tanker">Chemical / Fuel Tanker</option>
                    <option value="openbody">Open Body Truck</option>
                  </select>
                </label>
                <label>
                  Origin hub
                  <select
                    value={form.originCity}
                    onChange={(e) => setForm({ ...form, originCity: e.target.value })}
                  >
                    {INDIA_HUBS.map((h) => (
                      <option key={h.id} value={h.id}>{h.name}</option>
                    ))}
                  </select>
                </label>
                <label>
                  Destination hub
                  <select
                    value={form.destinationCity}
                    onChange={(e) => setForm({ ...form, destinationCity: e.target.value })}
                  >
                    {INDIA_HUBS.map((h) => (
                      <option key={h.id} value={h.id}>{h.name}</option>
                    ))}
                  </select>
                </label>
                <label>
                  Driver name
                  <input
                    value={form.driverName}
                    onChange={(e) => setForm({ ...form, driverName: e.target.value })}
                  />
                </label>
                <label>
                  Driver phone
                  <input
                    value={form.driverPhone}
                    onChange={(e) => setForm({ ...form, driverPhone: e.target.value })}
                  />
                </label>
                <label>
                  Customer
                  <input
                    value={form.customer}
                    onChange={(e) => setForm({ ...form, customer: e.target.value })}
                  />
                </label>
                <label>
                  Freight amount (₹)
                  <input
                    type="number"
                    value={form.freightInr}
                    onChange={(e) => setForm({ ...form, freightInr: e.target.value })}
                  />
                </label>
              </div>
              <div className="modal-foot">
                <button type="button" className="btn btn-outline" onClick={() => setDispatchOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">
                  <Truck size={15} /> Launch on 3D Map
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
