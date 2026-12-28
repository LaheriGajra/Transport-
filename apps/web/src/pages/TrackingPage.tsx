import { useEffect, useMemo, useRef, useState } from 'react'
import { Copy, ExternalLink, Map, MapPin, Navigation, Phone, RefreshCw, Square, Truck } from 'lucide-react'
import NumericInput from '../components/NumericInput'
import HighwayChase3D from '../components/three/HighwayChase3D'
import {
  HUB_BY_ID,
  createInitialFleet,
  createLiveTruckFromInput,
  type LiveTruck
} from '../lib/liveFleet'
import {
  fetchMapTileConfig,
  fetchTrackingDevices,
  refreshSimLocation,
  startSimTracking,
  stopSimTracking,
  type MapTileConfig,
  type TrackingDevice
} from '../api'
import { isValidIndianMobile } from '../lib/validation'

declare global {
  interface Window {
    L?: {
      map: (el: HTMLElement, opts?: object) => LeafletMap
      tileLayer: (url: string, opts?: object) => { addTo: (map: LeafletMap) => void }
      marker: (latlng: [number, number], opts?: object) => LeafletMarker
      polyline: (latlngs: Array<[number, number]>, opts?: object) => { addTo: (map: LeafletMap) => { remove: () => void }; remove: () => void }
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
  setIcon?: (icon: unknown) => void
}

const POLL_MS = 15_000
const LIVE_SPEED_KMPH = 3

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
      existing.addEventListener('load', () => (window.L ? resolve(window.L) : reject(new Error('Leaflet failed'))))
      return
    }
    const script = document.createElement('script')
    script.id = 'leaflet-js'
    script.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js'
    script.onload = () => (window.L ? resolve(window.L) : reject(new Error('Leaflet failed')))
    script.onerror = () => reject(new Error('Could not load map library'))
    document.body.appendChild(script)
  })
}

function statusLabel(status: string) {
  if (status === 'WAITING_CONSENT') return 'Send GPS link'
  if (status === 'LOCATING') return 'Waiting for GPS…'
  if (status === 'LIVE') return 'Live GPS'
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
  if (d.status === 'WAITING_CONSENT') return 'Send consent link to the driver'
  if (d.status === 'LOCATING') return 'Driver approved — waiting for phone GPS'
  if (hasMapPoint(d)) {
    if (d.location && !/^-?\d+\.\d+,\s*-?\d+\.\d+$/.test(d.location) && !d.location.startsWith('Live GPS')) {
      return d.location
    }
    return d.location || `${d.latitude!.toFixed(5)}, ${d.longitude!.toFixed(5)}`
  }
  return 'No live location yet'
}

function coordsText(d: TrackingDevice) {
  if (!hasMapPoint(d)) return null
  return `${d.latitude!.toFixed(5)}, ${d.longitude!.toFixed(5)}`
}

/** Rolling wheels when live tracking is on; "driving" when GPS speed says so. */
function isLiveTracking(d: TrackingDevice | null) {
  return Boolean(d && hasMapPoint(d) && (d.status === 'LIVE' || d.status === 'STALE'))
}

function isDriving(d: TrackingDevice | null) {
  if (!isLiveTracking(d)) return false
  return (d!.speedKmph ?? 0) >= LIVE_SPEED_KMPH
}

function haversineKm(a: [number, number], b: [number, number]) {
  const toRad = (n: number) => (n * Math.PI) / 180
  const dLat = toRad(b[0] - a[0])
  const dLng = toRad(b[1] - a[1])
  const lat1 = toRad(a[0])
  const lat2 = toRad(b[0])
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2
  return 2 * 6371 * Math.asin(Math.sqrt(h))
}

/** Progress from real GPS trail distance — not a random sine wave. */
function journeyProgress(d: TrackingDevice | null, trail: Array<[number, number]>) {
  if (!d) return 0
  if (d.status === 'WAITING_CONSENT') return 8
  if (d.status === 'LOCATING') return 18
  if (d.status === 'OFFLINE' && !hasMapPoint(d)) return 0
  if (!hasMapPoint(d)) return 12

  let km = 0
  for (let i = 1; i < trail.length; i += 1) km += haversineKm(trail[i - 1], trail[i])
  // Start at 35% once we have a live fix; advance with real kilometres driven
  return Math.max(35, Math.min(92, 35 + km * 6))
}

function truckIconHtml(driving: boolean, live: boolean, heading: number | null | undefined) {
  const rot = heading != null && heading >= 0 ? heading : 0
  return `
    <div class="olr-map-truck${driving ? ' moving' : ''}${live ? ' live' : ''}" style="transform: rotate(${rot}deg)">
      <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
        <path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2"/>
        <path d="M15 18H9"/>
        <path d="M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.624l-3.48-4.35A1 1 0 0 0 17.52 8H14"/>
        <circle cx="17" cy="18" r="2"/><circle cx="7" cy="18" r="2"/>
      </svg>
    </div>`
}

function TruckTrackStage({
  device,
  progress,
  live,
  driving
}: {
  device: TrackingDevice | null
  progress: number
  live: boolean
  driving: boolean
}) {
  const pct = Math.max(0, Math.min(100, progress))
  const vehicle = device?.vehicleNumber || '—'

  return (
    <div className={`olr-truck-stage${live ? ' is-moving' : ''}${device ? ' has-device' : ''}`}>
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
            <span className={`olr-truck-live ${live ? 'on' : ''}`}>
              <i /> {driving ? 'Moving' : live ? 'Live' : statusLabel(device.status)}
            </span>
            <b>{vehicle}</b>
          </div>

          <div className="olr-truck-route">
            <span>Start</span>
            <span>{live ? (device.location?.split(',')[0] || 'On map') : 'Waiting…'}</span>
          </div>

          <div className="olr-truck-track">
            <div className="olr-truck-bar">
              <i style={{ width: `${pct}%` }} />
            </div>
            <div
              className={`olr-truck-marker${live ? ' rolling' : ''}${driving ? ' driving' : ''}`}
              style={{ left: `calc(${pct}% - 28px)` }}
            >
              <div className="olr-truck-body">
                <Truck size={28} />
              </div>
              <div className="olr-truck-wheels">
                <em /><em />
              </div>
              {driving && <div className="olr-truck-dust" />}
            </div>
          </div>

          <div className="olr-truck-pct">
            <b>{Math.round(pct)}%</b>
            <small>{live ? 'distance on live trail' : 'trip progress'}</small>
          </div>
        </>
      )}
    </div>
  )
}

export default function TrackingPage({
  fleet,
  selectedTruckId,
  onSelectTruck,
  onTrackVehicle
}: {
  fleet?: LiveTruck[]
  selectedTruckId?: string | null
  onSelectTruck?: (id: string) => void
  onTrackVehicle?: (truck: LiveTruck) => void
} = {}) {
  const [devices, setDevices] = useState<TrackingDevice[]>([])
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [viewMode, setViewMode] = useState<'3d' | 'split' | 'map'>('3d')
  const [fallbackFleet] = useState<LiveTruck[]>(() => createInitialFleet())
  const activeFleet = fleet && fleet.length ? fleet : fallbackFleet
  const [localTruckId, setLocalTruckId] = useState<string>(activeFleet[0]?.id ?? '')
  const activeTruckId = selectedTruckId ?? localTruckId
  const activeTruck = useMemo(
    () => activeFleet.find((t) => t.id === activeTruckId) ?? activeFleet[0],
    [activeFleet, activeTruckId]
  )
  const selectTruck = (id: string) => {
    setLocalTruckId(id)
    onSelectTruck?.(id)
  }
  const [error, setError] = useState('')
  const [hint, setHint] = useState('')
  const [saving, setSaving] = useState(false)
  const [busyId, setBusyId] = useState<string | null>(null)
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
  const tileConfigRef = useRef<MapTileConfig | null>(null)

  const selected = useMemo(
    () => devices.find((d) => d.id === selectedId) ?? devices[0] ?? null,
    [devices, selectedId]
  )

  const live = isLiveTracking(selected)
  const driving = isDriving(selected)
  const trail = selected ? trailRef.current[selected.id] || [] : []
  const progress = journeyProgress(selected, trail)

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
        if (!last || Math.abs(last[0] - point[0]) > 0.00001 || Math.abs(last[1] - point[1]) > 0.00001) {
          trailRef.current[d.id] = [...prev.slice(-80), point]
        } else if (!prev.length) {
          trailRef.current[d.id] = [point]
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
    let cancelled = false
    void (async () => {
      try {
        const L = await loadLeaflet()
        if (cancelled || !mapRef.current) return

        if (!tileConfigRef.current) {
          try {
            tileConfigRef.current = await fetchMapTileConfig()
          } catch {
            tileConfigRef.current = {
              provider: 'esri',
              url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}',
              attribution: 'Tiles &copy; Esri',
              maxZoom: 19,
              apiKeyConfigured: false
            }
          }
        }

        if (!mapObj.current) {
          mapObj.current = L.map(mapRef.current, { zoomControl: true }).setView([22.9734, 78.6569], 5)
          const tiles = tileConfigRef.current
          L.tileLayer(tiles.url, {
            attribution: tiles.attribution,
            maxZoom: tiles.maxZoom,
            ...(tiles.subdomains ? { subdomains: tiles.subdomains } : {})
          }).addTo(mapObj.current)
        }

        window.setTimeout(() => mapObj.current?.invalidateSize?.(), 120)
        layersRef.current.forEach((l) => l.remove())
        layersRef.current = []

        const focus = selected && hasMapPoint(selected)
          ? selected
          : devices.find((d) => hasMapPoint(d)) || null

        if (!focus?.latitude || focus.longitude == null || !mapObj.current) {
          mapObj.current.setView([22.9734, 78.6569], 5)
          return
        }

        const latlng: [number, number] = [focus.latitude, focus.longitude]
        const path = trailRef.current[focus.id] || [latlng]

        if (path.length > 1 && L.polyline) {
          const line = L.polyline(path, { color: '#e53935', weight: 4, opacity: 0.85 }).addTo(mapObj.current)
          layersRef.current.push(line)
        }

        const icon = L.divIcon
          ? L.divIcon({
              className: 'olr-map-truck-wrap',
              html: truckIconHtml(isDriving(focus), isLiveTracking(focus), focus.heading),
              iconSize: [40, 40],
              iconAnchor: [20, 20]
            })
          : undefined

        const marker = L.marker(latlng, icon ? { icon } : undefined).addTo(mapObj.current)
        const place = focus.location && !focus.location.startsWith('Live GPS')
          ? focus.location
          : `${focus.latitude.toFixed(5)}, ${focus.longitude.toFixed(5)}`
        marker.bindPopup(
          `<b>${focus.vehicleNumber}</b><br/>${place}<br/>` +
            `<small>${focus.latitude.toFixed(5)}, ${focus.longitude.toFixed(5)}</small>` +
            (focus.speedKmph != null ? `<br/>${focus.speedKmph.toFixed(0)} km/h` : '')
        )
        layersRef.current.push(marker)
        mapObj.current.setView(latlng, 15)
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Map failed')
      }
    })()
    return () => {
      cancelled = true
    }
  }, [devices, selected, viewMode])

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
      const spawned = createLiveTruckFromInput({
        vehicleNumber: form.vehicleNumber,
        driverName: form.driverName || undefined,
        driverPhone: form.driverPhone,
        tripRef: form.tripRef || undefined,
        originCity: 'ahmedabad',
        destinationCity: 'mumbai'
      })
      onTrackVehicle?.(spawned)
      selectTruck(spawned.id)
      setForm({ vehicleNumber: '', driverPhone: '', driverName: '', tripRef: '' })
      setHint(result.message || 'Live 3D highway tracking active — send the GPS link to switch to phone coordinates.')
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
            <b>Live Tracking</b>
            <small>Animated truck + real GPS map pin</small>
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

      {activeFleet.length > 0 && (
        <div className="olr-sim-chips">
          {activeFleet.map((t) => (
            <button
              type="button"
              key={t.id}
              className={`olr-sim-chip ${activeTruck?.id === t.id ? 'active' : ''}`}
              onClick={() => selectTruck(t.id)}
            >
              <Truck size={13} />
              {t.vehicleNumber}
              <i className={t.speedKmph > 0 ? 'on' : ''} />
            </button>
          ))}
          <div className="tw3d-mode-toggle">
            <button type="button" className={viewMode === '3d' ? 'on' : ''} onClick={() => setViewMode('3d')}>
              <Truck size={13} /> 3D Highway
            </button>
            <button type="button" className={viewMode === 'split' ? 'on' : ''} onClick={() => setViewMode('split')}>
              Split Live
            </button>
            <button type="button" className={viewMode === 'map' ? 'on' : ''} onClick={() => setViewMode('map')}>
              <Map size={13} /> 2D GPS Map
            </button>
          </div>
        </div>
      )}

      <div className={`olr-sim-map-stage olr-sim-truck-first view-${viewMode}`}>
        {viewMode !== 'map' && activeTruck ? (
          <HighwayChase3D
            truck={activeTruck}
            height={viewMode === '3d' ? 470 : 380}
            isMoving={activeTruck.speedKmph > 0}
          />
        ) : (
          <TruckTrackStage device={selected} progress={progress} live={live} driving={driving} />
        )}

        <div className="olr-live-map-wrap" style={{ display: viewMode === '3d' ? 'none' : undefined }}>
          <div ref={mapRef} className="olr-sim-map-inline olr-live-map" />
          {selected && !hasMapPoint(selected) && (
            <div className="olr-sim-empty olr-sim-empty-inline">
              {selected.status === 'WAITING_CONSENT' || selected.status === 'LOCATING'
                ? 'Waiting for driver GPS — send the link below'
                : 'Showing live 3D simulation until phone GPS connects'}
            </div>
          )}
        </div>

        {activeTruck && (
          <div className="olr-sim-sheet olr-sim-sheet-compact">
            <div className="olr-sim-sheet-handle" />
            <div className="olr-sim-sheet-head">
              <div>
                <b>{selected?.vehicleNumber ?? activeTruck.vehicleNumber}</b>
                <small>
                  {selected?.driverName ?? activeTruck.driverName} · +91 {selected?.driverPhone ?? activeTruck.driverPhone}
                </small>
              </div>
              <span className={`status ${selected ? statusClass(selected.status) : 'in-transit'}`}>
                {selected ? (driving ? 'Moving' : statusLabel(selected.status)) : `${activeTruck.speedKmph} km/h · Live`}
              </span>
            </div>
            <div className="olr-sim-sheet-rows">
              <div>
                <MapPin size={14} />
                <div>
                  <small>Route & Location</small>
                  <b>
                    {HUB_BY_ID[activeTruck.originId]?.name} → {HUB_BY_ID[activeTruck.destinationId]?.name} (near {activeTruck.nearestHub})
                  </b>
                  <small style={{ textTransform: 'none', letterSpacing: 0, marginTop: 4 }}>
                    {activeTruck.currentLat.toFixed(5)}, {activeTruck.currentLng.toFixed(5)}
                  </small>
                </div>
              </div>
              <div>
                <Navigation size={14} />
                <div>
                  <small>Speed / heading / ETA</small>
                  <b>
                    {activeTruck.speedKmph} km/h · {Math.round(activeTruck.headingDeg)}° · {Math.round(activeTruck.progress * 100)}% complete
                  </b>
                </div>
              </div>
            </div>
            <div className="olr-sim-sheet-meta">
              {selected ? `Updated ${selected.lastUpdate || 'live now'}` : `LR ${activeTruck.lrNumber} · ${activeTruck.customer}`}
            </div>

            {selected && (selected.status === 'WAITING_CONSENT' || selected.status === 'LOCATING') && (
              <div className="olr-sim-wait">
                1) Send WhatsApp / copy the GPS link<br />
                2) Driver opens link → Allow location → keep page open<br />
                3) Truck rolls live and map pin follows real GPS
              </div>
            )}

            {selected && (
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
            )}
          </div>
        )}
      </div>
    </div>
  )
}
