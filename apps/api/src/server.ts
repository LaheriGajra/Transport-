import 'dotenv/config'
import path from 'path'
import fs from 'fs'
import { fileURLToPath } from 'url'
import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import { prisma } from './db.js'
import authRoutes from './routes/auth.js'
import tripRoutes from './routes/trips.js'
import moduleRoutes from './routes/modules.js'
import dashboardRoutes from './routes/dashboard.js'
import biltyRoutes from './routes/bilties.js'
import documentRoutes from './routes/documents.js'
import companyRoutes from './routes/company.js'
import attendanceRoutes from './routes/attendance.js'
import reportRoutes from './routes/reports.js'
import opsdocRoutes from './routes/opsdocs.js'
import networkRoutes from './routes/network.js'
import trackingRoutes from './routes/tracking.js'
import publicRoutes from './routes/public.js'
import paymentRoutes from './routes/payments.js'
import ewayRoutes from './routes/eway.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const app = express()

const webOrigins = (process.env.WEB_ORIGIN || 'http://localhost:5173')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean)

app.use(helmet({
  contentSecurityPolicy: false
}))
app.use(cors({
  origin(origin, cb) {
    if (!origin || webOrigins.includes('*') || webOrigins.includes(origin)) return cb(null, true)
    return cb(null, false)
  }
}))
app.use(express.json({ limit: '4mb' }))

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', service: 'TransWeb API', timestamp: new Date().toISOString() })
})

app.use('/api/auth', authRoutes)
app.use('/api/trips', tripRoutes)
app.use('/api/modules', moduleRoutes)
app.use('/api/dashboard', dashboardRoutes)
app.use('/api/bilties', biltyRoutes)
app.use('/api/documents', documentRoutes)
app.use('/api/company', companyRoutes)
app.use('/api/attendance', attendanceRoutes)
app.use('/api/reports', reportRoutes)
app.use('/api/opsdocs', opsdocRoutes)
app.use('/api/network', networkRoutes)
app.use('/api/tracking', trackingRoutes)
app.use('/api/public', publicRoutes)
app.use('/api/payments', paymentRoutes)
app.use('/api/eway', ewayRoutes)

app.use((err: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error(err)
  res.status(500).json({ message: 'Unexpected server error' })
})

/** Production: serve built marketing + desk from apps/web/dist (same free URL as API). */
const webDistCandidates = [
  path.resolve(__dirname, '../web/dist'),
  path.resolve(__dirname, '../../web/dist'),
  path.resolve(process.cwd(), '../web/dist'),
  path.resolve(process.cwd(), 'apps/web/dist'),
  path.resolve(process.cwd(), 'web/dist')
]
const webDist = webDistCandidates.find((dir) => fs.existsSync(path.join(dir, 'index.html')))
if (webDist) {
  app.use(express.static(webDist, { index: false, maxAge: '1h' }))
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api')) return next()
    res.sendFile(path.join(webDist, 'index.html'))
  })
}

const port = Number(process.env.PORT ?? 4000)
app.listen(port, () => {
  console.log(`TransWeb API listening on http://localhost:${port}`)
  if (webDist) console.log(`Serving website from ${webDist}`)
})

process.on('SIGINT', async () => {
  await prisma.$disconnect()
  process.exit(0)
})
