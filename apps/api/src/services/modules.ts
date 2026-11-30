import bcrypt from 'bcryptjs'
import { prisma } from '../db.js'
import { formatInr, nextNumber, parseMoney, statusLabel, toTripStatus } from '../lib/money.js'
import type { UserRole } from '@prisma/client'

export type RecordItem = { id: string; [key: string]: string }
export const MODULE_KEYS = [
  'trips', 'bookings', 'quotations', 'customers', 'transporters', 'fleet',
  'loading', 'bilty', 'hiring', 'memo', 'pod', 'invoices', 'payments',
  'expenses', 'ledgers', 'tracking', 'reports', 'branches', 'users'
] as const
export type ModuleKey = (typeof MODULE_KEYS)[number]

export function isModuleKey(value: string): value is ModuleKey {
  return (MODULE_KEYS as readonly string[]).includes(value)
}

function row(id: string, values: string[]): RecordItem {
  return { id, ...Object.fromEntries(values.map((v, i) => [String(i), v])) }
}

export async function listModule(companyId: string, module: ModuleKey): Promise<RecordItem[]> {
  switch (module) {
    case 'trips': {
      const items = await prisma.trip.findMany({ where: { companyId }, orderBy: { createdAt: 'desc' } })
      return items.map((t) => row(t.tripNumber, [
        t.customerName ?? '—',
        `${t.origin} → ${t.destination}`,
        t.vehicleNumber ?? '—',
        statusLabel(t.status),
        formatInr(t.freightAmount)
      ]))
    }
    case 'bookings': {
      const items = await prisma.booking.findMany({ where: { companyId }, orderBy: { createdAt: 'desc' } })
      return items.map((b) => row(b.bookingNumber, [b.customer, `${b.origin} → ${b.destination}`, b.requestedDate, b.status]))
    }
    case 'quotations': {
      const items = await prisma.quotation.findMany({ where: { companyId }, orderBy: { createdAt: 'desc' } })
      return items.map((q) => row(q.quoteNumber, [q.customer, q.route, formatInr(q.freightAmount), q.validUntil, q.status]))
    }
    case 'customers': {
      const items = await prisma.customer.findMany({ where: { companyId }, orderBy: { createdAt: 'desc' } })
      return items.map((c) => row(c.code, [c.name, c.city ?? '—', c.gstin ?? '—', c.phone ?? '—', formatInr(c.outstanding)]))
    }
    case 'transporters': {
      const items = await prisma.transporter.findMany({ where: { companyId }, orderBy: { createdAt: 'desc' } })
      return items.map((t) => row(t.code, [t.name, t.city ?? '—', t.phone ?? '—', formatInr(t.payable)]))
    }
    case 'fleet': {
      const items = await prisma.vehicle.findMany({ where: { companyId }, orderBy: { createdAt: 'desc' } })
      return items.map((v) => row(v.code, [v.vehicleNumber, v.vehicleType, v.driverName ?? '—', v.capacityTons ?? '—', v.status]))
    }
    case 'loading': {
      const items = await prisma.loadingSlip.findMany({ where: { companyId }, orderBy: { createdAt: 'desc' } })
      return items.map((l) => row(l.slipNumber, [l.tripRef, l.vehicleNumber, l.loadingPoint, l.material ?? '—', l.status]))
    }
    case 'bilty': {
      const items = await prisma.bilty.findMany({ where: { companyId }, orderBy: { createdAt: 'desc' } })
      return items.map((b) => row(b.lrNumber, [
        b.tripRef ?? '—',
        b.consignor,
        b.consignee,
        b.issueDate ?? '—',
        formatInr(b.freight),
        b.status
      ]))
    }
    case 'hiring': {
      const items = await prisma.hiringNote.findMany({ where: { companyId }, orderBy: { createdAt: 'desc' } })
      return items.map((h) => row(h.hiringNumber, [h.transporter, h.vehicleNumber, h.route, formatInr(h.freightAmount), formatInr(h.balanceAmount)]))
    }
    case 'memo': {
      const items = await prisma.memo.findMany({ where: { companyId }, orderBy: { createdAt: 'desc' } })
      return items.map((m) => row(m.memoNumber, [m.tripRef, m.forwarder, m.lrNumber, formatInr(m.amount), m.status]))
    }
    case 'pod': {
      const items = await prisma.pod.findMany({ where: { companyId }, orderBy: { createdAt: 'desc' } })
      return items.map((p) => row(p.podNumber, [p.tripRef, p.receiver, p.deliveryDate, p.verification]))
    }
    case 'invoices': {
      const items = await prisma.invoice.findMany({ where: { companyId }, orderBy: { createdAt: 'desc' } })
      return items.map((i) => row(i.invoiceNumber, [i.customerName, i.tripRef ?? '—', i.issueDate, formatInr(i.total), statusLabel(i.status)]))
    }
    case 'payments': {
      const items = await prisma.payment.findMany({ where: { companyId }, orderBy: { createdAt: 'desc' } })
      return items.map((p) => row(p.paymentNumber, [p.partyName, p.tripRef ?? '—', p.paymentDate ?? '—', formatInr(p.amount), p.mode, statusLabel(p.status)]))
    }
    case 'expenses': {
      const items = await prisma.expense.findMany({ where: { companyId }, orderBy: { createdAt: 'desc' } })
      return items.map((e) => row(e.voucherNumber, [e.category, e.tripRef ?? '—', e.payee, e.expenseDate, formatInr(e.amount)]))
    }
    case 'ledgers': {
      const items = await prisma.ledgerEntry.findMany({ where: { companyId }, orderBy: { createdAt: 'desc' } })
      return items.map((l) => row(l.entryNumber, [l.entryDate, l.party, l.reference, l.debit, l.credit, l.balance]))
    }
    case 'tracking': {
      const items = await prisma.trackingDevice.findMany({ where: { companyId }, orderBy: { createdAt: 'desc' } })
      return items.map((t) => {
        const staleMs = t.lastSeenAt ? Date.now() - t.lastSeenAt.getTime() : null
        const live = staleMs != null && staleMs < 5 * 60 * 1000 && t.latitude != null
        const status = live ? 'LIVE' : t.latitude == null ? 'OFFLINE' : 'STALE'
        return row(t.deviceCode, [
          t.vehicleNumber,
          t.driverName ?? '—',
          t.tripRef ?? '—',
          t.lastUpdate ?? 'Never',
          t.location ?? 'No GPS yet',
          status
        ])
      })
    }
    case 'reports': {
      const items = await prisma.report.findMany({ where: { companyId }, orderBy: { createdAt: 'desc' } })
      return items.map((r) => row(r.reportCode, [r.name, r.description, r.period, r.action]))
    }
    case 'branches': {
      const items = await prisma.branch.findMany({ where: { companyId }, orderBy: { createdAt: 'desc' } })
      return items.map((b) => row(`BR-${b.code}`, [b.name, b.code, b.city, b.manager ?? '—', b.status]))
    }
    case 'users': {
      const items = await prisma.user.findMany({
        where: { companyId },
        include: { branch: true },
        orderBy: { createdAt: 'desc' }
      })
      return items.map((u, idx) => row(`USR-${String(idx + 1).padStart(2, '0')}`, [
        u.name,
        u.email,
        statusLabel(u.role),
        u.branch?.name ?? '—',
        u.isActive ? 'Active' : 'Inactive'
      ]))
    }
    default:
      return []
  }
}

export async function createModule(companyId: string, module: ModuleKey, values: string[]): Promise<RecordItem> {
  const v = (i: number) => (values[i] ?? '').trim() || '—'

  switch (module) {
    case 'trips': {
      const count = await prisma.trip.count({ where: { companyId } })
      const tripNumber = nextNumber('TRP', count)
      const created = await prisma.trip.create({
        data: {
          companyId,
          tripNumber,
          customerName: v(0),
          origin: v(1),
          destination: v(2),
          vehicleNumber: v(3),
          freightAmount: parseMoney(v(4)),
          status: 'BOOKED',
          progress: 5
        }
      })
      return row(created.tripNumber, [
        created.customerName ?? '—',
        `${created.origin} → ${created.destination}`,
        created.vehicleNumber ?? '—',
        statusLabel(created.status),
        formatInr(created.freightAmount)
      ])
    }
    case 'bookings': {
      const count = await prisma.booking.count({ where: { companyId } })
      const bookingNumber = nextNumber('BKG', count)
      const created = await prisma.booking.create({
        data: {
          companyId,
          bookingNumber,
          customer: v(0),
          origin: v(1),
          destination: v(2),
          requestedDate: v(3),
          status: 'Pending'
        }
      })
      return row(created.bookingNumber, [created.customer, `${created.origin} → ${created.destination}`, created.requestedDate, created.status])
    }
    case 'quotations': {
      const count = await prisma.quotation.count({ where: { companyId } })
      const quoteNumber = nextNumber('QTN', count)
      const created = await prisma.quotation.create({
        data: {
          companyId,
          quoteNumber,
          customer: v(0),
          route: v(1),
          freightAmount: parseMoney(v(2)),
          validUntil: v(3),
          status: 'Sent'
        }
      })
      return row(created.quoteNumber, [created.customer, created.route, formatInr(created.freightAmount), created.validUntil, created.status])
    }
    case 'customers': {
      const name = v(0)
      if (!name || name === '—') throw new Error('Business name is required')
      const count = await prisma.customer.count({ where: { companyId } })
      const code = `CUS-${String(count + 1).padStart(2, '0')}`
      const created = await prisma.customer.create({
        data: {
          companyId,
          code,
          name,
          city: v(1) === '—' ? null : v(1),
          gstin: v(2) === '—' ? null : v(2),
          phone: v(3) === '—' ? null : v(3),
          contactPerson: v(3) === '—' ? null : v(3)
        }
      })
      return row(created.code, [created.name, created.city ?? '—', created.gstin ?? '—', created.phone ?? '—', formatInr(created.outstanding)])
    }
    case 'transporters': {
      const name = v(0)
      if (!name || name === '—') throw new Error('Business name is required')
      const count = await prisma.transporter.count({ where: { companyId } })
      const code = `TRN-${String(count + 1).padStart(2, '0')}`
      const created = await prisma.transporter.create({
        data: {
          companyId,
          code,
          name,
          city: v(1) === '—' ? null : v(1),
          gstin: v(2) === '—' ? null : v(2),
          phone: v(3) === '—' ? null : v(3),
          contactPerson: v(3) === '—' ? null : v(3)
        }
      })
      return row(created.code, [created.name, created.city ?? '—', created.phone ?? '—', formatInr(created.payable)])
    }
    case 'fleet': {
      const count = await prisma.vehicle.count({ where: { companyId } })
      const code = `VEH-${String(count + 1).padStart(2, '0')}`
      const created = await prisma.vehicle.create({
        data: {
          companyId,
          code,
          vehicleNumber: v(0),
          vehicleType: v(1),
          driverName: v(2),
          capacityTons: v(3),
          status: 'Available'
        }
      })
      return row(created.code, [created.vehicleNumber, created.vehicleType, created.driverName ?? '—', created.capacityTons ?? '—', created.status])
    }
    case 'loading': {
      const count = await prisma.loadingSlip.count({ where: { companyId } })
      const slipNumber = nextNumber('LDS', count)
      const created = await prisma.loadingSlip.create({
        data: {
          companyId,
          slipNumber,
          tripRef: v(0),
          vehicleNumber: v(1),
          loadingPoint: v(2),
          material: v(3),
          quantity: v(4),
          status: 'Loading'
        }
      })
      return row(created.slipNumber, [created.tripRef, created.vehicleNumber, created.loadingPoint, created.material ?? '—', created.status])
    }
    case 'bilty': {
      const count = await prisma.bilty.count({ where: { companyId } })
      const year = new Date().getFullYear().toString().slice(-2)
      const lrNumber = `OVT/LR/${year}-${String(Number(year) + 1).padStart(2, '0')}/${String(count + 1).padStart(3, '0')}`
      const created = await prisma.bilty.create({
        data: {
          companyId,
          lrNumber,
          tripRef: v(0),
          consignor: v(1),
          consignee: v(2),
          goodsDesc: v(3),
          packages: v(4),
          freight: parseMoney(v(5)),
          issueDate: new Date().toISOString().slice(0, 10),
          status: 'Issued'
        }
      })
      return row(created.lrNumber, [
        created.tripRef ?? '—',
        created.consignor,
        created.consignee,
        created.issueDate ?? '—',
        formatInr(created.freight),
        created.status
      ])
    }
    case 'hiring': {
      const count = await prisma.hiringNote.count({ where: { companyId } })
      const hiringNumber = nextNumber('TH', count)
      const freight = parseMoney(v(3))
      const advance = parseMoney(v(4))
      const created = await prisma.hiringNote.create({
        data: {
          companyId,
          hiringNumber,
          transporter: v(0),
          vehicleNumber: v(1),
          route: v(2),
          freightAmount: freight,
          advanceAmount: advance,
          balanceAmount: Math.max(freight - advance, 0)
        }
      })
      return row(created.hiringNumber, [created.transporter, created.vehicleNumber, created.route, formatInr(created.freightAmount), formatInr(created.balanceAmount)])
    }
    case 'memo': {
      const count = await prisma.memo.count({ where: { companyId } })
      const memoNumber = nextNumber('MEM', count)
      const created = await prisma.memo.create({
        data: {
          companyId,
          memoNumber,
          tripRef: v(0),
          forwarder: v(1),
          lrNumber: v(2),
          amount: parseMoney(v(3)),
          terms: v(4),
          status: 'Issued'
        }
      })
      return row(created.memoNumber, [created.tripRef, created.forwarder, created.lrNumber, formatInr(created.amount), created.status])
    }
    case 'pod': {
      const count = await prisma.pod.count({ where: { companyId } })
      const podNumber = nextNumber('POD', count)
      const created = await prisma.pod.create({
        data: {
          companyId,
          podNumber,
          tripRef: v(0),
          receiver: v(1),
          deliveryDate: v(2),
          remarks: v(3),
          verification: 'Pending'
        }
      })
      return row(created.podNumber, [created.tripRef, created.receiver, created.deliveryDate, created.verification])
    }
    case 'invoices': {
      const count = await prisma.invoice.count({ where: { companyId } })
      const invoiceNumber = `INV-2026-${String(80 + count + 1).padStart(3, '0')}`
      const freight = parseMoney(v(3))
      const tax = parseMoney(v(4))
      const created = await prisma.invoice.create({
        data: {
          companyId,
          invoiceNumber,
          customerName: v(0),
          tripRef: v(1),
          issueDate: v(2),
          subtotal: freight,
          taxAmount: tax,
          total: freight + tax,
          status: 'DRAFT'
        }
      })
      return row(created.invoiceNumber, [created.customerName, created.tripRef ?? '—', created.issueDate, formatInr(created.total), statusLabel(created.status)])
    }
    case 'payments': {
      const count = await prisma.payment.count({ where: { companyId } })
      const paymentNumber = nextNumber('PAY', count)
      const direction = v(4).toLowerCase().includes('receiv') ? 'RECEIVABLE' : 'PAYABLE'
      const created = await prisma.payment.create({
        data: {
          companyId,
          paymentNumber,
          partyName: v(0),
          tripRef: v(1),
          amount: parseMoney(v(2)),
          mode: v(3),
          direction,
          paymentDate: new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }),
          status: 'PENDING'
        }
      })
      return row(created.paymentNumber, [created.partyName, created.tripRef ?? '—', created.paymentDate ?? '—', formatInr(created.amount), created.mode, statusLabel(created.status)])
    }
    case 'expenses': {
      const count = await prisma.expense.count({ where: { companyId } })
      const voucherNumber = nextNumber('EXP', count)
      const created = await prisma.expense.create({
        data: {
          companyId,
          voucherNumber,
          category: v(0),
          tripRef: v(1),
          payee: v(2),
          expenseDate: v(3),
          amount: parseMoney(v(4)),
          paymentMode: v(5)
        }
      })
      return row(created.voucherNumber, [created.category, created.tripRef ?? '—', created.payee, created.expenseDate, formatInr(created.amount)])
    }
    case 'ledgers': {
      const count = await prisma.ledgerEntry.count({ where: { companyId } })
      const entryNumber = `LED-${String(count + 1).padStart(2, '0')}`
      const created = await prisma.ledgerEntry.create({
        data: {
          companyId,
          entryNumber,
          party: v(0),
          reference: v(1),
          debit: v(2),
          credit: v(3),
          entryDate: v(4),
          balance: v(2)
        }
      })
      return row(created.entryNumber, [created.entryDate, created.party, created.reference, created.debit, created.credit, created.balance])
    }
    case 'tracking': {
      const count = await prisma.trackingDevice.count({ where: { companyId } })
      const deviceCode = `GPS-${String(count + 1).padStart(3, '0')}`
      const created = await prisma.trackingDevice.create({
        data: {
          companyId,
          deviceCode,
          deviceToken: `tw_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`,
          vehicleNumber: v(0),
          driverName: v(1) || null,
          tripRef: v(2) || null,
          source: 'MOBILE',
          lastUpdate: null,
          location: null,
          status: 'OFFLINE'
        }
      })
      return row(created.deviceCode, [created.vehicleNumber, created.driverName ?? '—', created.tripRef ?? '—', 'Never', 'No GPS yet', created.status])
    }
    case 'reports': {
      const count = await prisma.report.count({ where: { companyId } })
      const reportCode = `RPT-${String(count + 1).padStart(2, '0')}`
      const created = await prisma.report.create({
        data: {
          companyId,
          reportCode,
          name: v(0),
          description: 'Custom operational report',
          period: v(1),
          action: 'View'
        }
      })
      return row(created.reportCode, [created.name, created.description, created.period, created.action])
    }
    case 'branches': {
      const created = await prisma.branch.create({
        data: {
          companyId,
          name: v(0),
          code: v(1).toUpperCase().slice(0, 8),
          city: v(2),
          manager: v(3),
          status: 'Active'
        }
      })
      return row(`BR-${created.code}`, [created.name, created.code, created.city, created.manager ?? '—', created.status])
    }
    case 'users': {
      const name = v(0)
      const email = v(1).toLowerCase()
      if (!email.includes('@')) throw new Error('Enter a valid email for the sub-user')
      const roleRaw = v(2).toUpperCase().replace(/\s+/g, '_')
      const allowed: UserRole[] = ['OWNER', 'ADMIN', 'OPERATIONS', 'ACCOUNTS', 'DISPATCH', 'VIEWER']
      const role = (allowed.includes(roleRaw as UserRole) ? roleRaw : 'OPERATIONS') as UserRole
      const branchName = v(3)
      const tempPassword = values[4]?.trim() || 'Welcome@123'
      if (tempPassword.length < 8) throw new Error('Temp password must be at least 8 characters')
      const existing = await prisma.user.findUnique({ where: { email } })
      if (existing) throw new Error('This email is already registered')
      const branch = branchName && branchName !== '—'
        ? await prisma.branch.findFirst({
            where: {
              companyId,
              OR: [
                { name: { equals: branchName } },
                { code: { equals: branchName.toUpperCase() } }
              ]
            }
          })
        : null
      const created = await prisma.user.create({
        data: {
          companyId,
          branchId: branch?.id,
          name,
          email,
          role,
          passwordHash: await bcrypt.hash(tempPassword, 12),
          isActive: true
        },
        include: { branch: true }
      })
      return row(`USR-${created.id.slice(-4).toUpperCase()}`, [
        created.name,
        created.email,
        statusLabel(created.role),
        created.branch?.name ?? '—',
        'Active'
      ])
    }
    default:
      throw new Error('Unsupported module')
  }
}

export async function getDashboard(companyId: string) {
  const trips = await prisma.trip.findMany({
    where: { companyId },
    orderBy: { createdAt: 'desc' },
    take: 8
  })
  const activeTrips = await prisma.trip.count({
    where: { companyId, status: { in: ['BOOKED', 'LOADING', 'IN_TRANSIT'] } }
  })
  const pendingDeliveries = await prisma.trip.count({
    where: { companyId, status: { in: ['IN_TRANSIT', 'LOADING'] } }
  })
  const overdueInvoices = await prisma.invoice.count({
    where: { companyId, status: { in: ['DRAFT', 'OVERDUE', 'SENT'] } }
  })
  const pendingPayments = await prisma.payment.count({
    where: { companyId, status: 'PENDING' }
  })
  const pendingPods = await prisma.pod.count({
    where: { companyId, verification: { not: 'Verified' } }
  })

  const receivables = await prisma.customer.aggregate({
    where: { companyId },
    _sum: { outstanding: true }
  })
  const payables = await prisma.transporter.aggregate({
    where: { companyId },
    _sum: { payable: true }
  })

  const statusCounts = {
    Delivered: await prisma.trip.count({ where: { companyId, status: 'DELIVERED' } }),
    'In Transit': await prisma.trip.count({ where: { companyId, status: 'IN_TRANSIT' } }),
    Loading: await prisma.trip.count({ where: { companyId, status: 'LOADING' } }),
    Booked: await prisma.trip.count({ where: { companyId, status: 'BOOKED' } })
  }
  const totalStatus = Object.values(statusCounts).reduce((a, b) => a + b, 0) || 1

  return {
    stats: [
      { label: 'Active Trips', value: String(activeTrips).padStart(2, '0'), delta: `${trips.length} recent`, tone: 'blue' },
      { label: 'Pending Deliveries', value: String(pendingDeliveries).padStart(2, '0'), delta: 'Needs attention', tone: 'amber' },
      { label: 'Receivables', value: formatInr(receivables._sum.outstanding ?? 0), delta: `${overdueInvoices} invoices open`, tone: 'green' },
      { label: 'Transporter Payable', value: formatInr(payables._sum.payable ?? 0), delta: `${pendingPayments} settlements`, tone: 'red' }
    ],
    recentTrips: trips.map((t) => ({
      id: t.tripNumber,
      customer: t.customerName ?? '—',
      route: `${t.origin} → ${t.destination}`,
      vehicle: t.vehicleNumber ?? '—',
      status: statusLabel(t.status),
      freight: formatInr(t.freightAmount),
      progress: t.progress
    })),
    attention: [
      { title: `${overdueInvoices} invoices open`, detail: 'Review billing status', href: '/billing', tone: 'orange' },
      { title: `${pendingPayments} transporter payouts`, detail: 'Awaiting settlement approval', href: '/payment-receipts', tone: 'red' },
      { title: `${pendingDeliveries} deliveries in progress`, detail: 'Monitor live movement', href: '/tracking', tone: 'blue' },
      { title: `${pendingPods} POD pending`, detail: 'Customer confirmation required', href: '/pod', tone: 'green' }
    ],
    overview: Object.entries(statusCounts).map(([label, count]) => ({
      label,
      value: Math.round((count / totalStatus) * 100)
    })),
    tripCount: activeTrips
  }
}

export { toTripStatus }
