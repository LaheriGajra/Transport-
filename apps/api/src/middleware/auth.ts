import type { Request, Response, NextFunction } from 'express'
import jwt from 'jsonwebtoken'

export type AuthRequest = Request & { auth?: { userId: string; companyId: string; role: string } }

export function requireAuth(req: AuthRequest, res: Response, next: NextFunction) {
  const header = req.headers.authorization
  if (!header?.startsWith('Bearer ')) return res.status(401).json({ message: 'Authentication required' })
  try {
    const secret = process.env.JWT_ACCESS_SECRET
    if (!secret) throw new Error('JWT_ACCESS_SECRET is not configured')
    const payload = jwt.verify(header.slice(7), secret) as { sub: string; companyId: string; role: string }
    req.auth = { userId: payload.sub, companyId: payload.companyId, role: payload.role }
    next()
  } catch {
    return res.status(401).json({ message: 'Invalid or expired access token' })
  }
}
