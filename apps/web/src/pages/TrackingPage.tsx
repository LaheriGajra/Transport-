import { useEffect, useMemo, useRef, useState } from 'react'
import { Copy, ExternalLink, MapPin, Navigation, Phone, RefreshCw, Square, Truck } from 'lucide-react'
import NumericInput from '../components/NumericInput'
import {
  fetchTrackingDevices,
  refreshSimLocation,
  startSimTracking,
  stopSimTracking,
  type TrackingDevice
} from '../api'
import { isValidIndianMobile } from '../lib/validation'

declare global {
  interface Window {
    L?: {
      map: (el: HTMLElement, opts?: object) => LeafletMap
      tileLayer: (url: string, opts?: object) => { addTo: (map: LeafletMap) => void }
      marker: (latlng: [number, number]) => LeafletMarker
      polyline: (latlngs: Array<[number, number]>, opts?: object) => { addTo: (map: LeafletMap) => { remove: () => void }; remove: () => void }
      circle: (latlng: [number, number], opts?: object) => { addTo: (map: LeafletMap) => { remove: () => void }; remove: () => void }
      divIcon?: (opts: { className?: string; html?: string; iconSize?: [number, number]; iconAnchor?: [number, number] }) => unknown
    }
  }
}

type LeafletMap = {
  setView: (latlng: [number, number], zoom: number) => LeafletMap
  remove: () => void
  invalidateSize?: () => void
}

type LeafletMarker = {
  addTo: (map: LeafletMap) => LeafletMarker
  bindPopup: (html: string) => LeafletMarker
  remove: () => void
  setLatLng?: (latlng: [number, number]) => void
}

const POLL_MS = 20_000

function loadLeaflet(): Promise<NonNullable<typeof window.L>> {
  return new Promise((resolve, reject) => {
    if (window.L) {
      resolve(window.L)
      return
    }
    const cssId = 'leaflet-css'
    if (!document.getElementById(cssId)) {
      const link = document.createElement('link')
      link.id = cssId
      link.rel = 'stylesheet'
      link.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css'
      document.head.appendChild(link)
    }
    const existing = document.getElementById('leaflet-js') as HTMLScriptElement | null
    if (existing) {
      existing.addEventListener('load', () => window.L ? resolve(window.L) : reject(new Error('Leaflet failed')))
      return
    }
    const script = document.createElement('script')
    script.id = 'leaflet-js'
    script.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js'
    script.onload = () => window.L ? resolve(window.L) : reject(new Error('Leaflet failed'))
    script.onerror = () => reject(new Error('Could not load map library'))
    document.body.appendChild(script)
  })
}

function statusLabel(status: string) {
  if (status === 'WAITING_CONSENT') return 'Send GPS link'
  if (status === 'LOCATING') return 'Waiting for GPS…'
  if (status === 'NEEDS_SIM_API') return 'Awaiting locate'
  if (status === 'LIVE') return 'Live — real GPS'
  if (status === 'STALE') return 'Last known'
  if (status === 'OFFLINE') return 'Offline'
  return status.replaceAll('_', ' ')
}

function statusClass(status: string) {
  return status.toLowerCase().replaceAll('_', '-')
}

function hasMapPoint(d: TrackingDevice) {
  return d.latitude != null && d.longitude != null && !d.locationIsSimulated
}

function locationText(d: TrackingDevice) {
  if (d.status === 'WAITING_CONSENT') return 'Send consent link — map shows where the driver phone is'
  if (d.status === 'LOCATING') return 'Driver approved — waiting for phone GPS'
  if (hasMapPoint(d)) {
    return d.location || `${d.latitude!.toFixed(5)}, ${d.longitude!.toFixed(5)}`
  }
  return 'No live location yet'
}

function isMovingStatus(status: string) {
  return status === 'LIVE' || status === 'LOCATING' || status === 'STALE'
}

/** Journey progress 0–100 for the truck bar (visual trip indicator). */
function journeyProgress(d: TrackingDevice | null, tick: number) {
  if (!d) return 0
  if (d.status === 'WAITING_CONSENT') return 6
  if (d.status === 'OFFLINE') return 100
  const wave = (Math.sin(tick / 4) + 1) / 2
  if (d.status === 'LOCATING') return 20 + wave * 35
  if (d.status === 'LIVE' || d.status === 'STALE') return 28 + wave * 52
  return 10 + wave * 20
}

function TruckTrackStage({
  device,
  progress,
  moving
}: {
  device: TrackingDevice | null
  progress: number
  moving: boolean
}) {
  const pct = Math.max(0, Math.min(100, progress))
  const vehicle = device?.vehicleNumber || '—'
  const from = 'Pickup'
  const to = 'Delivery'

  return (
    <div className={`olr-truck-stage${moving ? ' is-moving' : ''}${device ? ' has-device' : ''}`}>
      <div className="olr-truck-sky" />
      <div className="olr-truck-ground" />

      {!device ? (
        <div className="olr-truck-idle">
          <div className="olr-truck-idle-icon"><Truck size={42} /></div>
          <b>Track a truck</b>
          <span>Enter vehicle no. + mobile and tap Track</span>
          <div className="olr-truck-bar olr-truck-bar-empty">
            <i style={{ width: '0%' }} />
          </div>
        </div>
      ) : (
        <>
          <div className="olr-truck-meta">
            <span className={`olr-truck-live ${moving ? 'on' : ''}`}>
              <i /> {moving ? 'Moving' : statusLabel(device.status)}
            </span>
            <b>{vehicle}</b>
          </div>

          <div className="olr-truck-route">
            <span>{from}</span>
            <span>{to}</span>
          </div>

          <div className="olr-truck-track">
            <div className="olr-truck-bar">
              <i style={{ width: `${pct}%` }} />
            </div>
            <div
              className={`olr-truck-marker${moving ? ' rolling' : ''}`}
              style={{ left: `calc(${pct}% - 28px)` }}
            >
              <div className="olr-truck-body">
                <Truck size={28} />
              </div>
              <div className="olr-truck-wheels">
                <em /><em />
              </div>
              {moving && <div className="olr-truck-dust" />}
            </div>
          </div>

          <div className="olr-truck-pct">
            <b>{Math.round(pct)}%</b>
            <small>trip progress</small>
          </div>
        </>
      )}
    </div>
  )
}

export default function TrackingPage() {
  const [devices, setDevices] = useState<TrackingDevice[]>([])
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [error, setError] = useState('')
  const [hint, setHint] = useState('')
  const [saving, setSaving] = useState(false)
  const [busyId, setBusyId] = useState<string | null>(null)
  const [showMap, setShowMap] = useState(true)
  const [tick, setTick] = useState(0)
  const [form, setForm] = useState({
    vehicleNumber: '',
    driverPhone: '',
    driverName: '',
    tripRef: ''
  })
  const mapRef = useRef<HTMLDivElement>(null)
  const mapObj = useRef<LeafletMap | null>(null)
  const layersRef = useRef<Array<{ remove: () => void }>>([])
  const trailRef = useRef<Record<string, Array<[number, number]>>>({})

  const selected = useMemo(
    () => devices.find((d) => d.id === selectedId) ?? devices[0] ?? null,
    [devices, selectedId]
  )

  const moving = selected ? isMovingStatus(selected.status) : false
  const progress = journeyProgress(selected, tick)

  useEffect(() => {
    if (!selected || selected.status === 'OFFLINE' || selected.status === 'WAITING_CONSENT') return
    const id = window.setInterval(() => setTick((t) => t + 1), 700)
    return () => window.clearInterval(id)
  }, [selected?.id, selected?.status])

  const load = async (preferId?: string | null) => {
    try {
      const rows = await fetchTrackingDevices()
      setDevices(rows)
      const next = preferId || selectedId || rows[0]?.id || null
      if (next) setSelectedId(next)
      for (const d of rows) {
        if (!hasMapPoint(d) || d.latitude == null || d.longitude == null) continue
        const prev = trailRef.current[d.id] || []
        const point: [number, number] = [d.latitude, d.longitude]
        const last = prev[prev.length - 1]
        if (!last || last[0] !== point[0] || last[1] !== point[1]) {
          trailRef.current[d.id] = [...prev.slice(-40), point]
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load tracking')
    }
  }

  useEffect(() => {
    void load()
    const timer = window.setInterval(() => void load(selectedId), POLL_MS)
    return () => window.clearInterval(timer)
  }, [])

  useEffect(() => {
    if (!showMap) return
    let cancelled = false
    void (async () => {
      try {
        const L = await loadLeaflet()
        if (cancelled || !mapRef.current) return
        if (!mapObj.current) {
          mapObj.current = L.map(mapRef.current).setView([22.9734, 78.6569], 5)
          L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
            attribution: '&copy; OpenStreetMap'
          }).addTo(mapObj.current)
        }
        window.setTimeout(() => mapObj.current?.invalidateSize?.(), 80)
        layersRef.current.forEach((l) => l.remove())
        layersRef.current = []

        const focus = selected && hasMapPoint(selected)
          ? selected
          : devices.find((d) => hasMapPoint(d)) || null

        if (focus?.latitude != null && focus.longitude != null && mapObj.current) {
          const latlng: [number, number] = [focus.latitude, focus.longitude]
          const trail = trailRef.current[focus.id] || [latlng]
          if (trail.length > 1 && L.polyline) {
            const line = L.polyline(trail, { color: '#e53935', weight: 4, opacity: 0.85 }).addTo(mapObj.current)
            layersRef.current.push(line)
          }
          const marker = L.marker(latlng).addTo(mapObj.current)
          marker.bindPopup(`<b>${focus.vehicleNumber}</b><br/>+91 ${focus.driverPhone || '—'}`)
          layersRef.current.push(marker)
          mapObj.current.setView(latlng, 14)
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Map failed')
      }
    })()
    return () => { cancelled = true }
  }, [devices, selected, showMap])

  useEffect(() => () => {
    mapObj.current?.remove()
    mapObj.current = null
  }, [])

  const onStart = async () => {
    if (!form.vehicleNumber.trim()) {
      setError('Enter vehicle number')
      return
    }
    if (!isValidIndianMobile(form.driverPhone)) {
      setError('Enter valid 10-digit mobile number')
      return
    }
    setSaving(true)
    setError('')
    setShowMap(false)
    try {
      const result = await startSimTracking({
        vehicleNumber: form.vehicleNumber,
        driverPhone: form.driverPhone,
        driverName: form.driverName || undefined,
        tripRef: form.tripRef || undefined
      })
      const created = result.data
      setDevices((old) => [created, ...old.filter((d) => d.id !== created.id)])
      setSelectedId(created.id)
      setTick(0)
      setShowMap(true)
      setForm({ vehicleNumber: '', driverPhone: '', driverName: '', tripRef: '' })
      setHint(result.message || 'Send the WhatsApp / GPS link to the driver. Map updates when they allow location.')
      setError('')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not start tracking')
    } finally {
      setSaving(false)
    }
  }

  const runAction = async (id: string, action: 'refresh' | 'stop') => {
    setBusyId(id)
    setError('')
    try {
      const result = action === 'refresh' ? await refreshSimLocation(id) : await stopSimTracking(id)
      setDevices((old) => old.map((d) => (d.id === id ? result.data : d)))
      setSelectedId(id)
      if (result.message) setHint(result.message)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Action failed')
    } finally {
      setBusyId(null)
    }
  }

  const copyLink = async (url: string | null | undefined) => {
    if (!url) return
    try {
      await navigator.clipboard.writeText(url)
      setHint('Consent link copied — send to the driver’s phone')
    } catch {
      setHint(url)
    }
  }

  return (
    <div className="olr-sim-page">
      <div className="olr-sim-topbar">
        <div className="olr-sim-brand">
          <div className="olr-sim-logo"><Truck size={18} /></div>
          <div>
            <b>SIM Tracking</b>
            <small>Free live GPS from driver phone — map shows where they are</small>
          </div>
        </div>
        <div className="olr-sim-form">
          <input
            value={form.vehicleNumber}
            onChange={(e) => setForm({ ...form, vehicleNumber: e.target.value })}
            placeholder="Vehicle no."
          />
          <NumericInput
            mode="phone"
            value={form.driverPhone}
            onChange={(driverPhone) => setForm({ ...form, driverPhone })}
            placeholder="Mobile no."
          />
          <input
            value={form.driverName}
            onChange={(e) => setForm({ ...form, driverName: e.target.value })}
            placeholder="Driver name"
          />
          <button type="button" className="olr-sim-track-btn" disabled={saving} onClick={() => void onStart()}>
            <Navigation size={15} /> {saving ? 'Please wait…' : 'Track'}
          </button>
        </div>
      </div>

      {error && <div className="olr-sim-error">{error}</div>}
      {hint && !error && <div className="olr-sim-hint">{hint}</div>}

      {devices.length > 0 && (
        <div className="olr-sim-chips">
          {devices.map((d) => (
            <button
              type="button"
              key={d.id}
              className={`olr-sim-chip ${selected?.id === d.id ? 'active' : ''}`}
              onClick={() => { setSelectedId(d.id); setShowMap(true); setTick(0) }}
            >
              <Truck size={13} />
              {d.vehicleNumber}
              <i className={isMovingStatus(d.status) ? 'on' : ''} />
            </button>
          ))}
        </div>
      )}

      <div className="olr-sim-map-stage olr-sim-truck-first">
        <TruckTrackStage device={selected} progress={progress} moving={moving} />

        {selected && (
          <div className="olr-sim-sheet olr-sim-sheet-compact">
            <div className="olr-sim-sheet-handle" />
            <div className="olr-sim-sheet-head">
              <div>
                <b>{selected.vehicleNumber}</b>
                <small>{selected.driverName || 'Driver'} · +91 {selected.driverPhone || '—'}</small>
              </div>
              <span className={`status ${statusClass(selected.status)}`}>{statusLabel(selected.status)}</span>
            </div>
            <div className="olr-sim-sheet-rows">
              <div>
                <MapPin size={14} />
                <div>
                  <small>Live location</small>
                  <b>{locationText(selected)}</b>
                </div>
              </div>
            </div>
            <div className="olr-sim-sheet-meta">Updated {selected.lastUpdate || '—'}</div>

            {(selected.status === 'WAITING_CONSENT' || selected.status === 'LOCATING') && (
              <div className="olr-sim-wait">
                1) Send WhatsApp / copy the GPS link to the driver&apos;s phone<br />
                2) Driver opens link → Allow location → keep page open<br />
                3) This map shows their real position (free)
              </div>
            )}

            <div className="olr-sim-sheet-actions">
              {selected.whatsappLink && selected.consentStatus !== 'REVOKED' && (
                <a className="olr-sim-primary" href={selected.whatsappLink} target="_blank" rel="noreferrer">
                  <Phone size={15} /> Send WhatsApp GPS link
                </a>
              )}
              {selected.consentLink && selected.consentStatus !== 'REVOKED' && (
                <button type="button" className="olr-sim-secondary" onClick={() => void copyLink(selected.consentLink)}>
                  <Copy size={14} /> Copy link
                </button>
              )}
              {selected.consentLink && (
                <a className="olr-sim-secondary" href={selected.consentLink} target="_blank" rel="noreferrer">
                  <ExternalLink size={14} /> Open
                </a>
              )}
              <button type="button" className="olr-sim-secondary" disabled={busyId === selected.id} onClick={() => void runAction(selected.id, 'refresh')}>
                <RefreshCw size={14} /> Refresh
              </button>
              {selected.consentStatus !== 'REVOKED' && (
                <button type="button" className="olr-sim-secondary" disabled={busyId === selected.id} onClick={() => void runAction(selected.id, 'stop')}>
                  <Square size={14} /> Stop
                </button>
              )}
            </div>
            {showMap && <div ref={mapRef} className="olr-sim-map-inline" />}
          </div>
        )}
      </div>
    </div>
  )
}
