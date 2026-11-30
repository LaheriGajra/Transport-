import os from 'os'

function firstLanIpv4() {
  const nets = os.networkInterfaces()
  for (const entries of Object.values(nets)) {
    for (const net of entries ?? []) {
      const family = String(net.family)
      if ((family === 'IPv4' || family === '4') && !net.internal) {
        return net.address
      }
    }
  }
  return null
}

type OriginRequest = {
  protocol?: string
  headers?: Record<string, string | string[] | undefined>
}

/** Prefer tunnel / public host from the incoming request when env is not set. */
function originFromRequest(req?: OriginRequest) {
  if (!req?.headers) return null
  const hostRaw = req.headers['x-forwarded-host'] ?? req.headers.host
  const host = Array.isArray(hostRaw) ? hostRaw[0] : hostRaw
  if (!host) return null
  const protoRaw = req.headers['x-forwarded-proto']
  const protoHeader = Array.isArray(protoRaw) ? protoRaw[0] : protoRaw
  const proto = (protoHeader || req.protocol || 'https').split(',')[0].trim()
  return `${proto}://${host}`.replace(/\/$/, '')
}

/** Base URL drivers open from WhatsApp — must be reachable on their phone (not localhost). */
export function publicWebOrigin(req?: OriginRequest) {
  const configured = (process.env.PUBLIC_WEB_ORIGIN || process.env.SHARE_ORIGIN || '').trim()
  if (configured) return configured.replace(/\/$/, '')

  const fromReq = originFromRequest(req)
  if (fromReq) {
    try {
      const url = new URL(fromReq)
      const isLoopback = url.hostname === 'localhost' || url.hostname === '127.0.0.1'
      if (!isLoopback) return fromReq
    } catch { /* fall through */ }
  }

  const web = (process.env.WEB_ORIGIN ?? 'http://localhost:5173').replace(/\/$/, '')
  try {
    const url = new URL(web)
    const isLoopback = url.hostname === 'localhost' || url.hostname === '127.0.0.1'
    if (!isLoopback) return web

    const lan = firstLanIpv4()
    if (!lan) return web

    const port = url.port || '5173'
    return `${url.protocol}//${lan}:${port}`
  } catch {
    return web
  }
}

export function buildConsentLink(consentToken: string, req?: OriginRequest) {
  return `${publicWebOrigin(req)}/driver-track/${consentToken}`
}

export function buildWhatsAppConsentLink(driverPhone: string, vehicleNumber: string, consentUrl: string, companyName?: string) {
  const digits = driverPhone.replace(/\D/g, '')
  const last10 = digits.slice(-10)
  const phone = last10.length === 10 ? `91${last10}` : digits
  const company = companyName?.trim() || 'TransWeb'
  const text = [
    `${company} — live tracking consent`,
    '',
    `Vehicle: ${vehicleNumber}`,
    '',
    'Open this link on your phone, tap Allow, then Start sharing location:',
    consentUrl
  ].join('\n')

  return `https://api.whatsapp.com/send?phone=${phone}&text=${encodeURIComponent(text)}`
}
