import { Router } from 'express'
import { z } from 'zod'
import { prisma } from '../db.js'
import { requireAuth, type AuthRequest } from '../middleware/auth.js'
import { addLedgerEntry } from '../lib/ledger.js'
import { parseMoney } from '../lib/money.js'

const router = Router()
router.use(requireAuth)

function todayIso() {
  return new Date().toISOString().slice(0, 10)
}

function todayLabel() {
  return new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
}

const invoiceFromLrsSchema = z.object({
  biltyIds: z.array(z.string()).min(1),
  customerName: z.string().optional(),
  taxAmount: z.number().nonnegative().optional(),
  issueDate: z.string().optional()
})

router.post('/invoices/from-bilties', async (req: AuthRequest, res, next) => {
  try {
    const parsed = invoiceFromLrsSchema.safeParse(req.body)
    if (!parsed.success) return res.status(400).json({ message: 'Select at least one unbilled lorry receipt' })

    const companyId = req.auth!.companyId
    const bilties = await prisma.bilty.findMany({
      where: { companyId, id: { in: parsed.data.biltyIds }, billed: false }
    })
    if (bilties.length === 0) return res.status(400).json({ message: 'No unbilled lorry receipts found' })

    const subtotal = bilties.reduce((sum, b) => sum + Number(b.freight), 0)
    const taxAmount = parsed.data.taxAmount ?? 0
    const total = subtotal + taxAmount
    const customerName = parsed.data.customerName?.trim() || bilties[0].consignor
    const count = await prisma.invoice.count({ where: { companyId } })
    const invoiceNumber = `OVT/${new Date().getFullYear().toString().slice(-2)}-${String(Number(new Date().getFullYear().toString().slice(-2)) + 1).padStart(2, '0')}/${String(count + 1).padStart(3, '0')}`

    const customer = await prisma.customer.findFirst({ where: { companyId, name: customerName } })

    const invoice = await prisma.invoice.create({
      data: {
        companyId,
        customerId: customer?.id,
        invoiceNumber,
        customerName,
        tripRef: bilties.map((b) => b.tripRef).filter(Boolean).join(', ') || null,
        issueDate: parsed.data.issueDate || todayLabel(),
        subtotal,
        taxAmount,
        total,
        status: 'SENT',
        biltyLinks: {
          create: bilties.map((b) => ({ biltyId: b.id }))
        }
      },
      include: { biltyLinks: { include: { bilty: true } } }
    })

    await prisma.bilty.updateMany({
      where: { id: { in: bilties.map((b) => b.id) } },
      data: { billed: true, invoiceRef: invoiceNumber, status: 'Billed' }
    })

    if (customer) {
      const outstanding = Number(customer.outstanding) + total
      await prisma.customer.update({ where: { id: customer.id }, data: { outstanding } })
      await addLedgerEntry({
        companyId,
        party: customerName,
        partyType: 'CUSTOMER',
        reference: invoiceNumber,
        debit: total,
        balanceHint: outstanding
      })
    } else {
      await addLedgerEntry({
        companyId,
        party: customerName,
        partyType: 'CUSTOMER',
        reference: invoiceNumber,
        debit: total,
        balanceHint: total
      })
    }

    res.status(201).json({
      data: {
        ...invoice,
        subtotal: Number(invoice.subtotal),
        taxAmount: Number(invoice.taxAmount),
        total: Number(invoice.total),
        received: Number(invoice.received),
        bilties: invoice.biltyLinks.map((l) => l.bilty)
      }
    })
  } catch (error) { next(error) }
})

const paymentDocSchema = z.object({
  partyName: z.string().min(1),
  amount: z.union([z.number(), z.string()]),
  mode: z.string().min(1),
  paymentDate: z.string().optional(),
  tripRef: z.string().optional().nullable(),
  lrNumber: z.string().optional().nullable(),
  invoiceRef: z.string().optional().nullable(),
  reference: z.string().optional().nullable(),
  note: z.string().optional().nullable()
})

async function createPaymentDoc(
  req: AuthRequest,
  res: import('express').Response,
  next: import('express').NextFunction,
  direction: 'RECEIVABLE' | 'PAYABLE',
  docType: 'PAYMENT_RECEIPT' | 'PAID_ADVICE'
) {
  try {
    const parsed = paymentDocSchema.safeParse(req.body)
    if (!parsed.success) return res.status(400).json({ message: 'Enter party and a valid amount' })
    const companyId = req.auth!.companyId
    const amount = typeof parsed.data.amount === 'number' ? parsed.data.amount : parseMoney(String(parsed.data.amount))
    if (amount <= 0) return res.status(400).json({ message: 'Enter a valid amount' })

    const count = await prisma.payment.count({ where: { companyId } })
    const paymentNumber = `${docType === 'PAYMENT_RECEIPT' ? 'RCP' : 'ADV'}-${String(count + 1).padStart(4, '0')}`

    const payment = await prisma.payment.create({
      data: {
        companyId,
        paymentNumber,
        direction,
        docType,
        partyName: parsed.data.partyName.trim(),
        amount,
        mode: parsed.data.mode,
        paymentDate: parsed.data.paymentDate || todayIso(),
        tripRef: parsed.data.tripRef || null,
        lrNumber: parsed.data.lrNumber || null,
        invoiceRef: parsed.data.invoiceRef || null,
        reference: parsed.data.reference || null,
        note: parsed.data.note || null,
        status: direction === 'RECEIVABLE' ? 'PAID' : 'PAID'
      }
    })

    if (direction === 'RECEIVABLE') {
      const customer = await prisma.customer.findFirst({ where: { companyId, name: payment.partyName } })
      if (customer) {
        const outstanding = Math.max(0, Number(customer.outstanding) - amount)
        await prisma.customer.update({ where: { id: customer.id }, data: { outstanding } })
        await addLedgerEntry({
          companyId,
          party: payment.partyName,
          partyType: 'CUSTOMER',
          reference: payment.paymentNumber,
          credit: amount,
          balanceHint: outstanding
        })
      } else {
        await addLedgerEntry({
          companyId,
          party: payment.partyName,
          partyType: 'CUSTOMER',
          reference: payment.paymentNumber,
          credit: amount
        })
      }
      if (parsed.data.invoiceRef) {
        const invoice = await prisma.invoice.findFirst({
          where: { companyId, invoiceNumber: parsed.data.invoiceRef }
        })
        if (invoice) {
          const received = Math.min(Number(invoice.total), Number(invoice.received) + amount)
          await prisma.invoice.update({
            where: { id: invoice.id },
            data: {
              received,
              status: received >= Number(invoice.total) ? 'PAID' : 'PARTIALLY_PAID'
            }
          })
        }
      }
    } else {
      const transporter = await prisma.transporter.findFirst({ where: { companyId, name: payment.partyName } })
      if (transporter) {
        const payable = Math.max(0, Number(transporter.payable) - amount)
        await prisma.transporter.update({ where: { id: transporter.id }, data: { payable } })
        await addLedgerEntry({
          companyId,
          party: payment.partyName,
          partyType: 'TRANSPORTER',
          reference: payment.paymentNumber,
          debit: amount,
          balanceHint: payable
        })
      } else {
        await addLedgerEntry({
          companyId,
          party: payment.partyName,
          partyType: 'TRANSPORTER',
          reference: payment.paymentNumber,
          debit: amount
        })
      }
    }

    res.status(201).json({
      data: {
        ...payment,
        amount: Number(payment.amount)
      }
    })
  } catch (error) { next(error) }
}

router.post('/payment-receipts', (req, res, next) => createPaymentDoc(req, res, next, 'RECEIVABLE', 'PAYMENT_RECEIPT'))
router.post('/paid-advice', (req, res, next) => createPaymentDoc(req, res, next, 'PAYABLE', 'PAID_ADVICE'))

router.get('/payment-docs', async (req: AuthRequest, res, next) => {
  try {
    const docType = typeof req.query.type === 'string' ? req.query.type : undefined
    const items = await prisma.payment.findMany({
      where: {
        companyId: req.auth!.companyId,
        ...(docType ? { docType } : { docType: { in: ['PAYMENT_RECEIPT', 'PAID_ADVICE', 'PAYMENT'] } })
      },
      orderBy: { createdAt: 'desc' }
    })
    res.json({
      data: items.map((p) => ({ ...p, amount: Number(p.amount) }))
    })
  } catch (error) { next(error) }
})

router.get('/payment-docs/:id', async (req: AuthRequest, res, next) => {
  try {
    const item = await prisma.payment.findFirst({
      where: { id: req.params.id, companyId: req.auth!.companyId }
    })
    if (!item) return res.status(404).json({ message: 'Payment document not found' })
    res.json({ data: { ...item, amount: Number(item.amount) } })
  } catch (error) { next(error) }
})

export default router
