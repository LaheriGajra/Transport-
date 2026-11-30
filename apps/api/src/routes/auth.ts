import { Router } from 'express'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { z } from 'zod'
import { prisma } from '../db.js'
import { requireAuth, type AuthRequest } from '../middleware/auth.js'

const router = Router()
const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8)
})
const registerSchema = z.object({
  companyName: z.string().trim().min(2).max(100),
  adminName: z.string().trim().regex(/^[A-Za-z][A-Za-z .']{1,79}$/, 'Admin name must contain letters only'),
  email: z.string().email(),
  password: z.string().min(8).regex(/^(?=.*[A-Za-z])(?=.*\d).+$/, 'Password must include letters and numbers'),
  phone: z.string().regex(/^[6-9]\d{9}$/, 'Enter a valid 10-digit Indian mobile number'),
  logoUrl: z.string().max(3_500_000).optional().nullable()
})

function isLogoDataUrl(value?: string | null) {
  if (!value) return true
  return /^data:image\/(png|jpe?g|webp);base64,/i.test(value) && value.length <= 3_500_000
}

function userPayload(
  user: { id: string; name: string; email: string; role: string; companyId: string },
  company: {
    name: string
    logoUrl?: string | null
    planId?: string | null
    planLabel?: string | null
    planDays?: number | null
    planExpiresAt?: Date | null
  },
  branchName: string | null
) {
  const active = Boolean(company.planExpiresAt && company.planExpiresAt.getTime() > Date.now())
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    companyId: user.companyId,
    companyName: company.name,
    companyLogo: company.logoUrl ?? null,
    branchName,
    subscription: {
      planId: company.planId ?? null,
      planLabel: company.planLabel ?? null,
      planDays: company.planDays ?? null,
      planExpiresAt: company.planExpiresAt ? company.planExpiresAt.toISOString() : null,
      active
    }
  }
}

function issueToken(user: { id: string; companyId: string; role: string }) {
  const secret = process.env.JWT_ACCESS_SECRET
  if (!secret) throw new Error('JWT_ACCESS_SECRET is not configured')
  return jwt.sign(
    { companyId: user.companyId, role: user.role },
    secret,
    { subject: user.id, expiresIn: '12h' }
  )
}

router.post('/register', async (req, res, next) => {
  try {
    const parsed = registerSchema.safeParse({
      ...req.body,
      phone: typeof req.body?.phone === 'string' ? req.body.phone.replace(/\D/g, '').slice(-10) : req.body?.phone
    })
    if (!parsed.success) {
      const first = parsed.error.issues[0]?.message || 'Invalid registration details'
      return res.status(400).json({ message: first, errors: parsed.error.flatten() })
    }

    const email = parsed.data.email.toLowerCase()
    if (!isLogoDataUrl(parsed.data.logoUrl)) {
      return res.status(400).json({ message: 'Logo must be a PNG, JPG or WebP image under 3 MB.' })
    }
    const existing = await prisma.user.findUnique({ where: { email } })
    if (existing) return res.status(409).json({ message: 'This email is already registered. Please sign in.' })

    const passwordHash = await bcrypt.hash(parsed.data.password, 12)
    const company = await prisma.company.create({
      data: {
        name: parsed.data.companyName.trim(),
        email,
        phone: parsed.data.phone,
        productName: 'TransWeb',
        address: '',
        letterheadNote: 'Goods consigned as per declarations. Subject to company terms of carriage.',
        logoUrl: parsed.data.logoUrl || null,
        branches: {
          create: {
            name: 'Head Office',
            code: 'HO',
            city: '—',
            manager: parsed.data.adminName.trim(),
            status: 'Active'
          }
        }
      },
      include: { branches: true }
    })

    const branch = company.branches[0]
    const user = await prisma.user.create({
      data: {
        companyId: company.id,
        branchId: branch?.id,
        name: parsed.data.adminName.trim(),
        email,
        passwordHash,
        role: 'OWNER'
      }
    })

    const accessToken = issueToken(user)
    return res.status(201).json({
      accessToken,
      user: userPayload(user, company, branch?.name ?? null)
    })
  } catch (error) {
    next(error)
  }
})

router.post('/login', async (req, res, next) => {
  try {
    const parsed = loginSchema.safeParse(req.body)
    if (!parsed.success) return res.status(400).json({ message: 'Invalid email or password format' })

    const user = await prisma.user.findUnique({
      where: { email: parsed.data.email.toLowerCase() },
      include: { company: true, branch: true }
    })

    if (!user || !user.isActive || !(await bcrypt.compare(parsed.data.password, user.passwordHash))) {
      return res.status(401).json({ message: 'Email or password is incorrect' })
    }

    let accessToken: string
    try {
      accessToken = issueToken(user)
    } catch {
      return res.status(500).json({ message: 'Server authentication is not configured' })
    }

    return res.json({
      accessToken,
      user: userPayload(user, user.company, user.branch?.name ?? null)
    })
  } catch (error) {
    next(error)
  }
})

router.get('/me', requireAuth, async (req: AuthRequest, res, next) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.auth!.userId },
      include: { company: true, branch: true }
    })
    if (!user) return res.status(404).json({ message: 'User not found' })
    res.json({
      user: userPayload(user, user.company, user.branch?.name ?? null)
    })
  } catch (error) {
    next(error)
  }
})

export default router
