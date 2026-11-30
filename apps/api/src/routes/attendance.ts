import { Router } from 'express'
import { z } from 'zod'
import { prisma } from '../db.js'
import { requireAuth, type AuthRequest } from '../middleware/auth.js'
import { parseMoney } from '../lib/money.js'

const router = Router()
router.use(requireAuth)

const schema = z.object({
  attendanceDate: z.string().min(1),
  driverName: z.string().min(1),
  vehicleNumber: z.string().optional().nullable(),
  status: z.string().min(1),
  dailyRate: z.union([z.number(), z.string()]).optional(),
  remarks: z.string().optional().nullable()
})

router.get('/', async (req: AuthRequest, res, next) => {
  try {
    const items = await prisma.driverAttendance.findMany({
      where: { companyId: req.auth!.companyId },
      orderBy: { createdAt: 'desc' }
    })
    res.json({ data: items.map((a) => ({ ...a, dailyRate: Number(a.dailyRate) })) })
  } catch (error) { next(error) }
})

router.post('/', async (req: AuthRequest, res, next) => {
  try {
    const parsed = schema.safeParse(req.body)
    if (!parsed.success) return res.status(400).json({ message: 'Invalid attendance data' })
    const companyId = req.auth!.companyId
    const count = await prisma.driverAttendance.count({ where: { companyId } })
    const created = await prisma.driverAttendance.create({
      data: {
        companyId,
        recordNumber: `ATT-${String(count + 1).padStart(4, '0')}`,
        attendanceDate: parsed.data.attendanceDate,
        driverName: parsed.data.driverName.trim(),
        vehicleNumber: parsed.data.vehicleNumber || null,
        status: parsed.data.status,
        dailyRate: typeof parsed.data.dailyRate === 'number'
          ? parsed.data.dailyRate
          : parseMoney(String(parsed.data.dailyRate ?? 0)),
        remarks: parsed.data.remarks || null
      }
    })
    res.status(201).json({ data: { ...created, dailyRate: Number(created.dailyRate) } })
  } catch (error) { next(error) }
})

export default router
