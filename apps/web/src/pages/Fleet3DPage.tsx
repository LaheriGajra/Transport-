import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Box, Navigation, Plus, Search, ShieldAlert, ShieldCheck, Truck } from 'lucide-react'
import TruckStudio3D from '../components/three/TruckStudio3D'
import type { TruckBodyType } from '../lib/liveFleet'
import type { RecordItem } from '../types'

const BODY_TYPES: Array<{ id: TruckBodyType; label: string; cap: string }> = [
  { id: 'container32', label: '32 ft Multi-Axle Container', cap: '18–24 Tons' },
  { id: 'reefer20', label: '20 ft Cold-Chain Reefer', cap: '10–14 Tons' },
  { id: 'flatbed', label: 'Heavy Steel Flatbed', cap: '25–30 Tons' },
  { id: 'tanker', label: 'Bulk Liquid Tanker', cap: '20 KL' },
  { id: 'openbody', label: 'Open Body Carrier', cap: '16–20 Tons' }
]

const LIVERY_COLORS = ['#0f6b56', '#2563eb', '#0ea5e9', '#d97706', '#dc2626', '#6d28d9']

function daysUntil(dateStr: string) {
  const diff = (new Date(dateStr).getTime() - Date.now()) / (1000 * 60 * 60 * 24)
  return Math.ceil(diff)
}

function getCompliance(plate: string) {
  const hash = plate.split('').reduce((s, c) => s + c.charCodeAt(0), 0)
  const makeDate = (offset: number) => {
    const d = new Date()
    d.setDate(d.getDate() + offset)
    return d.toISOString().slice(0, 10)
  }
  return [
    { doc: 'Insurance', date: makeDate((hash % 180) + 12) },
    { doc: 'National Permit', date: makeDate(((hash * 3) % 260) - 5) },
    { doc: 'Fitness (FC)', date: makeDate(((hash * 7) % 140) + 6) },
    { doc: 'PUC Certificate', date: makeDate(((hash * 5) % 90) - 8) },
    { doc: 'Road Tax', date: makeDate(((hash * 11) % 200) + 25) }
  ]
}

function guessBodyType(typeText: string): TruckBodyType {
  const lower = typeText.toLowerCase()
  if (lower.includes('reefer') || lower.includes('cold')) return 'reefer20'
  if (lower.includes('tank')) return 'tanker'
  if (lower.includes('flat')) return 'flatbed'
  if (lower.includes('open')) return 'openbody'
  return 'container32'
}

export default function Fleet3DPage({
  records,
  onAdd,
  loading
}: {
  records: RecordItem[]
  onAdd: () => void
  loading: boolean
}) {
  const [query, setQuery] = useState('')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [bodyOverride, setBodyOverride] = useState<TruckBodyType | null>(null)
  const [accentColor, setAccentColor] = useState('#2563eb')

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return records
    return records.filter((r) => Object.values(r).join(' ').toLowerCase().includes(q))
  }, [records, query])

  const selected = useMemo(
    () => records.find((r) => r.id === selectedId) ?? records[0] ?? null,
    [records, selectedId]
  )

  const activePlate = selected?.['0'] || 'GJ-01-AQ-4821'
  const activeTypeLabel = selected?.['1'] || '32 ft Multi-Axle'
  const activeDriver = selected?.['2'] || 'Ramesh Patel'
  const activeCapacity = selected?.['3'] || '16'
  const activeBodyType = bodyOverride ?? guessBodyType(activeTypeLabel)
  const compliance = useMemo(() => getCompliance(activePlate), [activePlate])
  const alertsCount = compliance.filter((c) => daysUntil(c.date) <= 15).length

  return (
    <div className="page-stack">
      <div className="page-heading">
        <div>
          <div className="eyebrow">3D GARAGE · FLEET & DRIVERS</div>
          <h1>Fleet & 3D Vehicle Studio</h1>
          <p>Inspect every truck in interactive 3D, open cargo doors, test headlights, and manage drivers.</p>
        </div>
        <div className="heading-actions">
          <Link to="/live-3d" className="btn btn-outline"><Navigation size={15} /> Live 3D Map</Link>
          <button type="button" className="btn btn-primary" onClick={onAdd}><Plus size={16} /> Add Vehicle</button>
        </div>
      </div>

      {/* Interactive 3D Showroom */}
      <div className="fleet3d-hero">
        <div className="fleet3d-stage">
          <TruckStudio3D
            plateLabel={activePlate}
            bodyType={activeBodyType}
            accentColor={accentColor}
            subLabel={`DRIVER · ${activeDriver}`}
            height={390}
          />
        </div>
        <div className="fleet3d-controls">
          <div className="fleet3d-head">
            <span className="fleet3d-icon"><Truck size={18} /></span>
            <div>
              <h3>{activePlate}</h3>
              <small>{activeTypeLabel} · {activeCapacity} Tons</small>
            </div>
          </div>

          <div className="fleet3d-group">
            <label>Vehicle Body Configuration</label>
            <div className="fleet3d-body-list">
              {BODY_TYPES.map((bt) => (
                <button
                  type="button"
                  key={bt.id}
                  className={activeBodyType === bt.id ? 'active' : ''}
                  onClick={() => setBodyOverride(bt.id)}
                >
                  <Box size={13} />
                  <span>{bt.label}</span>
                  <em>{bt.cap}</em>
                </button>
              ))}
            </div>
          </div>

          <div className="fleet3d-group">
            <label>Company Livery Accent</label>
            <div className="fleet3d-swatches">
              {LIVERY_COLORS.map((c) => (
                <button
                  type="button"
                  key={c}
                  aria-label={`Color ${c}`}
                  className={accentColor === c ? 'active' : ''}
                  style={{ background: c }}
                  onClick={() => setAccentColor(c)}
                />
              ))}
            </div>
          </div>

          <div className="fleet3d-actions">
            <Link to="/tracking" className="btn btn-primary" style={{ flex: 1 }}>
              <Navigation size={14} /> Drive on 3D Highway
            </Link>
          </div>
        </div>
      </div>

      {/* Vehicle Compliance Expiry Watch (Insurance, Permit, FC, PUC, Tax) */}
      <section className="panel" style={{ padding: '16px 20px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 12 }}>
          <div>
            <h2 style={{ margin: 0, fontSize: 15, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 7 }}>
              {alertsCount > 0 ? <ShieldAlert size={16} color="#dc2626" /> : <ShieldCheck size={16} color="#059669" />}
              Compliance Document Watch · {activePlate}
            </h2>
            <small style={{ color: '#64748b' }}>Avoid RTO fines &amp; highway stops by tracking renewals before expiry.</small>
          </div>
          {alertsCount > 0 && (
            <span className="status delayed">{alertsCount} Renewal Alert(s)</span>
          )}
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 10 }}>
          {compliance.map((c) => {
            const left = daysUntil(c.date)
            const tone = left < 0 ? 'delayed' : left <= 20 ? 'pending' : 'delivered'
            return (
              <div key={c.doc} style={{ padding: '10px 12px', borderRadius: 10, border: '1px solid var(--tw-border)', background: 'var(--tw-surface-subtle)' }}>
                <small style={{ display: 'block', fontSize: 10.5, fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>{c.doc}</small>
                <b style={{ display: 'block', fontSize: 13.5, margin: '3px 0' }}>{c.date}</b>
                <span className={`status ${tone}`}>{left < 0 ? `Expired ${Math.abs(left)}d` : `${left}d left`}</span>
              </div>
            )
          })}
        </div>
      </section>

      {/* Search + Fleet Table */}
      <div className="toolbar">
        <div className="search-box">
          <Search size={16} />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search vehicles, drivers or capacity…"
          />
        </div>
        <span className="record-count">{loading ? 'Loading…' : `${filtered.length} vehicles`}</span>
      </div>

      <section className="panel data-panel">
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>VEHICLE ID</th>
                <th>VEHICLE</th>
                <th>TYPE</th>
                <th>DRIVER</th>
                <th>CAPACITY</th>
                <th>STATUS</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((r) => {
                const isSel = selected?.id === r.id
                return (
                  <tr
                    key={r.id}
                    className={isSel ? 'fleet3d-row-active' : ''}
                    style={{ cursor: 'pointer' }}
                    onClick={() => {
                      setSelectedId(r.id)
                      setBodyOverride(null)
                    }}
                  >
                    <td className="id-cell">{r.id}</td>
                    <td><b>{r['0']}</b></td>
                    <td>{r['1']}</td>
                    <td>{r['2']}</td>
                    <td>{r['3']} T</td>
                    <td><span className={`status ${(r['4'] || 'available').toLowerCase()}`}>{r['4'] || 'Available'}</span></td>
                  </tr>
                )
              })}
            </tbody>
          </table>
          {!loading && filtered.length === 0 && (
            <div className="empty-state">No vehicles yet. Click Add Vehicle to register one.</div>
          )}
        </div>
      </section>
    </div>
  )
}
