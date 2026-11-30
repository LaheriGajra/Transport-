import { Router } from 'express'
import { requireAuth, type AuthRequest } from '../middleware/auth.js'
import { getDashboard } from '../services/modules.js'

const router = Router()
router.use(requireAuth)

router.get('/', async (req: AuthRequest, res, next) => {
  try {
    const data = await getDashboard(req.auth!.companyId)
    res.json({ data })
  } catch (error) { next(error) }
})

export default router
