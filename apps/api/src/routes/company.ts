import { Router } from 'express'
import { z } from 'zod'
import { prisma } from '../db.js'
import { requireAuth, type AuthRequest } from '../middleware/auth.js'

const router = Router()
router.use(requireAuth)

const letterheadSchema = z.object({
  name: z.string().min(2).optional(),
  phone: z.string().optional().nullable(),
  gstin: z.string().optional().nullable(),
  address: z.string().optional().nullable(),
  productName: z.string().optional().nullable(),
  letterheadNote: z.string().optional().nullable(),
  logoUrl: z.string().max(3_500_000).optional().nullable()
})

function isLogoDataUrl(value?: string | null) {
  if (value == null || value === '') return true
  return /^data:image\/(png|jpe?g|webp);base64,/i.test(value) && value.length <= 3_500_000
}

function mapLetterhead(company: {
  id: string
  name: string
  email: string
  phone: string | null
  gstin: string | null
  address: string | null
  productName: string
  letterheadNote: string | null
  logoUrl: string | null
}) {
  return {
    id: company.id,
    name: company.name,
    email: company.email,
    phone: company.phone,
    gstin: company.gstin,
    address: company.address,
    productName: company.productName,
    letterheadNote: company.letterheadNote,
    logoUrl: company.logoUrl
  }
}

router.get('/letterhead', async (req: AuthRequest, res, next) => {
  try {
    const company = await prisma.company.findUnique({ where: { id: req.auth!.companyId } })
    if (!company) return res.status(404).json({ message: 'Company not found' })
    res.json({ data: mapLetterhead(company) })
  } catch (error) { next(error) }
})

router.patch('/letterhead', async (req: AuthRequest, res, next) => {
  try {
    const parsed = letterheadSchema.safeParse(req.body)
    if (!parsed.success) return res.status(400).json({ message: 'Invalid letterhead data' })
    if (!isLogoDataUrl(parsed.data.logoUrl)) {
      return res.status(400).json({ message: 'Logo must be a PNG, JPG or WebP image under 3 MB.' })
    }
    const company = await prisma.company.update({
      where: { id: req.auth!.companyId },
      data: {
        name: parsed.data.name,
        phone: parsed.data.phone,
        gstin: parsed.data.gstin,
        address: parsed.data.address,
        productName: parsed.data.productName ?? undefined,
        letterheadNote: parsed.data.letterheadNote,
        ...(parsed.data.logoUrl !== undefined ? { logoUrl: parsed.data.logoUrl || null } : {})
      }
    })
    res.json({ data: mapLetterhead(company) })
  } catch (error) { next(error) }
})

export default router
