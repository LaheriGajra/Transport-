import { Router } from 'express'
import { z } from 'zod'
import { requireAuth, type AuthRequest } from '../middleware/auth.js'
import { createModule, isModuleKey, listModule } from '../services/modules.js'

const router = Router()
const createSchema = z.object({ values: z.array(z.string()).min(1) })

router.use(requireAuth)

router.get('/:module', async (req: AuthRequest, res, next) => {
  try {
    const module = String(req.params.module)
    if (!isModuleKey(module)) return res.status(404).json({ message: 'Unknown module' })
    const data = await listModule(req.auth!.companyId, module)
    res.json({ data })
  } catch (error) { next(error) }
})

router.post('/:module', async (req: AuthRequest, res, next) => {
  try {
    const module = String(req.params.module)
    if (!isModuleKey(module)) return res.status(404).json({ message: 'Unknown module' })
    const parsed = createSchema.safeParse(req.body)
    if (!parsed.success) return res.status(400).json({ message: 'Invalid record payload' })
    const data = await createModule(req.auth!.companyId, module, parsed.data.values)
    res.status(201).json({ data })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unable to create record'
    if (message.includes('invite flow') || message.includes('Unsupported')) {
      return res.status(400).json({ message })
    }
    next(error)
  }
})

export default router
