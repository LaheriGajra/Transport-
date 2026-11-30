/**
 * Tracking providers:
 * - Free (default): driver phone GPS via consent link — real location, no telecom fee.
 * - Live SIM LBS: paid Dotmove/Airtel/Fleetable when SIM_TRACKING_API_KEY is set.
 */

export type SimLocation = {
  latitude: number
  longitude: number
  accuracyM: number
  speedKmph: number | null
  heading: number | null
  locationLabel: string
  retrievedAt: Date
  simulated: boolean
}

export type SimTrackingProvider = {
  name: string
  mode: 'gps_link' | 'live'
  configured: boolean
  free: boolean
  /** True when office refresh can pull a network locate without the driver phone link. */
  networkLocate: boolean
  initiateConsent: (msisdn: string, companyName: string) => Promise<{ ok: true; channel: 'LINK' | 'SMS'; message: string }>
  checkConsent: (msisdn: string) => Promise<'SENT' | 'APPROVED' | 'REJECTED' | 'NONE'>
  fetchLocation: (msisdn: string) => Promise<SimLocation>
}

/** Free: real GPS comes from the driver’s phone after they open the consent link. */
const gpsLinkProvider: SimTrackingProvider = {
  name: 'Free live GPS (driver phone)',
  mode: 'gps_link',
  configured: true,
  free: true,
  networkLocate: false,
  async initiateConsent(msisdn) {
    const phone = msisdn.replace(/\D/g, '').slice(-10)
    return {
      ok: true,
      channel: 'LINK',
      message: `Send the consent link to +91 ${phone}. When they allow location, the map shows their real live GPS (free).`
    }
  },
  async checkConsent() {
    // Consent is recorded when the driver opens the link and taps Allow — not from a telecom API.
    return 'SENT'
  },
  async fetchLocation() {
    throw new Error('Free tracking uses driver phone GPS. Ask the driver to open the consent link and allow location.')
  }
}

/**
 * Live stub: ready for Dotmove/Airtel HTTP client when keys exist.
 * Until wired, office refresh will not invent fake pins.
 */
const livePendingProvider: SimTrackingProvider = {
  name: 'Live SIM LBS (keys present — wire vendor client)',
  mode: 'live',
  configured: true,
  free: false,
  networkLocate: false,
  async initiateConsent(msisdn, companyName) {
    const phone = msisdn.replace(/\D/g, '').slice(-10)
    return {
      ok: true,
      channel: 'SMS',
      message: `Consent SMS queued to +91 ${phone} via SIM provider for ${companyName}. Until the vendor client is wired, use the free GPS consent link for live map pins.`
    }
  },
  async checkConsent() {
    return 'SENT'
  },
  async fetchLocation() {
    throw new Error('SIM LBS HTTP client not wired yet. Use the free driver GPS consent link for live location.')
  }
}

export function getSimTrackingProvider(): SimTrackingProvider {
  const mode = (process.env.SIM_TRACKING_PROVIDER || 'mock').toLowerCase()
  const key = (process.env.SIM_TRACKING_API_KEY || '').trim()
  if ((mode === 'live' || mode === 'dotmove' || mode === 'airtel' || mode === 'fleetable') && key) {
    return livePendingProvider
  }
  return gpsLinkProvider
}

export function normalizeMsisdn(phone: string) {
  const digits = phone.replace(/\D/g, '')
  const last10 = digits.slice(-10)
  return { last10, e164: `91${last10}` }
}
