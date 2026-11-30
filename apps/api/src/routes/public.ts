import { Router } from 'express'
import { prisma } from '../db.js'
import { getMapTileConfig } from '../lib/mapTiles.js'

const router = Router()

/** Public map tile config for Leaflet (MapTiler / Geoapify key when set). */
router.get('/map-tiles', (_req, res) => {
  res.json({ data: getMapTileConfig() })
})

/** Consignor portal: look up LR / bilty by number (limited public fields). */
router.get('/bilty', async (req, res, next) => {
  try {
    const lr = typeof req.query.lr === 'string' ? req.query.lr.trim() : ''
    if (!lr || lr.length < 3) {
      return res.status(400).json({ message: 'Enter a valid LR / bilty number' })
    }
    const item = await prisma.bilty.findFirst({
      where: { lrNumber: { equals: lr } },
      include: { company: { select: { name: true, phone: true, productName: true } } },
      orderBy: { createdAt: 'desc' }
    })
    if (!item) return res.status(404).json({ message: 'No lorry receipt found for this number' })
    res.json({
      data: {
        lrNumber: item.lrNumber,
        status: item.status,
        issueDate: item.issueDate,
        consignor: item.consignor,
        consignee: item.consignee,
        origin: item.origin,
        destination: item.destination,
        truck: item.truck,
        goodsDesc: item.goodsDesc,
        packages: item.packages,
        weight: item.weight,
        eway: item.eway,
        companyName: item.company.name,
        companyPhone: item.company.phone,
        productName: item.company.productName
      }
    })
  } catch (error) { next(error) }
})

/** Driver portal: documents / tracking tied to driver mobile. */
router.get('/driver', async (req, res, next) => {
  try {
    const phone = typeof req.query.phone === 'string'
      ? req.query.phone.replace(/\D/g, '').slice(-10)
      : ''
    if (!/^[6-9]\d{9}$/.test(phone)) {
      return res.status(400).json({ message: 'Enter a valid 10-digit mobile number' })
    }

    const [bilties, devices] = await Promise.all([
      prisma.bilty.findMany({
        where: { driverPhone: phone },
        include: { company: { select: { name: true, phone: true } } },
        orderBy: { createdAt: 'desc' },
        take: 20
      }),
      prisma.trackingDevice.findMany({
        where: { driverPhone: phone },
        include: { company: { select: { name: true } } },
        orderBy: { createdAt: 'desc' },
        take: 10
      })
    ])

    res.json({
      data: {
        phone,
        bilties: bilties.map((b) => ({
          lrNumber: b.lrNumber,
          status: b.status,
          origin: b.origin,
          destination: b.destination,
          truck: b.truck,
          consignor: b.consignor,
          consignee: b.consignee,
          companyName: b.company.name,
          companyPhone: b.company.phone
        })),
        tracking: devices.map((d) => ({
          vehicleNumber: d.vehicleNumber,
          status: d.status,
          consentStatus: d.consentStatus,
          location: d.location,
          lastUpdate: d.lastUpdate,
          companyName: d.company.name
        }))
      }
    })
  } catch (error) { next(error) }
})

export default router
