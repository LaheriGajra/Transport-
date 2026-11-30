import { Router } from 'express'
import { z } from 'zod'
import { prisma } from '../db.js'
import { requireAuth, type AuthRequest } from '../middleware/auth.js'
import { parseMoney } from '../lib/money.js'

const router = Router()
router.use(requireAuth)

const kinds = ['loading', 'quotation', 'hiring', 'memo', 'pod', 'expense'] as const
type Kind = (typeof kinds)[number]

function isKind(v: string): v is Kind {
  return (kinds as readonly string[]).includes(v)
}

router.get('/:kind', async (req: AuthRequest, res, next) => {
  try {
    const kind = String(req.params.kind)
    if (!isKind(kind)) return res.status(404).json({ message: 'Unknown document type' })
    const companyId = req.auth!.companyId
    if (kind === 'loading') {
      const data = await prisma.loadingSlip.findMany({ where: { companyId }, orderBy: { createdAt: 'desc' } })
      return res.json({ data })
    }
    if (kind === 'quotation') {
      const data = await prisma.quotation.findMany({ where: { companyId }, orderBy: { createdAt: 'desc' } })
      return res.json({ data: data.map((q) => ({ ...q, freightAmount: Number(q.freightAmount) })) })
    }
    if (kind === 'hiring') {
      const data = await prisma.hiringNote.findMany({ where: { companyId }, orderBy: { createdAt: 'desc' } })
      return res.json({
        data: data.map((h) => ({
          ...h,
          freightAmount: Number(h.freightAmount),
          advanceAmount: Number(h.advanceAmount),
          balanceAmount: Number(h.balanceAmount)
        }))
      })
    }
    if (kind === 'memo') {
      const data = await prisma.memo.findMany({ where: { companyId }, orderBy: { createdAt: 'desc' } })
      return res.json({ data: data.map((m) => ({ ...m, amount: Number(m.amount) })) })
    }
    if (kind === 'pod') {
      const data = await prisma.pod.findMany({ where: { companyId }, orderBy: { createdAt: 'desc' } })
      return res.json({ data })
    }
    const data = await prisma.expense.findMany({ where: { companyId }, orderBy: { createdAt: 'desc' } })
    return res.json({ data: data.map((e) => ({ ...e, amount: Number(e.amount) })) })
  } catch (error) { next(error) }
})

router.post('/:kind', async (req: AuthRequest, res, next) => {
  try {
    const kind = String(req.params.kind)
    if (!isKind(kind)) return res.status(404).json({ message: 'Unknown document type' })
    const companyId = req.auth!.companyId
    const body = req.body ?? {}

    if (kind === 'loading') {
      const schema = z.object({
        tripRef: z.string().optional(),
        party: z.string().optional(),
        vehicleNumber: z.string().min(1),
        loadingPoint: z.string().min(1),
        material: z.string().optional(),
        packages: z.string().optional(),
        quantity: z.string().optional(),
        slipDate: z.string().optional(),
        status: z.string().optional()
      })
      const parsed = schema.safeParse(body)
      if (!parsed.success) return res.status(400).json({ message: 'Invalid loading slip' })
      const count = await prisma.loadingSlip.count({ where: { companyId } })
      const created = await prisma.loadingSlip.create({
        data: {
          companyId,
          slipNumber: `LS-${String(count + 1).padStart(4, '0')}`,
          tripRef: parsed.data.tripRef || '—',
          party: parsed.data.party || null,
          vehicleNumber: parsed.data.vehicleNumber,
          loadingPoint: parsed.data.loadingPoint,
          material: parsed.data.material || null,
          packages: parsed.data.packages || null,
          quantity: parsed.data.quantity || null,
          slipDate: parsed.data.slipDate || new Date().toISOString().slice(0, 10),
          status: parsed.data.status || 'Waiting'
        }
      })
      return res.status(201).json({ data: created })
    }

    if (kind === 'quotation') {
      const schema = z.object({
        customer: z.string().min(1),
        origin: z.string().optional(),
        destination: z.string().optional(),
        route: z.string().optional(),
        vehicleType: z.string().optional(),
        freightAmount: z.union([z.number(), z.string()]),
        validUntil: z.string().min(1),
        quoteDate: z.string().optional(),
        status: z.string().optional()
      })
      const parsed = schema.safeParse(body)
      if (!parsed.success) return res.status(400).json({ message: 'Invalid quotation' })
      const count = await prisma.quotation.count({ where: { companyId } })
      const origin = parsed.data.origin || ''
      const destination = parsed.data.destination || ''
      const created = await prisma.quotation.create({
        data: {
          companyId,
          quoteNumber: `QT-${String(count + 1).padStart(4, '0')}`,
          customer: parsed.data.customer,
          origin: origin || null,
          destination: destination || null,
          route: parsed.data.route || `${origin} → ${destination}`,
          vehicleType: parsed.data.vehicleType || null,
          freightAmount: typeof parsed.data.freightAmount === 'number' ? parsed.data.freightAmount : parseMoney(String(parsed.data.freightAmount)),
          validUntil: parsed.data.validUntil,
          quoteDate: parsed.data.quoteDate || new Date().toISOString().slice(0, 10),
          status: parsed.data.status || 'Draft'
        }
      })
      return res.status(201).json({ data: { ...created, freightAmount: Number(created.freightAmount) } })
    }

    if (kind === 'hiring') {
      const schema = z.object({
        transporter: z.string().min(1),
        vehicleNumber: z.string().min(1),
        origin: z.string().optional(),
        destination: z.string().optional(),
        route: z.string().optional(),
        freightAmount: z.union([z.number(), z.string()]),
        advanceAmount: z.union([z.number(), z.string()]).optional(),
        hiringDate: z.string().optional(),
        status: z.string().optional()
      })
      const parsed = schema.safeParse(body)
      if (!parsed.success) return res.status(400).json({ message: 'Invalid hiring note' })
      const freight = typeof parsed.data.freightAmount === 'number' ? parsed.data.freightAmount : parseMoney(String(parsed.data.freightAmount))
      const advance = typeof parsed.data.advanceAmount === 'number' ? parsed.data.advanceAmount : parseMoney(String(parsed.data.advanceAmount ?? 0))
      const count = await prisma.hiringNote.count({ where: { companyId } })
      const origin = parsed.data.origin || ''
      const destination = parsed.data.destination || ''
      const created = await prisma.hiringNote.create({
        data: {
          companyId,
          hiringNumber: `THN-${String(count + 1).padStart(4, '0')}`,
          transporter: parsed.data.transporter,
          vehicleNumber: parsed.data.vehicleNumber,
          origin: origin || null,
          destination: destination || null,
          route: parsed.data.route || `${origin} → ${destination}`,
          freightAmount: freight,
          advanceAmount: advance,
          balanceAmount: Math.max(0, freight - advance),
          hiringDate: parsed.data.hiringDate || new Date().toISOString().slice(0, 10),
          status: parsed.data.status || 'Confirmed'
        }
      })
      return res.status(201).json({
        data: {
          ...created,
          freightAmount: Number(created.freightAmount),
          advanceAmount: Number(created.advanceAmount),
          balanceAmount: Number(created.balanceAmount)
        }
      })
    }

    if (kind === 'memo') {
      const schema = z.object({
        lrNumber: z.string().min(1),
        forwarder: z.string().min(1),
        tripRef: z.string().optional(),
        origin: z.string().optional(),
        destination: z.string().optional(),
        amount: z.union([z.number(), z.string()]),
        terms: z.string().optional(),
        memoDate: z.string().optional(),
        status: z.string().optional()
      })
      const parsed = schema.safeParse(body)
      if (!parsed.success) return res.status(400).json({ message: 'Invalid memo' })
      const count = await prisma.memo.count({ where: { companyId } })
      const created = await prisma.memo.create({
        data: {
          companyId,
          memoNumber: `MEM-${String(count + 1).padStart(4, '0')}`,
          lrNumber: parsed.data.lrNumber,
          forwarder: parsed.data.forwarder,
          tripRef: parsed.data.tripRef || null,
          origin: parsed.data.origin || null,
          destination: parsed.data.destination || null,
          amount: typeof parsed.data.amount === 'number' ? parsed.data.amount : parseMoney(String(parsed.data.amount)),
          terms: parsed.data.terms || 'To Pay',
          memoDate: parsed.data.memoDate || new Date().toISOString().slice(0, 10),
          status: parsed.data.status || 'Issued'
        }
      })
      return res.status(201).json({ data: { ...created, amount: Number(created.amount) } })
    }

    if (kind === 'pod') {
      const schema = z.object({
        tripRef: z.string().optional(),
        lrNumber: z.string().optional(),
        receiver: z.string().min(1),
        deliveryDate: z.string().min(1),
        receivedBy: z.string().optional(),
        condition: z.string().optional(),
        verification: z.string().optional(),
        remarks: z.string().optional()
      })
      const parsed = schema.safeParse(body)
      if (!parsed.success) return res.status(400).json({ message: 'Invalid POD' })
      const count = await prisma.pod.count({ where: { companyId } })
      const created = await prisma.pod.create({
        data: {
          companyId,
          podNumber: `POD-${String(count + 1).padStart(4, '0')}`,
          tripRef: parsed.data.tripRef || null,
          lrNumber: parsed.data.lrNumber || null,
          receiver: parsed.data.receiver,
          deliveryDate: parsed.data.deliveryDate,
          receivedBy: parsed.data.receivedBy || null,
          condition: parsed.data.condition || 'Good',
          verification: parsed.data.verification || 'Pending review',
          remarks: parsed.data.remarks || null
        }
      })
      return res.status(201).json({ data: created })
    }

    const schema = z.object({
      category: z.string().min(1),
      payee: z.string().min(1),
      tripRef: z.string().optional(),
      amount: z.union([z.number(), z.string()]),
      paymentMode: z.string().min(1),
      expenseDate: z.string().min(1),
      remarks: z.string().optional()
    })
    const parsed = schema.safeParse(body)
    if (!parsed.success) return res.status(400).json({ message: 'Invalid expense voucher' })
    const count = await prisma.expense.count({ where: { companyId } })
    const created = await prisma.expense.create({
      data: {
        companyId,
        voucherNumber: `EXP-${String(count + 1).padStart(4, '0')}`,
        category: parsed.data.category,
        payee: parsed.data.payee,
        tripRef: parsed.data.tripRef || null,
        amount: typeof parsed.data.amount === 'number' ? parsed.data.amount : parseMoney(String(parsed.data.amount)),
        paymentMode: parsed.data.paymentMode,
        expenseDate: parsed.data.expenseDate,
        remarks: parsed.data.remarks || null
      }
    })
    return res.status(201).json({ data: { ...created, amount: Number(created.amount) } })
  } catch (error) { next(error) }
})

export default router
