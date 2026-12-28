export type HubCity = {
  id: string
  name: string
  state: string
  lat: number
  lng: number
  x: number
  z: number
  role: 'hq' | 'hub' | 'port' | 'depot'
  dockCount: number
}

export type TruckBodyType = 'container32' | 'reefer20' | 'flatbed' | 'tanker' | 'openbody'

export type LiveTripStatus = 'EN_ROUTE' | 'LOADING' | 'UNLOADING' | 'DELAYED' | 'DELIVERED'

export type LiveTruck = {
  id: string
  vehicleNumber: string
  driverName: string
  driverPhone: string
  customer: string
  lrNumber: string
  tripRef: string
  cargo: string
  weightTons: number
  freightInr: number
  originId: string
  destinationId: string
  bodyType: TruckBodyType
  accentColor: string
  cabColor: string
  status: LiveTripStatus
  /** Normalized route progress [0..1] */
  progress: number
  /** Base cruise speed km/h */
  cruiseKmph: number
  /** Current live speed km/h (updated by simulation tick) */
  speedKmph: number
  fuelPct: number
  cargoTempC: number | null
  odometerKm: number
  distanceKm: number
  headingDeg: number
  currentLat: number
  currentLng: number
  nearestHub: string
  etaMinutes: number
  doorOpen?: boolean
}

export type HighwayCorridor = {
  id: string
  code: string
  from: string
  to: string
  waypoints: Array<[number, number]>
}

/** Geographic bounds covering India landmass cleanly in 3D world units */
const MAP_BOUNDS = {
  minLng: 67.5,
  maxLng: 97.5,
  minLat: 7.5,
  maxLat: 35.8,
  worldWidth: 26,
  worldDepth: 26
}

export function latLngToWorld(lat: number, lng: number): [number, number] {
  const nx = (lng - MAP_BOUNDS.minLng) / (MAP_BOUNDS.maxLng - MAP_BOUNDS.minLng)
  const nz = 1 - (lat - MAP_BOUNDS.minLat) / (MAP_BOUNDS.maxLat - MAP_BOUNDS.minLat)
  return [
    (nx - 0.5) * MAP_BOUNDS.worldWidth,
    (nz - 0.5) * MAP_BOUNDS.worldDepth
  ]
}

export function worldToLatLng(x: number, z: number): [number, number] {
  const nx = x / MAP_BOUNDS.worldWidth + 0.5
  const nz = z / MAP_BOUNDS.worldDepth + 0.5
  const lng = MAP_BOUNDS.minLng + nx * (MAP_BOUNDS.maxLng - MAP_BOUNDS.minLng)
  const lat = MAP_BOUNDS.maxLat - nz * (MAP_BOUNDS.maxLat - MAP_BOUNDS.minLat)
  return [lat, lng]
}

/** Simplified, recognizable India coastline polygon (lng, lat) clockwise */
export const INDIA_OUTLINE_LNG_LAT: Array<[number, number]> = [
  [68.2, 23.6], [69.0, 22.9], [69.7, 22.4], [70.2, 21.0], [71.1, 20.7],
  [72.2, 21.6], [72.6, 21.1], [72.8, 19.1], [73.3, 17.0], [74.0, 15.2],
  [74.5, 13.8], [75.3, 11.9], [76.2, 9.9], [77.5, 8.1], [78.4, 8.8],
  [79.8, 10.3], [80.3, 13.1], [80.2, 15.1], [82.3, 16.9], [83.3, 17.7],
  [85.0, 19.3], [86.9, 20.7], [88.3, 21.7], [89.0, 22.2], [88.6, 24.4],
  [89.8, 25.9], [92.1, 25.1], [92.9, 23.0], [93.2, 24.5], [94.8, 25.7],
  [96.1, 27.6], [95.0, 28.9], [92.2, 27.9], [89.7, 26.7], [88.2, 27.6],
  [86.7, 27.0], [84.4, 27.6], [81.6, 28.3], [79.8, 29.8], [78.3, 31.3],
  [76.8, 32.8], [74.7, 34.4], [73.8, 33.4], [74.4, 31.9], [73.7, 30.2],
  [70.9, 27.9], [69.9, 26.8], [69.6, 24.7], [68.2, 23.6]
]

/** Sri Lanka secondary silhouette for realism */
export const SRI_LANKA_OUTLINE_LNG_LAT: Array<[number, number]> = [
  [80.0, 9.8], [81.1, 8.9], [81.8, 7.2], [80.6, 5.95], [79.8, 7.0], [79.7, 8.6], [80.0, 9.8]
]

function makeHub(
  id: string,
  name: string,
  state: string,
  lat: number,
  lng: number,
  role: HubCity['role'],
  dockCount: number
): HubCity {
  const [x, z] = latLngToWorld(lat, lng)
  return { id, name, state, lat, lng, x, z, role, dockCount }
}

export const INDIA_HUBS: HubCity[] = [
  makeHub('ahmedabad', 'Ahmedabad', 'Gujarat', 23.0225, 72.5714, 'hq', 18),
  makeHub('mumbai', 'Mumbai', 'Maharashtra', 19.076, 72.8777, 'port', 24),
  makeHub('surat', 'Surat', 'Gujarat', 21.1702, 72.8311, 'hub', 12),
  makeHub('pune', 'Pune', 'Maharashtra', 18.5204, 73.8567, 'hub', 14),
  makeHub('rajkot', 'Rajkot', 'Gujarat', 22.3039, 70.8022, 'depot', 8),
  makeHub('jaipur', 'Jaipur', 'Rajasthan', 26.9124, 75.7873, 'hub', 12),
  makeHub('delhi', 'Delhi NCR', 'Delhi', 28.6139, 77.209, 'hq', 22),
  makeHub('indore', 'Indore', 'Madhya Pradesh', 22.7196, 75.8577, 'hub', 10),
  makeHub('nagpur', 'Nagpur', 'Maharashtra', 21.1458, 79.0882, 'hub', 16),
  makeHub('hyderabad', 'Hyderabad', 'Telangana', 17.385, 78.4867, 'hub', 16),
  makeHub('bengaluru', 'Bengaluru', 'Karnataka', 12.9716, 77.5946, 'hub', 18),
  makeHub('chennai', 'Chennai', 'Tamil Nadu', 13.0827, 80.2707, 'port', 20),
  makeHub('kolkata', 'Kolkata', 'West Bengal', 22.5726, 88.3639, 'port', 18)
]

export const HUB_BY_ID: Record<string, HubCity> = Object.fromEntries(
  INDIA_HUBS.map((h) => [h.id, h])
)

export function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const rad = (v: number) => (v * Math.PI) / 180
  const dLat = rad(lat2 - lat1)
  const dLng = rad(lng2 - lng1)
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(dLng / 2) ** 2
  return 2 * 6371 * Math.asin(Math.sqrt(a))
}

export function findCityByName(name: string | undefined | null): HubCity | null {
  if (!name) return null
  const q = name.trim().toLowerCase()
  return (
    INDIA_HUBS.find((h) => h.id === q || h.name.toLowerCase().includes(q) || q.includes(h.name.toLowerCase())) ??
    null
  )
}

export function getRoutePoints(originId: string, destinationId: string): Array<[number, number]> {
  const from = HUB_BY_ID[originId] ?? HUB_BY_ID.ahmedabad
  const to = HUB_BY_ID[destinationId] ?? HUB_BY_ID.mumbai
  const mx = (from.x + to.x) * 0.5
  const mz = (from.z + to.z) * 0.5
  // Subtle perpendicular bend so opposing routes don't overlap on one straight line
  const dx = to.x - from.x
  const dz = to.z - from.z
  const len = Math.hypot(dx, dz) || 1
  const curveAmt = Math.min(1.4, len * 0.14)
  const cx = mx - (dz / len) * curveAmt
  const cz = mz + (dx / len) * curveAmt
  return [
    [from.x, from.z],
    [cx, cz],
    [to.x, to.z]
  ]
}

export function sampleQuadCurve(
  p0: [number, number],
  p1: [number, number],
  p2: [number, number],
  t: number
): { x: number; z: number; dx: number; dz: number } {
  const ct = Math.max(0, Math.min(1, t))
  const mt = 1 - ct
  const x = mt * mt * p0[0] + 2 * mt * ct * p1[0] + ct * ct * p2[0]
  const z = mt * mt * p0[1] + 2 * mt * ct * p1[1] + ct * ct * p2[1]
  const dx = 2 * mt * (p1[0] - p0[0]) + 2 * ct * (p2[0] - p1[0])
  const dz = 2 * mt * (p1[1] - p0[1]) + 2 * ct * (p2[1] - p1[1])
  return { x, z, dx, dz }
}

export const HIGHWAY_CORRIDORS: HighwayCorridor[] = [
  { id: 'nh48-w', code: 'NH-48', from: 'ahmedabad', to: 'mumbai', waypoints: getRoutePoints('ahmedabad', 'mumbai') },
  { id: 'nh48-nw', code: 'NH-48', from: 'delhi', to: 'jaipur', waypoints: getRoutePoints('delhi', 'jaipur') },
  { id: 'nh48-gj', code: 'NH-48', from: 'jaipur', to: 'ahmedabad', waypoints: getRoutePoints('jaipur', 'ahmedabad') },
  { id: 'nh48-mh', code: 'NH-48', from: 'surat', to: 'pune', waypoints: getRoutePoints('surat', 'pune') },
  { id: 'nh27-gj', code: 'NH-27', from: 'rajkot', to: 'ahmedabad', waypoints: getRoutePoints('rajkot', 'ahmedabad') },
  { id: 'nh48-s', code: 'NH-48', from: 'pune', to: 'bengaluru', waypoints: getRoutePoints('pune', 'bengaluru') },
  { id: 'nh44-s', code: 'NH-44', from: 'hyderabad', to: 'bengaluru', waypoints: getRoutePoints('hyderabad', 'bengaluru') },
  { id: 'nh44-c', code: 'NH-44', from: 'nagpur', to: 'hyderabad', waypoints: getRoutePoints('nagpur', 'hyderabad') },
  { id: 'nh44-n', code: 'NH-44', from: 'delhi', to: 'nagpur', waypoints: getRoutePoints('delhi', 'nagpur') },
  { id: 'nh52-mp', code: 'NH-52', from: 'indore', to: 'mumbai', waypoints: getRoutePoints('indore', 'mumbai') },
  { id: 'nh48-sc', code: 'NH-48', from: 'bengaluru', to: 'chennai', waypoints: getRoutePoints('bengaluru', 'chennai') },
  { id: 'nh19-e', code: 'NH-19', from: 'delhi', to: 'kolkata', waypoints: getRoutePoints('delhi', 'kolkata') },
  { id: 'nh16-e', code: 'NH-16', from: 'kolkata', to: 'chennai', waypoints: getRoutePoints('kolkata', 'chennai') },
  { id: 'nh53-c', code: 'NH-53', from: 'mumbai', to: 'nagpur', waypoints: getRoutePoints('mumbai', 'nagpur') }
]

function hydrateCoords(truck: LiveTruck): LiveTruck {
  const [p0, p1, p2] = getRoutePoints(truck.originId, truck.destinationId)
  const { x, z, dx, dz } = sampleQuadCurve(p0, p1, p2, truck.progress)
  const [lat, lng] = worldToLatLng(x, z)
  const headingDeg = ((Math.atan2(dx, -dz) * 180) / Math.PI + 360) % 360
  let nearestHub = INDIA_HUBS[0].name
  let best = Infinity
  for (const h of INDIA_HUBS) {
    const d = Math.hypot(h.x - x, h.z - z)
    if (d < best) {
      best = d
      nearestHub = h.name
    }
  }
  const remainingKm = Math.max(0, truck.distanceKm * (1 - truck.progress))
  const effSpeed = Math.max(18, truck.speedKmph || truck.cruiseKmph)
  const etaMinutes = Math.round((remainingKm / effSpeed) * 60)
  return {
    ...truck,
    currentLat: lat,
    currentLng: lng,
    headingDeg,
    nearestHub,
    etaMinutes
  }
}

export function createInitialFleet(): LiveTruck[] {
  const seeds: Array<Omit<LiveTruck, 'currentLat' | 'currentLng' | 'headingDeg' | 'nearestHub' | 'etaMinutes' | 'distanceKm'>> = [
    {
      id: 'trk-1048',
      vehicleNumber: 'GJ-01-AQ-4821',
      driverName: 'Ramesh Patel',
      driverPhone: '9876543210',
      customer: 'Arctic Foods Pvt Ltd',
      lrNumber: 'LR-10482',
      tripRef: 'TRP-1048',
      cargo: 'Chilled Dairy & Frozen Foods',
      weightTons: 16.4,
      freightInr: 48500,
      originId: 'ahmedabad',
      destinationId: 'mumbai',
      bodyType: 'reefer20',
      accentColor: '#0ea5e9',
      cabColor: '#ffffff',
      status: 'EN_ROUTE',
      progress: 0.42,
      cruiseKmph: 68,
      speedKmph: 68,
      fuelPct: 76,
      cargoTempC: -18.2,
      odometerKm: 142860
    },
    {
      id: 'trk-1047',
      vehicleNumber: 'GJ-05-BX-1189',
      driverName: 'Mahesh Yadav',
      driverPhone: '9898112233',
      customer: 'Nexus Industries',
      lrNumber: 'LR-10479',
      tripRef: 'TRP-1047',
      cargo: 'Textiles & Garment Rolls',
      weightTons: 19.2,
      freightInr: 36200,
      originId: 'surat',
      destinationId: 'pune',
      bodyType: 'container32',
      accentColor: '#2563eb',
      cabColor: '#f8fafc',
      status: 'EN_ROUTE',
      progress: 0.24,
      cruiseKmph: 64,
      speedKmph: 61,
      fuelPct: 84,
      cargoTempC: null,
      odometerKm: 98410
    },
    {
      id: 'trk-1046',
      vehicleNumber: 'RJ-14-CD-7724',
      driverName: 'Vikram Singh',
      driverPhone: '9414223344',
      customer: 'Metro Retail India',
      lrNumber: 'LR-10471',
      tripRef: 'TRP-1046',
      cargo: 'FMCG Cartons & Consumer Goods',
      weightTons: 21.0,
      freightInr: 62800,
      originId: 'rajkot',
      destinationId: 'jaipur',
      bodyType: 'container32',
      accentColor: '#f59e0b',
      cabColor: '#1e293b',
      status: 'EN_ROUTE',
      progress: 0.61,
      cruiseKmph: 72,
      speedKmph: 71,
      fuelPct: 58,
      cargoTempC: null,
      odometerKm: 205120
    },
    {
      id: 'trk-1045',
      vehicleNumber: 'DL-01-HG-9034',
      driverName: 'Sandeep Kumar',
      driverPhone: '9811556677',
      customer: 'Bharat Electronics',
      lrNumber: 'LR-10465',
      tripRef: 'TRP-1045',
      cargo: 'Solar Inverters & Battery Racks',
      weightTons: 14.8,
      freightInr: 89400,
      originId: 'delhi',
      destinationId: 'mumbai',
      bodyType: 'container32',
      accentColor: '#10b981',
      cabColor: '#f1f5f9',
      status: 'EN_ROUTE',
      progress: 0.55,
      cruiseKmph: 74,
      speedKmph: 74,
      fuelPct: 63,
      cargoTempC: null,
      odometerKm: 176540
    },
    {
      id: 'trk-1044',
      vehicleNumber: 'KA-01-MN-3302',
      driverName: 'Prakash Reddy',
      driverPhone: '9900445566',
      customer: 'Deccan Pharma',
      lrNumber: 'LR-10460',
      tripRef: 'TRP-1044',
      cargo: 'Temperature-Controlled Vaccines',
      weightTons: 11.2,
      freightInr: 42000,
      originId: 'hyderabad',
      destinationId: 'bengaluru',
      bodyType: 'reefer20',
      accentColor: '#06b6d4',
      cabColor: '#ffffff',
      status: 'EN_ROUTE',
      progress: 0.34,
      cruiseKmph: 70,
      speedKmph: 69,
      fuelPct: 81,
      cargoTempC: 4.1,
      odometerKm: 82190
    },
    {
      id: 'trk-1043',
      vehicleNumber: 'TN-09-TR-6615',
      driverName: 'Karthik Rajan',
      driverPhone: '9840778899',
      customer: 'Kaveri Auto Components',
      lrNumber: 'LR-10452',
      tripRef: 'TRP-1043',
      cargo: 'Stamped Steel Chassis Frames',
      weightTons: 24.5,
      freightInr: 54900,
      originId: 'chennai',
      destinationId: 'bengaluru',
      bodyType: 'flatbed',
      accentColor: '#ef4444',
      cabColor: '#991b1b',
      status: 'DELAYED',
      progress: 0.72,
      cruiseKmph: 56,
      speedKmph: 31,
      fuelPct: 49,
      cargoTempC: null,
      odometerKm: 231080
    },
    {
      id: 'trk-1042',
      vehicleNumber: 'MH-12-PQ-5541',
      driverName: 'Ajay Sharma',
      driverPhone: '9765112299',
      customer: 'Eastern Polymers',
      lrNumber: 'LR-10448',
      tripRef: 'TRP-1042',
      cargo: 'Industrial Resin Drums',
      weightTons: 22.0,
      freightInr: 96000,
      originId: 'delhi',
      destinationId: 'kolkata',
      bodyType: 'tanker',
      accentColor: '#8b5cf6',
      cabColor: '#e2e8f0',
      status: 'EN_ROUTE',
      progress: 0.48,
      cruiseKmph: 65,
      speedKmph: 66,
      fuelPct: 71,
      cargoTempC: null,
      odometerKm: 158430
    },
    {
      id: 'trk-1041',
      vehicleNumber: 'MP-09-GH-2048',
      driverName: 'Deepak Verma',
      driverPhone: '9826334455',
      customer: 'Central Agro Traders',
      lrNumber: 'LR-10440',
      tripRef: 'TRP-1041',
      cargo: 'Soybean Meal Sacks',
      weightTons: 18.6,
      freightInr: 51200,
      originId: 'indore',
      destinationId: 'nagpur',
      bodyType: 'openbody',
      accentColor: '#14b8a6',
      cabColor: '#0f172a',
      status: 'LOADING',
      progress: 0.08,
      cruiseKmph: 60,
      speedKmph: 0,
      fuelPct: 92,
      cargoTempC: null,
      odometerKm: 64920
    }
  ]

  return seeds.map((s) => {
    const o = HUB_BY_ID[s.originId]
    const d = HUB_BY_ID[s.destinationId]
    const distanceKm = Math.round(haversineKm(o.lat, o.lng, d.lat, d.lng) * 1.24)
    return hydrateCoords({
      ...s,
      distanceKm,
      currentLat: o.lat,
      currentLng: o.lng,
      headingDeg: 0,
      nearestHub: o.name,
      etaMinutes: 0
    })
  })
}

export function stepFleetSimulation(fleet: LiveTruck[], dtSeconds: number, simSpeed: number): LiveTruck[] {
  const scaled = dtSeconds * simSpeed
  return fleet.map((truck) => {
    if (truck.status === 'LOADING' || truck.status === 'UNLOADING') {
      // Periodically depart loading docks so the world stays alive
      const nextP = truck.progress + scaled * 0.0012
      if (nextP > 0.1) {
        return hydrateCoords({ ...truck, status: 'EN_ROUTE', speedKmph: truck.cruiseKmph * 0.85, progress: nextP })
      }
      return truck
    }
    const factor = truck.status === 'DELAYED' ? 0.48 : 1
    // Visual route progress rate tuned so motion is clearly palpable at 1x
    const deltaP = (scaled * (truck.cruiseKmph / 68) * 0.011 * factor)
    let nextP = truck.progress + deltaP
    let originId = truck.originId
    let destinationId = truck.destinationId
    let fuelPct = truck.fuelPct - deltaP * 14
    let status = truck.status

    if (nextP >= 1) {
      // Seamless return leg once cargo arrives so live fleet runs continuously
      nextP = 0
      originId = truck.destinationId
      destinationId = truck.originId
      fuelPct = 94
      status = 'EN_ROUTE'
    }

    const jitter = Math.sin(performance.now() * 0.0015 + truck.odometerKm) * 2.4
    const nextSpeed = Math.max(12, Math.round(truck.cruiseKmph * factor + jitter))
    const nextOdo = truck.odometerKm + (nextSpeed * scaled) / 40
    const nextTemp =
      truck.cargoTempC != null
        ? Number((truck.cargoTempC + Math.sin(performance.now() * 0.0008 + truck.weightTons) * 0.02).toFixed(1))
        : null

    return hydrateCoords({
      ...truck,
      originId,
      destinationId,
      progress: nextP,
      speedKmph: nextSpeed,
      fuelPct: Math.max(18, Math.min(100, fuelPct)),
      odometerKm: nextOdo,
      cargoTempC: nextTemp,
      status
    })
  })
}

export function createLiveTruckFromInput(input: {
  vehicleNumber: string
  driverName?: string
  driverPhone?: string
  customer?: string
  originCity?: string
  destinationCity?: string
  tripRef?: string
  freightInr?: number
  bodyType?: TruckBodyType
}): LiveTruck {
  const origin = findCityByName(input.originCity) ?? HUB_BY_ID.ahmedabad
  let destination = findCityByName(input.destinationCity) ?? HUB_BY_ID.mumbai
  if (destination.id === origin.id) {
    destination = origin.id === 'mumbai' ? HUB_BY_ID.ahmedabad : HUB_BY_ID.mumbai
  }
  const distanceKm = Math.round(haversineKm(origin.lat, origin.lng, destination.lat, destination.lng) * 1.24)
  const palette = ['#2563eb', '#0ea5e9', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6']
  const accentColor = palette[Math.floor(Math.random() * palette.length)]
  const id = `trk-${Date.now().toString().slice(-6)}`
  return hydrateCoords({
    id,
    vehicleNumber: input.vehicleNumber.trim().toUpperCase() || 'GJ-01-TW-2026',
    driverName: input.driverName?.trim() || 'Live Driver',
    driverPhone: input.driverPhone?.trim() || '9876543210',
    customer: input.customer?.trim() || 'One Vision Client',
    lrNumber: `LR-${Date.now().toString().slice(-5)}`,
    tripRef: input.tripRef?.trim() || `TRP-${Date.now().toString().slice(-4)}`,
    cargo: 'Commercial Freight Load',
    weightTons: 17.5,
    freightInr: Number(input.freightInr) || 46000,
    originId: origin.id,
    destinationId: destination.id,
    bodyType: input.bodyType ?? 'container32',
    accentColor,
    cabColor: '#f8fafc',
    status: 'EN_ROUTE',
    progress: 0.05,
    cruiseKmph: 68,
    speedKmph: 64,
    fuelPct: 95,
    cargoTempC: input.bodyType === 'reefer20' ? -16.0 : null,
    odometerKm: 51240,
    distanceKm,
    currentLat: origin.lat,
    currentLng: origin.lng,
    headingDeg: 0,
    nearestHub: origin.name,
    etaMinutes: Math.round((distanceKm / 64) * 60)
  })
}

const FLEET_STORE_KEY = 'transportos-demo:live-fleet-v1'

export function loadSavedCustomTrucks(): LiveTruck[] {
  try {
    const raw = localStorage.getItem(FLEET_STORE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw) as LiveTruck[]
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

export function saveCustomTruck(truck: LiveTruck) {
  try {
    const existing = loadSavedCustomTrucks().filter((t) => t.vehicleNumber !== truck.vehicleNumber)
    localStorage.setItem(FLEET_STORE_KEY, JSON.stringify([truck, ...existing].slice(0, 12)))
  } catch {
    /* ignore storage quota */
  }
}

export function formatEta(minutes: number): string {
  if (minutes <= 0) return 'Arriving'
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  if (h <= 0) return `${m}m`
  return `${h}h ${m}m`
}

export function formatInr(amount: number): string {
  return `₹${Math.round(amount).toLocaleString('en-IN')}`
}
