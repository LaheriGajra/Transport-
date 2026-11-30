import { Router } from 'express'
import { z } from 'zod'
import { prisma } from '../db.js'
import { requireAuth, type AuthRequest } from '../middleware/auth.js'
import { parseMoney } from '../lib/money.js'
import { addLedgerEntry } from '../lib/ledger.js'

const router = Router()
router.use(requireAuth)

router.get('/directory', async (req: AuthRequest, res, next) => {
  try {
    const q = typeof req.query.q === 'string' ? req.query.q.toLowerCase() : ''
    const items = await prisma.directoryEntry.findMany({
      where: { companyId: req.auth!.companyId },
      orderBy: { createdAt: 'desc' }
    })
    const data = q
      ? items.filter((i) => `${i.name} ${i.city} ${i.state} ${i.routes} ${i.entryType}`.toLowerCase().includes(q))
      : items
    res.json({ data })
  } catch (error) { next(error) }
})

router.post('/directory', async (req: AuthRequest, res, next) => {
  try {
    const schema = z.object({
      name: z.string().min(1),
      entryType: z.string().min(1),
      city: z.string().optional(),
      state: z.string().optional(),
      phone: z.string().optional(),
      routes: z.string().optional(),
      notes: z.string().optional()
    })
    const parsed = schema.safeParse(req.body)
    if (!parsed.success) return res.status(400).json({ message: 'Invalid directory entry' })
    const companyId = req.auth!.companyId
    const count = await prisma.directoryEntry.count({ where: { companyId } })
    const created = await prisma.directoryEntry.create({
      data: {
        companyId,
        entryCode: `DIR-${String(count + 1).padStart(3, '0')}`,
        ...parsed.data
      }
    })
    res.status(201).json({ data: created })
  } catch (error) { next(error) }
})

router.get('/posts', async (req: AuthRequest, res, next) => {
  try {
    const items = await prisma.marketplacePost.findMany({
      where: { companyId: req.auth!.companyId },
      include: { bids: { orderBy: { createdAt: 'desc' } } },
      orderBy: { createdAt: 'desc' }
    })
    res.json({
      data: items.map((p) => ({
        ...p,
        rate: Number(p.rate),
        bids: p.bids.map((b) => ({ ...b, amount: Number(b.amount) }))
      }))
    })
  } catch (error) { next(error) }
})

router.post('/posts', async (req: AuthRequest, res, next) => {
  try {
    const schema = z.object({
      postType: z.enum(['LOAD', 'TRUCK']),
      origin: z.string().min(1),
      destination: z.string().min(1),
      vehicleType: z.string().optional(),
      material: z.string().optional(),
      rate: z.union([z.number(), z.string()]).optional(),
      contactName: z.string().optional(),
      contactPhone: z.string().optional(),
      notes: z.string().optional()
    })
    const parsed = schema.safeParse(req.body)
    if (!parsed.success) return res.status(400).json({ message: 'Invalid marketplace post' })
    const companyId = req.auth!.companyId
    const count = await prisma.marketplacePost.count({ where: { companyId } })
    const created = await prisma.marketplacePost.create({
      data: {
        companyId,
        postNumber: `POST-${String(count + 1).padStart(4, '0')}`,
        postType: parsed.data.postType,
        origin: parsed.data.origin,
        destination: parsed.data.destination,
        vehicleType: parsed.data.vehicleType || null,
        material: parsed.data.material || null,
        rate: typeof parsed.data.rate === 'number' ? parsed.data.rate : parseMoney(String(parsed.data.rate ?? 0)),
        contactName: parsed.data.contactName || null,
        contactPhone: parsed.data.contactPhone || null,
        notes: parsed.data.notes || null
      }
    })
    res.status(201).json({ data: { ...created, rate: Number(created.rate), bids: [] } })
  } catch (error) { next(error) }
})

router.post('/posts/:id/bids', async (req: AuthRequest, res, next) => {
  try {
    const schema = z.object({
      bidderName: z.string().min(1),
      amount: z.union([z.number(), z.string()]),
      note: z.string().optional()
    })
    const parsed = schema.safeParse(req.body)
    if (!parsed.success) return res.status(400).json({ message: 'Enter bidder name and amount' })
    const companyId = req.auth!.companyId
    const post = await prisma.marketplacePost.findFirst({
      where: { id: req.params.id, companyId }
    })
    if (!post) return res.status(404).json({ message: 'Post not found' })
    if (post.status !== 'Open') return res.status(400).json({ message: 'This post is no longer open for bids' })
    const amount = typeof parsed.data.amount === 'number' ? parsed.data.amount : parseMoney(String(parsed.data.amount))
    if (amount <= 0) return res.status(400).json({ message: 'Enter a valid bid amount' })
    const bid = await prisma.marketplaceBid.create({
      data: {
        companyId,
        postId: post.id,
        bidderName: parsed.data.bidderName.trim(),
        amount,
        note: parsed.data.note?.trim() || null
      }
    })
    res.status(201).json({ data: { ...bid, amount: Number(bid.amount) } })
  } catch (error) { next(error) }
})

router.post('/posts/:postId/bids/:bidId/accept', async (req: AuthRequest, res, next) => {
  try {
    const companyId = req.auth!.companyId
    const post = await prisma.marketplacePost.findFirst({
      where: { id: req.params.postId, companyId },
      include: { bids: true }
    })
    if (!post) return res.status(404).json({ message: 'Post not found' })
    const bid = post.bids.find((b) => b.id === req.params.bidId)
    if (!bid) return res.status(404).json({ message: 'Bid not found' })

    await prisma.$transaction([
      prisma.marketplaceBid.update({ where: { id: bid.id }, data: { status: 'Accepted' } }),
      prisma.marketplaceBid.updateMany({
        where: { postId: post.id, id: { not: bid.id }, status: 'Pending' },
        data: { status: 'Rejected' }
      }),
      prisma.marketplacePost.update({
        where: { id: post.id },
        data: { status: 'Booked', rate: bid.amount }
      })
    ])

    const updated = await prisma.marketplacePost.findFirst({
      where: { id: post.id },
      include: { bids: { orderBy: { createdAt: 'desc' } } }
    })
    res.json({
      data: updated
        ? {
            ...updated,
            rate: Number(updated.rate),
            bids: updated.bids.map((b) => ({ ...b, amount: Number(b.amount) }))
          }
        : null
    })
  } catch (error) { next(error) }
})

router.get('/credit-notes', async (req: AuthRequest, res, next) => {
  try {
    const items = await prisma.creditDebitNote.findMany({
      where: { companyId: req.auth!.companyId },
      orderBy: { createdAt: 'desc' }
    })
    res.json({ data: items.map((n) => ({ ...n, amount: Number(n.amount) })) })
  } catch (error) { next(error) }
})

router.post('/credit-notes', async (req: AuthRequest, res, next) => {
  try {
    const schema = z.object({
      noteType: z.enum(['CREDIT', 'DEBIT']),
      partyName: z.string().min(1),
      amount: z.union([z.number(), z.string()]),
      reason: z.string().optional(),
      reference: z.string().optional(),
      noteDate: z.string().optional()
    })
    const parsed = schema.safeParse(req.body)
    if (!parsed.success) return res.status(400).json({ message: 'Invalid credit/debit note' })
    const companyId = req.auth!.companyId
    const amount = typeof parsed.data.amount === 'number' ? parsed.data.amount : parseMoney(String(parsed.data.amount))
    const count = await prisma.creditDebitNote.count({ where: { companyId } })
    const prefix = parsed.data.noteType === 'CREDIT' ? 'CN' : 'DN'
    const created = await prisma.creditDebitNote.create({
      data: {
        companyId,
        noteNumber: `${prefix}-${String(count + 1).padStart(4, '0')}`,
        noteType: parsed.data.noteType,
        partyName: parsed.data.partyName,
        amount,
        reason: parsed.data.reason || null,
        reference: parsed.data.reference || null,
        noteDate: parsed.data.noteDate || new Date().toISOString().slice(0, 10)
      }
    })
    await addLedgerEntry({
      companyId,
      party: parsed.data.partyName,
      partyType: 'CUSTOMER',
      reference: created.noteNumber,
      debit: parsed.data.noteType === 'DEBIT' ? amount : undefined,
      credit: parsed.data.noteType === 'CREDIT' ? amount : undefined,
      balanceHint: amount
    })
    res.status(201).json({ data: { ...created, amount: Number(created.amount) } })
  } catch (error) { next(error) }
})

export default router
