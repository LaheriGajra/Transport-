/** Free reverse geocode via OpenStreetMap Nominatim — real place names for live GPS pins. */

type GeocodeCache = { label: string; at: number }
const cache = new Map<string, GeocodeCache>()
const CACHE_MS = 10 * 60_000
let lastFetchAt = 0

function cacheKey(lat: number, lng: number) {
  return `${lat.toFixed(4)},${lng.toFixed(4)}`
}

function formatAddress(data: {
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

export async function reverseGeocode(lat: number, lng: number): Promise<string | null> {
  const key = cacheKey(lat, lng)
  const hit = cache.get(key)
  if (hit && Date.now() - hit.at < CACHE_MS) return hit.label

  const wait = Math.max(0, 1100 - (Date.now() - lastFetchAt))
  if (wait) await new Promise((r) => setTimeout(r, wait))
  lastFetchAt = Date.now()

  const url =
    `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(String(lat))}` +
    `&lon=${encodeURIComponent(String(lng))}&zoom=16&addressdetails=1`

  try {
    const res = await fetch(url, {
      headers: {
        Accept: 'application/json',
        'User-Agent': 'TransWeb-Tracking/1.0 (transport desk GPS)'
      },
      signal: AbortSignal.timeout(8000)
    })
    if (!res.ok) return null
    const data = (await res.json()) as { display_name?: string; address?: Record<string, string> }
    const label = formatAddress(data)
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
