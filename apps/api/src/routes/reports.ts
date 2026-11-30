import { Router } from 'express'
import { prisma } from '../db.js'
import { requireAuth, type AuthRequest } from '../middleware/auth.js'

const router = Router()
router.use(requireAuth)

router.get('/summary', async (req: AuthRequest, res, next) => {
  try {
    const companyId = req.auth!.companyId
    const [bilties, invoices, loadingSlips, payments, expenses] = await Promise.all([
      prisma.bilty.findMany({ where: { companyId }, orderBy: { createdAt: 'desc' } }),
      prisma.invoice.findMany({ where: { companyId }, orderBy: { createdAt: 'desc' } }),
      prisma.loadingSlip.findMany({ where: { companyId }, orderBy: { createdAt: 'desc' } }),
      prisma.payment.findMany({ where: { companyId }, orderBy: { createdAt: 'desc' } }),
      prisma.expense.findMany({ where: { companyId }, orderBy: { createdAt: 'desc' } })
    ])

    const freightTotal = bilties.reduce((s, b) => s + Number(b.freight), 0)
    const invoiceTotal = invoices.reduce((s, i) => s + Number(i.total), 0)
    const taxTotal = invoices.reduce((s, i) => s + Number(i.taxAmount), 0)
    const receivedTotal = payments
      .filter((p) => p.direction === 'RECEIVABLE')
      .reduce((s, p) => s + Number(p.amount), 0)
    const paidTotal = payments
      .filter((p) => p.direction === 'PAYABLE')
      .reduce((s, p) => s + Number(p.amount), 0)

    res.json({
      data: {
        stats: {
          lrCount: bilties.length,
          invoiceCount: invoices.length,
          loadingCount: loadingSlips.length,
          freightTotal,
          invoiceTotal,
          taxTotal,
          receivedTotal,
          paidTotal,
          expenseTotal: expenses.reduce((s, e) => s + Number(e.amount), 0)
        },
        bilties: bilties.map((b) => ({
          lrNumber: b.lrNumber,
          date: b.issueDate,
          consignor: b.consignor,
          route: `${b.origin ?? '—'} → ${b.destination ?? '—'}`,
          truck: b.truck,
          freight: Number(b.freight),
          status: b.status,
          billed: b.billed
        })),
        invoices: invoices.map((i) => ({
          invoiceNumber: i.invoiceNumber,
          date: i.issueDate,
          customer: i.customerName,
          total: Number(i.total),
          tax: Number(i.taxAmount),
          received: Number(i.received),
          status: i.status
        })),
        loadingSlips: loadingSlips.map((l) => ({
          slipNumber: l.slipNumber,
          date: l.slipDate,
          party: l.party,
          vehicle: l.vehicleNumber,
          status: l.status
        }))
      }
    })
  } catch (error) { next(error) }
})

export default router
