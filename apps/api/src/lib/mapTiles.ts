export type MapTileConfig = {
  provider: 'maptiler' | 'geoapify' | 'esri' | 'carto'
  url: string
  attribution: string
  maxZoom: number
  subdomains?: string
  apiKeyConfigured: boolean
}

/**
 * Map tiles for live tracking.
 * Set MAPTILER_API_KEY (preferred) or GEOAPIFY_API_KEY in apps/api/.env.
 * Without a key, uses Esri World Street Map (no key, not blocked like osm.org).
 */
export function getMapTileConfig(): MapTileConfig {
  const maptiler = (process.env.MAPTILER_API_KEY || process.env.VITE_MAPTILER_API_KEY || '').trim()
  const geoapify = (process.env.GEOAPIFY_API_KEY || process.env.VITE_GEOAPIFY_API_KEY || '').trim()

  if (maptiler) {
    return {
      provider: 'maptiler',
      url: `https://api.maptiler.com/maps/streets-v2/{z}/{x}/{y}.png?key=${encodeURIComponent(maptiler)}`,
      attribution: '&copy; <a href="https://www.maptiler.com/">MapTiler</a> &copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      maxZoom: 22,
      apiKeyConfigured: true
    }
  }

  if (geoapify) {
    return {
      provider: 'geoapify',
      url: `https://maps.geoapify.com/v1/tile/osm-bright/{z}/{x}/{y}.png?apiKey=${encodeURIComponent(geoapify)}`,
      attribution: 'Powered by <a href="https://www.geoapify.com/">Geoapify</a> | &copy; OpenStreetMap',
      maxZoom: 20,
      apiKeyConfigured: true
    }
  }

  // Esri — no API key, reliable for desk maps (OSM.org public tiles return 403)
  return {
    provider: 'esri',
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}',
    attribution: 'Tiles &copy; Esri &mdash; Source: Esri, OpenStreetMap',
    maxZoom: 19,
    apiKeyConfigured: false
  }
}
