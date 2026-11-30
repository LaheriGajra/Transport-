import { Router } from 'express'
import { z } from 'zod'
import { prisma } from '../db.js'
import { requireAuth, type AuthRequest } from '../middleware/auth.js'
import { addLedgerEntry } from '../lib/ledger.js'
import { parseMoney } from '../lib/money.js'

const router = Router()
router.use(requireAuth)

const biltySchema = z.object({
  lrNumber: z.string().optional(),
  tripRef: z.string().optional().nullable(),
  issueDate: z.string().optional().nullable(),
  consignor: z.string().min(1),
  consignee: z.string().min(1),
  origin: z.string().optional().nullable(),
  destination: z.string().optional().nullable(),
  truck: z.string().optional().nullable(),
  transporter: z.string().optional().nullable(),
  goodsDesc: z.string().optional().nullable(),
  packages: z.string().optional().nullable(),
  weight: z.string().optional().nullable(),
  freight: z.union([z.number(), z.string()]).optional(),
  advance: z.union([z.number(), z.string()]).optional(),
  paidBy: z.string().optional(),
  driver: z.string().optional().nullable(),
  driverPhone: z.string().optional().nullable(),
  eway: z.string().optional().nullable(),
  invoiceRef: z.string().optional().nullable(),
  remarks: z.string().optional().nullable(),
  status: z.string().optional()
})

function nextLrNumber(count: number) {
  const year = new Date().getFullYear().toString().slice(-2)
  return `OVT/LR/${year}-${String(Number(year) + 1).padStart(2, '0')}/${String(count + 1).padStart(3, '0')}`
}

function serialize(b: Awaited<ReturnType<typeof prisma.bilty.findFirst>>) {
  if (!b) return null
  return {
    ...b,
    freight: Number(b.freight),
    advance: Number(b.advance),
    balance: Math.max(0, Number(b.freight) - Number(b.advance))
  }
}

router.get('/', async (req: AuthRequest, res, next) => {
  try {
    const unbilledOnly = req.query.unbilled === '1'
    const items = await prisma.bilty.findMany({
      where: {
        companyId: req.auth!.companyId,
        ...(unbilledOnly ? { billed: false } : {})
      },
      orderBy: { createdAt: 'desc' }
    })
    res.json({ data: items.map((b) => serialize(b)) })
  } catch (error) { next(error) }
})

router.get('/:id', async (req: AuthRequest, res, next) => {
  try {
    const item = await prisma.bilty.findFirst({
      where: { id: req.params.id, companyId: req.auth!.companyId }
    })
    if (!item) return res.status(404).json({ message: 'Lorry receipt not found' })
    res.json({ data: serialize(item) })
  } catch (error) { next(error) }
})

router.post('/from-trip/:tripNumber', async (req: AuthRequest, res, next) => {
  try {
    const trip = await prisma.trip.findFirst({
      where: { companyId: req.auth!.companyId, tripNumber: req.params.tripNumber },
      include: { transporter: true }
    })
    if (!trip) return res.status(404).json({ message: 'Trip not found' })
    res.json({
      data: {
        tripRef: trip.tripNumber,
        consignor: trip.customerName ?? '',
        consignee: trip.customerName ? `${trip.customerName} - ${trip.destination}` : '',
        origin: trip.origin,
        destination: trip.destination,
        truck: trip.vehicleNumber ?? '',
        transporter: trip.transporter?.name ?? '',
        freight: Number(trip.freightAmount),
        goodsDesc: '',
        packages: '',
        paidBy: 'To Pay'
      }
    })
  } catch (error) { next(error) }
})

router.post('/', async (req: AuthRequest, res, next) => {
  try {
    const parsed = biltySchema.safeParse(req.body)
    if (!parsed.success) return res.status(400).json({ message: 'Invalid lorry receipt data', errors: parsed.error.flatten() })

    const companyId = req.auth!.companyId
    const count = await prisma.bilty.count({ where: { companyId } })
    const lrNumber = parsed.data.lrNumber?.trim() || nextLrNumber(count)
    const existing = await prisma.bilty.findFirst({ where: { companyId, lrNumber } })
    if (existing) return res.status(409).json({ message: 'This LR number already exists' })

    const freight = typeof parsed.data.freight === 'number' ? parsed.data.freight : parseMoney(String(parsed.data.freight ?? 0))
    const advance = typeof parsed.data.advance === 'number' ? parsed.data.advance : parseMoney(String(parsed.data.advance ?? 0))

    const created = await prisma.bilty.create({
      data: {
        companyId,
        lrNumber,
        tripRef: parsed.data.tripRef || null,
        issueDate: parsed.data.issueDate || new Date().toISOString().slice(0, 10),
        consignor: parsed.data.consignor.trim(),
        consignee: parsed.data.consignee.trim(),
        origin: parsed.data.origin || null,
        destination: parsed.data.destination || null,
        truck: parsed.data.truck || null,
        transporter: parsed.data.transporter || null,
        goodsDesc: parsed.data.goodsDesc || null,
        packages: parsed.data.packages || null,
        weight: parsed.data.weight || null,
        freight,
        advance,
        paidBy: parsed.data.paidBy || 'To Pay',
        driver: parsed.data.driver || null,
        driverPhone: parsed.data.driverPhone || null,
        eway: parsed.data.eway || null,
        invoiceRef: parsed.data.invoiceRef || null,
        remarks: parsed.data.remarks || null,
        status: parsed.data.status || 'Issued'
      }
    })

    if (freight > 0) {
      const customer = await prisma.customer.findFirst({
        where: { companyId, name: created.consignor }
      })
      if (customer) {
        const outstanding = Number(customer.outstanding) + freight - advance
        await prisma.customer.update({
          where: { id: customer.id },
          data: { outstanding }
        })
        await addLedgerEntry({
          companyId,
          party: customer.name,
          partyType: 'CUSTOMER',
          reference: created.lrNumber,
          debit: freight,
          balanceHint: outstanding
        })
      } else {
        await addLedgerEntry({
          companyId,
          party: created.consignor,
          partyType: 'CUSTOMER',
          reference: created.lrNumber,
          debit: freight,
          balanceHint: freight - advance
        })
      }
    }

    res.status(201).json({ data: serialize(created) })
  } catch (error) { next(error) }
})

router.patch('/:id', async (req: AuthRequest, res, next) => {
  try {
    const parsed = biltySchema.partial().safeParse(req.body)
    if (!parsed.success) return res.status(400).json({ message: 'Invalid lorry receipt data' })
    const existing = await prisma.bilty.findFirst({
      where: { id: req.params.id, companyId: req.auth!.companyId }
    })
    if (!existing) return res.status(404).json({ message: 'Lorry receipt not found' })

    const freight = parsed.data.freight !== undefined
      ? (typeof parsed.data.freight === 'number' ? parsed.data.freight : parseMoney(String(parsed.data.freight)))
      : undefined
    const advance = parsed.data.advance !== undefined
      ? (typeof parsed.data.advance === 'number' ? parsed.data.advance : parseMoney(String(parsed.data.advance)))
      : undefined

    const updated = await prisma.bilty.update({
      where: { id: existing.id },
      data: {
        ...parsed.data,
        freight,
        advance,
        lrNumber: parsed.data.lrNumber ?? existing.lrNumber
      }
    })
    res.json({ data: serialize(updated) })
  } catch (error) { next(error) }
})

export default router
