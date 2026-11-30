import { Router } from 'express'
import { randomBytes } from 'crypto'
import { z } from 'zod'
import { prisma } from '../db.js'
import { requireAuth, type AuthRequest } from '../middleware/auth.js'
import { buildConsentLink, buildWhatsAppConsentLink, publicWebOrigin } from '../lib/publicWebOrigin.js'
import { isCoordsOnlyLabel, reverseGeocode } from '../lib/reverseGeocode.js'
import { getSimTrackingProvider, normalizeMsisdn } from '../services/simTracking.js'

const router = Router()
const LIVE_STALE_MS = 2.5 * 60_000

function newToken(prefix = 'tw') {
  return `${prefix}_${randomBytes(18).toString('hex')}`
}

type OriginRequest = {
  protocol?: string
  headers?: Record<string, string | string[] | undefined>
}

function mapDevice(d: {
  id: string
  deviceCode: string
  deviceToken: string
  vehicleNumber: string
  driverName: string | null
  driverPhone: string | null
  tripRef: string | null
  source: string
  consentStatus: string
  consentToken: string | null
  consentSentAt: Date | null
  consentApprovedAt: Date | null
  latitude: number | null
  longitude: number | null
  speedKmph: number | null
  heading: number | null
  accuracyM: number | null
  location: string | null
  status: string
  lastUpdate: string | null
  lastSeenAt: Date | null
}, companyName?: string, req?: OriginRequest) {
  const provider = getSimTrackingProvider()
  const staleMs = d.lastSeenAt ? Date.now() - d.lastSeenAt.getTime() : null
  const simulated = Boolean(d.location?.startsWith('DEMO'))
  const realFix = d.latitude != null && d.longitude != null && !simulated
  const realLive = realFix && staleMs != null && staleMs < LIVE_STALE_MS

  let status = d.status
  if (d.consentStatus === 'REVOKED') status = 'OFFLINE'
  else if (realLive) status = 'LIVE'
  else if (realFix) status = 'STALE'
  else if (d.consentStatus === 'APPROVED') status = 'LOCATING'
  else if (d.consentStatus === 'SENT') status = 'WAITING_CONSENT'
  else status = 'OFFLINE'

  const consentLink = d.consentToken ? buildConsentLink(d.consentToken, req) : null
  const whatsappLink = d.driverPhone && consentLink
    ? buildWhatsAppConsentLink(d.driverPhone, d.vehicleNumber, consentLink, companyName)
    : null

  return {
    id: d.id,
    deviceCode: d.deviceCode,
    deviceToken: d.deviceToken,
    vehicleNumber: d.vehicleNumber,
    driverName: d.driverName,
    driverPhone: d.driverPhone,
    tripRef: d.tripRef,
    source: d.source,
    consentStatus: d.consentStatus,
    consentToken: d.consentToken,
    consentLink,
    shareOrigin: publicWebOrigin(req),
    whatsappLink,
    consentSentAt: d.consentSentAt?.toISOString() ?? null,
    consentApprovedAt: d.consentApprovedAt?.toISOString() ?? null,
    // Hide fake DEMO pins — only real GPS / LBS coords
    latitude: simulated ? null : d.latitude,
    longitude: simulated ? null : d.longitude,
    speedKmph: simulated ? null : d.speedKmph,
    heading: simulated ? null : d.heading,
    accuracyM: simulated ? null : d.accuracyM,
    location: simulated ? null : d.location,
    status,
    lastUpdate: simulated ? null : d.lastUpdate,
    lastSeenAt: simulated ? null : (d.lastSeenAt?.toISOString() ?? null),
    companyName: companyName ?? null,
    providerName: provider.name,
    providerMode: provider.mode,
    providerConfigured: provider.configured,
    locationIsSimulated: false,
    updateIntervalSec: 60
  }
}

async function resolveLocationLabel(lat: number, lng: number, provided?: string | null) {
  if (provided?.trim() && !isCoordsOnlyLabel(provided) && !provided.startsWith('DEMO')) {
    return provided.trim()
  }
  const place = await reverseGeocode(lat, lng)
  if (place) return place
  return `${lat.toFixed(5)}, ${lng.toFixed(5)}`
}

async function applyPing(deviceId: string, data: {
  latitude: number
  longitude: number
  speedKmph?: number | null
  heading?: number | null
  accuracyM?: number | null
  locationLabel?: string | null
}) {
  const now = new Date()
  const label = await resolveLocationLabel(data.latitude, data.longitude, data.locationLabel)
  const [, updated] = await prisma.$transaction([
    prisma.trackingPing.create({
      data: {
        deviceId,
        latitude: data.latitude,
        longitude: data.longitude,
        speedKmph: data.speedKmph ?? null,
        heading: data.heading ?? null,
        accuracyM: data.accuracyM ?? null
      }
    }),
    prisma.trackingDevice.update({
      where: { id: deviceId },
      data: {
        latitude: data.latitude,
        longitude: data.longitude,
        speedKmph: data.speedKmph ?? null,
        heading: data.heading ?? null,
        accuracyM: data.accuracyM ?? null,
        location: label,
        lastUpdate: now.toLocaleString('en-IN'),
        lastSeenAt: now,
        status: 'LIVE',
        consentStatus: 'APPROVED'
      }
    })
  ])
  const old = await prisma.trackingPing.findMany({
    where: { deviceId },
    orderBy: { recordedAt: 'desc' },
    skip: 200,
    select: { id: true }
  })
  if (old.length) await prisma.trackingPing.deleteMany({ where: { id: { in: old.map((p) => p.id) } } })
  return updated
}

/** Optional paid SIM LBS refresh — never invents fake city pins. */
async function refreshSimFromProvider(device: {
  id: string
  driverPhone: string | null
  source: string
  consentStatus: string
}) {
  const provider = getSimTrackingProvider()
  if (!provider.networkLocate || device.source !== 'SIM' || !device.driverPhone) return null
  if (device.consentStatus === 'REVOKED' || device.consentStatus === 'NONE') return null

  const consent = await provider.checkConsent(device.driverPhone)
  if (consent === 'APPROVED' && device.consentStatus !== 'APPROVED') {
    await prisma.trackingDevice.update({
      where: { id: device.id },
      data: { consentStatus: 'APPROVED', consentApprovedAt: new Date(), status: 'LOCATING' }
    })
  }
  if (consent !== 'APPROVED' && device.consentStatus !== 'APPROVED') return null

  try {
    const loc = await provider.fetchLocation(device.driverPhone)
    if (loc.simulated) return null
    return applyPing(device.id, {
      latitude: loc.latitude,
      longitude: loc.longitude,
      speedKmph: loc.speedKmph,
      heading: loc.heading,
      accuracyM: loc.accuracyM,
      locationLabel: loc.locationLabel
    })
  } catch {
    return null
  }
}

/** Driver phone GPS ping (free live location) — also works for SIM-tracked vehicles. */
router.post('/ping', async (req, res, next) => {
  try {
    const schema = z.object({
      deviceToken: z.string().min(8),
      latitude: z.number().min(-90).max(90),
      longitude: z.number().min(-180).max(180),
      speedKmph: z.number().optional().nullable(),
      heading: z.number().optional().nullable(),
      accuracyM: z.number().optional().nullable(),
      locationLabel: z.string().optional().nullable()
    })
    const parsed = schema.safeParse(req.body)
    if (!parsed.success) return res.status(400).json({ message: 'Invalid GPS ping.' })

    const device = await prisma.trackingDevice.findUnique({ where: { deviceToken: parsed.data.deviceToken } })
    if (!device) return res.status(404).json({ message: 'Unknown device token' })
    if (device.consentStatus === 'REVOKED') {
      return res.status(403).json({ message: 'Tracking stopped. Ask the office to start again.' })
    }

    const updated = await applyPing(device.id, {
      ...parsed.data,
      locationLabel: parsed.data.locationLabel?.startsWith('DEMO') || isCoordsOnlyLabel(parsed.data.locationLabel)
        ? null
        : parsed.data.locationLabel
    })
    res.json({ data: mapDevice(updated, undefined, req), message: 'Live location received' })
  } catch (error) { next(error) }
})

/** Public: driver opens consent page */
router.get('/consent/:token', async (req, res, next) => {
  try {
    const device = await prisma.trackingDevice.findFirst({
      where: { consentToken: String(req.params.token) },
      include: { company: true }
    })
    if (!device) return res.status(404).json({ message: 'Consent link not found' })
    res.json({
      data: {
        vehicleNumber: device.vehicleNumber,
        driverName: device.driverName,
        driverPhone: device.driverPhone,
        tripRef: device.tripRef,
        companyName: device.company.name,
        consentStatus: device.consentStatus,
        status: device.status,
        updateIntervalSec: 60
      }
    })
  } catch (error) { next(error) }
})

/** Public: driver taps Allow → returns deviceToken for GPS sharing */
router.post('/consent/:token/approve', async (req, res, next) => {
  try {
    const device = await prisma.trackingDevice.findFirst({
      where: { consentToken: String(req.params.token) },
      include: { company: true }
    })
    if (!device) return res.status(404).json({ message: 'Consent link not found' })
    if (device.consentStatus === 'REVOKED') {
      return res.status(403).json({ message: 'This tracking request was stopped by the office.' })
    }

    const updated = await prisma.trackingDevice.update({
      where: { id: device.id },
      data: {
        consentStatus: 'APPROVED',
        consentApprovedAt: new Date(),
        status: device.latitude != null ? 'LIVE' : 'LOCATING'
      },
      include: { company: true }
    })

    res.json({
      data: {
        ...mapDevice(updated, updated.company.name, req),
        shareToken: updated.deviceToken
      },
      message: 'Consent approved — start sharing live GPS'
    })
  } catch (error) { next(error) }
})

router.use(requireAuth)

router.get('/provider', (_req, res) => {
  const p = getSimTrackingProvider()
  res.json({
    data: {
      name: p.name,
      mode: p.mode,
      configured: p.configured,
      free: p.free,
      sendsWhatsApp: true,
      sendsAppLink: true,
      consentChannel: p.mode === 'gps_link' ? 'driver_gps_link' : 'operator_SMS_via_SIM_API'
    }
  })
})

router.get('/devices', async (req: AuthRequest, res, next) => {
  try {
    const items = await prisma.trackingDevice.findMany({
      where: { companyId: req.auth!.companyId },
      orderBy: { createdAt: 'desc' },
      include: { company: true }
    })

    for (const d of items) {
      if (d.source === 'SIM') {
        try { await refreshSimFromProvider(d) } catch { /* ignore per device */ }
      }
    }

    const fresh = await prisma.trackingDevice.findMany({
      where: { companyId: req.auth!.companyId },
      orderBy: { createdAt: 'desc' },
      include: { company: true }
    })
    res.json({ data: fresh.map((d) => mapDevice(d, d.company.name, req)) })
  } catch (error) { next(error) }
})

/**
 * Start tracking: create consent link for free live GPS from driver phone.
 */
router.post('/start', async (req: AuthRequest, res, next) => {
  try {
    const schema = z.object({
      vehicleNumber: z.string().min(1),
      driverName: z.string().optional(),
      driverPhone: z.string().regex(/^[6-9]\d{9}$/, 'Enter valid 10-digit driver mobile'),
      tripRef: z.string().optional()
    })
    const parsed = schema.safeParse({
      ...req.body,
      driverPhone: typeof req.body?.driverPhone === 'string'
        ? req.body.driverPhone.replace(/\D/g, '').slice(-10)
        : req.body?.driverPhone
    })
    if (!parsed.success) {
      return res.status(400).json({ message: parsed.error.issues[0]?.message || 'Invalid tracking request' })
    }

    const companyId = req.auth!.companyId
    const company = await prisma.company.findUnique({ where: { id: companyId } })
    if (!company) return res.status(404).json({ message: 'Company not found' })

    const { last10 } = normalizeMsisdn(parsed.data.driverPhone)
    const provider = getSimTrackingProvider()
    const consent = await provider.initiateConsent(last10, company.name)

    const existing = await prisma.trackingDevice.findFirst({
      where: {
        companyId,
        source: 'SIM',
        vehicleNumber: parsed.data.vehicleNumber.trim().toUpperCase(),
        driverPhone: last10
      }
    })

    const consentToken = existing?.consentToken || newToken('consent')
    const count = await prisma.trackingDevice.count({ where: { companyId } })
    const data = {
      vehicleNumber: parsed.data.vehicleNumber.trim().toUpperCase(),
      driverName: parsed.data.driverName?.trim() || null,
      driverPhone: last10,
      tripRef: parsed.data.tripRef?.trim() || null,
      source: 'SIM',
      consentToken,
      consentStatus: 'SENT' as string,
      consentSentAt: new Date(),
      consentApprovedAt: null as Date | null,
      status: 'WAITING_CONSENT',
      // Clear any previous DEMO / stale fake pins
      location: null as string | null,
      lastUpdate: null as string | null,
      latitude: null as number | null,
      longitude: null as number | null,
      speedKmph: null as number | null,
      heading: null as number | null,
      accuracyM: null as number | null,
      lastSeenAt: null as Date | null
    }

    const saved = existing
      ? await prisma.trackingDevice.update({
          where: { id: existing.id },
          data,
          include: { company: true }
        })
      : await prisma.trackingDevice.create({
          data: {
            companyId,
            deviceCode: `SIM-${String(count + 1).padStart(3, '0')}`,
            deviceToken: newToken('tw'),
            ...data
          },
          include: { company: true }
        })

    const mapped = mapDevice(saved, saved.company.name, req)
    res.status(201).json({
      data: mapped,
      message: mapped.whatsappLink
        ? `${consent.message} Open WhatsApp to send the free live GPS link.`
        : consent.message
    })
  } catch (error) { next(error) }
})

router.post('/devices/:id/refresh', async (req: AuthRequest, res, next) => {
  try {
    const device = await prisma.trackingDevice.findFirst({
      where: { id: String(req.params.id), companyId: req.auth!.companyId },
      include: { company: true }
    })
    if (!device) return res.status(404).json({ message: 'Vehicle not found' })
    await refreshSimFromProvider(device)

    let fresh = await prisma.trackingDevice.findUnique({ where: { id: device.id }, include: { company: true } })
    if (fresh?.latitude != null && fresh.longitude != null && isCoordsOnlyLabel(fresh.location)) {
      const place = await reverseGeocode(fresh.latitude, fresh.longitude)
      if (place) {
        fresh = await prisma.trackingDevice.update({
          where: { id: fresh.id },
          data: { location: place },
          include: { company: true }
        })
      }
    }

    const mapped = mapDevice(fresh!, fresh!.company.name, req)
    const hasLive = mapped.latitude != null && (mapped.status === 'LIVE' || mapped.status === 'STALE')
    res.json({
      data: mapped,
      message: hasLive
        ? mapped.location
          ? `Location: ${mapped.location}`
          : 'Showing latest live GPS from the driver’s phone.'
        : mapped.consentStatus === 'APPROVED'
          ? 'Waiting for GPS — ask the driver to keep the consent page open with location on.'
          : 'Send the WhatsApp / consent link. Live map pin appears when the driver allows GPS (free).'
    })
  } catch (error) { next(error) }
})

router.post('/devices/:id/stop', async (req: AuthRequest, res, next) => {
  try {
    const device = await prisma.trackingDevice.findFirst({
      where: { id: String(req.params.id), companyId: req.auth!.companyId },
      include: { company: true }
    })
    if (!device) return res.status(404).json({ message: 'Vehicle not found' })
    const updated = await prisma.trackingDevice.update({
      where: { id: device.id },
      data: { consentStatus: 'REVOKED', status: 'OFFLINE' },
      include: { company: true }
    })
    res.json({ data: mapDevice(updated, updated.company.name, req), message: 'Tracking stopped' })
  } catch (error) { next(error) }
})

export default router
