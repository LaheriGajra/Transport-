import { Router } from 'express'
import { z } from 'zod'
import { prisma } from '../db.js'
import { requireAuth, type AuthRequest } from '../middleware/auth.js'
import { toTripStatus } from '../lib/money.js'

const router = Router()
const createTripSchema = z.object({
  tripNumber: z.string().min(2).optional(),
  customerName: z.string().optional(),
  customerId: z.string().optional(),
  transporterId: z.string().optional(),
  origin: z.string().min(2),
  destination: z.string().min(2),
  vehicleNumber: z.string().optional(),
  freightAmount: z.number().nonnegative(),
  status: z.enum(['BOOKED', 'LOADING', 'IN_TRANSIT', 'DELIVERED', 'CANCELLED']).default('BOOKED')
})

router.use(requireAuth)

router.get('/', async (req: AuthRequest, res, next) => {
  try {
    const trips = await prisma.trip.findMany({
      where: { companyId: req.auth!.companyId },
      orderBy: { createdAt: 'desc' },
      take: 100
    })
    res.json({ data: trips })
  } catch (error) {
    next(error)
  }
})

router.post('/', async (req: AuthRequest, res, next) => {
  try {
    const parsed = createTripSchema.safeParse(req.body)
    if (!parsed.success) return res.status(400).json({ message: 'Invalid trip data', errors: parsed.error.flatten() })

    const count = await prisma.trip.count({ where: { companyId: req.auth!.companyId } })
    const tripNumber = parsed.data.tripNumber ?? `TRP-${1000 + count + 1}`

    const trip = await prisma.trip.create({
      data: {
        companyId: req.auth!.companyId,
        tripNumber,
        customerId: parsed.data.customerId,
        transporterId: parsed.data.transporterId,
        customerName: parsed.data.customerName,
        origin: parsed.data.origin,
        destination: parsed.data.destination,
        vehicleNumber: parsed.data.vehicleNumber,
        freightAmount: parsed.data.freightAmount,
        status: toTripStatus(parsed.data.status),
        progress: parsed.data.status === 'DELIVERED' ? 100 : 5
      }
    })
    res.status(201).json({ data: trip })
  } catch (error) {
    next(error)
  }
})

export default router
