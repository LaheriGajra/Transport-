/**
 * E-way bill lookup for bilty auto-fill.
 *
 * Government NIC / GSP APIs are NOT free — you need a paid ASP/GSP
 * (MasterGST, Cleartax, Adequare, etc.) with GSTIN credentials.
 *
 * Default: mock mode returns deterministic demo data so the desk works offline.
 * Live: set EWAY_BILL_PROVIDER + EWAY_BILL_API_KEY, then wire the vendor HTTP client.
 */

export type EwayBillDetails = {
  ewbNo: string
  consignor: string
  consignee: string
  origin: string
  destination: string
  goodsDesc: string
  packages: string
  weight: string
  truck: string
  transporter: string
  validUpto: string | null
  simulated: boolean
  source: string
}

export type EwayBillProvider = {
  name: string
  mode: 'mock' | 'live'
  configured: boolean
  free: boolean
  lookup: (ewbNo: string) => Promise<EwayBillDetails>
}

function digitsOnly(value: string) {
  return value.replace(/\D/g, '')
}

export function normalizeEwbNo(value: string) {
  return digitsOnly(value).slice(0, 12)
}

export function isValidEwbNo(value: string) {
  return /^\d{12}$/.test(normalizeEwbNo(value))
}

function hashSeed(ewbNo: string) {
  let h = 0
  for (let i = 0; i < ewbNo.length; i += 1) h = (h * 31 + ewbNo.charCodeAt(i)) >>> 0
  return h
}

const ORIGINS = ['Ahmedabad', 'Surat', 'Rajkot', 'Vadodara', 'Indore', 'Jaipur', 'Pune', 'Nagpur']
const DESTINATIONS = ['Mumbai', 'Delhi', 'Bengaluru', 'Hyderabad', 'Chennai', 'Kolkata', 'Lucknow', 'Bhopal']
const GOODS = ['Cotton bales', 'Steel coils', 'FMCG cartons', 'Ceramic tiles', 'Auto parts', 'Plastic granules']
const TRANSPORTERS = ['One Vision Logistics', 'Highway Cargo', 'Western Freight', 'TransWeb Fleet']

const mockProvider: EwayBillProvider = {
  name: 'Mock e-way (demo — free)',
  mode: 'mock',
  configured: true,
  free: true,
  async lookup(raw) {
    const ewbNo = normalizeEwbNo(raw)
    if (!isValidEwbNo(ewbNo)) throw new Error('Enter a valid 12-digit e-way bill number')
    const seed = hashSeed(ewbNo)
    const origin = ORIGINS[seed % ORIGINS.length]
    const destination = DESTINATIONS[(seed >> 3) % DESTINATIONS.length]
    const goodsDesc = GOODS[(seed >> 5) % GOODS.length]
    const packages = String(10 + (seed % 90))
    const weight = `${(8 + (seed % 20)).toFixed(1)} MT`
    const truckState = ['GJ', 'MH', 'RJ', 'MP'][seed % 4]
    const truck = `${truckState}-${10 + (seed % 40)}-${String.fromCharCode(65 + (seed % 26))}-${1000 + (seed % 9000)}`
    const valid = new Date()
    valid.setDate(valid.getDate() + 3)
    return {
      ewbNo,
      consignor: `Demo Consignor ${(seed % 90) + 10}`,
      consignee: `Demo Consignee ${(seed % 70) + 10}`,
      origin,
      destination,
      goodsDesc,
      packages,
      weight,
      truck,
      transporter: TRANSPORTERS[seed % TRANSPORTERS.length],
      validUpto: valid.toISOString().slice(0, 10),
      simulated: true,
      source: 'mock'
    }
  }
}

const livePendingProvider: EwayBillProvider = {
  name: 'Live e-way GSP (keys present — wire vendor client)',
  mode: 'live',
  configured: true,
  free: false,
  async lookup(raw) {
    const ewbNo = normalizeEwbNo(raw)
    if (!isValidEwbNo(ewbNo)) throw new Error('Enter a valid 12-digit e-way bill number')
    // TODO: POST/GET vendor GetEwayBill / GetEWBDetails with GSTIN + API key
    throw new Error(
      'E-way GSP client not wired yet. Government/NIC access is paid via a GSP. Add vendor API docs + sandbox URL to finish live lookup.'
    )
  }
}

export function getEwayBillProvider(): EwayBillProvider {
  const mode = (process.env.EWAY_BILL_PROVIDER || 'mock').toLowerCase()
  const key = (process.env.EWAY_BILL_API_KEY || '').trim()
  if ((mode === 'live' || mode === 'gsp' || mode === 'mastergst' || mode === 'cleartax') && key) {
    return livePendingProvider
  }
  return mockProvider
}

export function ewayGatewayPayload() {
  const provider = getEwayBillProvider()
  return {
    provider: provider.name,
    mode: provider.mode,
    configured: provider.configured,
    free: provider.free,
    note:
      provider.mode === 'mock'
        ? 'Demo auto-fill is free. Real government e-way data needs a paid GSP API key.'
        : 'Live mode selected — finish vendor HTTP client with your GSP credentials.'
  }
}
