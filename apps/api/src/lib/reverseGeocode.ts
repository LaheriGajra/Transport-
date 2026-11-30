/** Reverse geocode for live GPS place names. Prefers MapTiler/Geoapify keys; falls back to Nominatim. */

type GeocodeCache = { label: string; at: number }
const cache = new Map<string, GeocodeCache>()
const CACHE_MS = 10 * 60_000
let lastNominatimAt = 0

function cacheKey(lat: number, lng: number) {
  return `${lat.toFixed(4)},${lng.toFixed(4)}`
}

function formatNominatim(data: {
  display_name?: string
  address?: Record<string, string>
}): string | null {
  const a = data.address || {}
  const road = a.road || a.pedestrian || a.highway || a.path
  const area = a.suburb || a.neighbourhood || a.village || a.town || a.city_district || a.county
  const city = a.city || a.town || a.village || a.state_district
  const state = a.state
  const parts = [road, area, city, state].filter(Boolean)
  if (parts.length >= 2) return parts.slice(0, 3).join(', ')
  if (data.display_name) {
    return data.display_name.split(',').slice(0, 3).map((s) => s.trim()).join(', ')
  }
  return null
}

async function geocodeMapTiler(lat: number, lng: number, key: string): Promise<string | null> {
  const url =
    `https://api.maptiler.com/geocoding/${encodeURIComponent(String(lng))},${encodeURIComponent(String(lat))}.json` +
    `?key=${encodeURIComponent(key)}`
  const res = await fetch(url, { signal: AbortSignal.timeout(8000) })
  if (!res.ok) return null
  const data = (await res.json()) as { features?: Array<{ place_name?: string; text?: string }> }
  const feat = data.features?.[0]
  if (!feat) return null
  if (feat.place_name) return feat.place_name.split(',').slice(0, 3).map((s) => s.trim()).join(', ')
  return feat.text || null
}

async function geocodeGeoapify(lat: number, lng: number, key: string): Promise<string | null> {
  const url =
    `https://api.geoapify.com/v1/geocode/reverse?lat=${encodeURIComponent(String(lat))}` +
    `&lon=${encodeURIComponent(String(lng))}&apiKey=${encodeURIComponent(key)}`
  const res = await fetch(url, { signal: AbortSignal.timeout(8000) })
  if (!res.ok) return null
  const data = (await res.json()) as {
    features?: Array<{ properties?: { formatted?: string; address_line1?: string; city?: string; state?: string } }>
  }
  const p = data.features?.[0]?.properties
  if (!p) return null
  if (p.formatted) return p.formatted.split(',').slice(0, 3).map((s) => s.trim()).join(', ')
  return [p.address_line1, p.city, p.state].filter(Boolean).join(', ') || null
}

async function geocodeNominatim(lat: number, lng: number): Promise<string | null> {
  const wait = Math.max(0, 1100 - (Date.now() - lastNominatimAt))
  if (wait) await new Promise((r) => setTimeout(r, wait))
  lastNominatimAt = Date.now()

  const url =
    `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(String(lat))}` +
    `&lon=${encodeURIComponent(String(lng))}&zoom=16&addressdetails=1`

  const res = await fetch(url, {
    headers: {
      Accept: 'application/json',
      'User-Agent': 'TransWeb-Tracking/1.0 (transport desk GPS)'
    },
    signal: AbortSignal.timeout(8000)
  })
  if (!res.ok) return null
  const data = (await res.json()) as { display_name?: string; address?: Record<string, string> }
  return formatNominatim(data)
}

export async function reverseGeocode(lat: number, lng: number): Promise<string | null> {
  const key = cacheKey(lat, lng)
  const hit = cache.get(key)
  if (hit && Date.now() - hit.at < CACHE_MS) return hit.label

  const maptiler = (process.env.MAPTILER_API_KEY || process.env.VITE_MAPTILER_API_KEY || '').trim()
  const geoapify = (process.env.GEOAPIFY_API_KEY || process.env.VITE_GEOAPIFY_API_KEY || '').trim()

  try {
    let label: string | null = null
    if (maptiler) label = await geocodeMapTiler(lat, lng, maptiler)
    else if (geoapify) label = await geocodeGeoapify(lat, lng, geoapify)
    else label = await geocodeNominatim(lat, lng)

    if (label) cache.set(key, { label, at: Date.now() })
    return label
  } catch {
    return null
  }
}

export function isCoordsOnlyLabel(label: string | null | undefined) {
  if (!label?.trim()) return true
  const t = label.trim()
  if (t.startsWith('DEMO')) return true
  if (/^Live GPS ·\s*-?\d+\.\d+,\s*-?\d+\.\d+$/i.test(t)) return true
  if (/^-?\d+\.\d+,\s*-?\d+\.\d+$/.test(t)) return true
  return false
}
