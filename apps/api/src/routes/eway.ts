import { Router } from 'express'
import { z } from 'zod'
import { requireAuth, type AuthRequest } from '../middleware/auth.js'
import {
  ewayGatewayPayload,
  getEwayBillProvider,
  isValidEwbNo,
  normalizeEwbNo
} from '../services/ewayBill.js'
import { prisma } from '../db.js'

const router = Router()

router.get('/status', (_req, res) => {
  res.json({ gateway: ewayGatewayPayload() })
})

router.use(requireAuth)

const lookupSchema = z.object({
  ewbNo: z.string().min(1)
})

router.post('/lookup', async (req: AuthRequest, res, next) => {
  try {
    const parsed = lookupSchema.safeParse(req.body)
    if (!parsed.success) return res.status(400).json({ message: 'E-way bill number required' })

    const ewbNo = normalizeEwbNo(parsed.data.ewbNo)
    if (!isValidEwbNo(ewbNo)) {
      return res.status(400).json({ message: 'Enter a valid 12-digit e-way bill number' })
    }

    // Prefer company bilty already saved with this EWB (real local data).
    const existing = await prisma.bilty.findFirst({
      where: {
        companyId: req.auth!.companyId,
        eway: ewbNo
      },
      orderBy: { createdAt: 'desc' }
    })
    if (existing) {
      return res.json({
        data: {
          ewbNo,
          consignor: existing.consignor,
          consignee: existing.consignee,
          origin: existing.origin ?? '',
          destination: existing.destination ?? '',
          goodsDesc: existing.goodsDesc ?? '',
          packages: existing.packages ?? '',
          weight: existing.weight ?? '',
          truck: existing.truck ?? '',
          transporter: existing.transporter ?? '',
          validUpto: null,
          simulated: false,
          source: 'company_bilty'
        },
        gateway: ewayGatewayPayload()
      })
    }

    const provider = getEwayBillProvider()
    const details = await provider.lookup(ewbNo)
    res.json({ data: details, gateway: ewayGatewayPayload() })
  } catch (error) {
    if (error instanceof Error) {
      return res.status(400).json({ message: error.message, gateway: ewayGatewayPayload() })
    }
    next(error)
  }
})

export default router
