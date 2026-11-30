import { Router } from 'express'
import { z } from 'zod'
import { prisma } from '../db.js'
import { requireAuth, type AuthRequest } from '../middleware/auth.js'
import { getPlan, planAmountPaise, SUBSCRIPTION_PLANS } from '../lib/plans.js'
import {
  createRazorpayOrder,
  createRazorpayPaymentLink,
  getRazorpayKeyId,
  getRazorpayPaymentLink,
  getRazorpayPaymentLinkForPlan,
  paymentGatewayMode,
  razorpayConfigured,
  verifyRazorpaySignature
} from '../lib/razorpay.js'

const router = Router()

function gatewayPayload() {
  const mode = paymentGatewayMode()
  return {
    provider: 'razorpay',
    configured: razorpayConfigured() || Boolean(getRazorpayPaymentLink()),
    mode,
    paymentLink: getRazorpayPaymentLink() || null
  }
}

router.get('/plans', (_req, res) => {
  res.json({
    data: SUBSCRIPTION_PLANS.map((p) => ({
      id: p.id,
      label: p.label,
      days: p.days,
      price: p.priceInr,
      note: p.note
    })),
    gateway: gatewayPayload()
  })
})

router.use(requireAuth)

router.get('/subscription', async (req: AuthRequest, res, next) => {
  try {
    const company = await prisma.company.findUnique({ where: { id: req.auth!.companyId } })
    if (!company) return res.status(404).json({ message: 'Company not found' })
    const payments = await prisma.subscriptionPayment.findMany({
      where: { companyId: company.id },
      orderBy: { createdAt: 'desc' },
      take: 10
    })
    res.json({
      data: {
        planId: company.planId,
        planLabel: company.planLabel,
        planDays: company.planDays,
        planExpiresAt: company.planExpiresAt,
        active: Boolean(company.planExpiresAt && company.planExpiresAt.getTime() > Date.now()),
        payments: payments.map((p) => ({
          id: p.id,
          planLabel: p.planLabel,
          amountPaise: p.amountPaise,
          status: p.status,
          provider: p.provider,
          paidAt: p.paidAt,
          createdAt: p.createdAt
        }))
      },
      gateway: gatewayPayload()
    })
  } catch (error) {
    next(error)
  }
})

const createOrderSchema = z.object({
  planId: z.enum(['starter', 'growth', 'business', 'enterprise'])
})

router.post('/create-order', async (req: AuthRequest, res, next) => {
  try {
    const parsed = createOrderSchema.safeParse(req.body)
    if (!parsed.success) return res.status(400).json({ message: 'Choose a valid plan' })

    const plan = getPlan(parsed.data.planId)
    if (!plan) return res.status(400).json({ message: 'Plan not found' })

    const company = await prisma.company.findUnique({ where: { id: req.auth!.companyId } })
    if (!company) return res.status(404).json({ message: 'Company not found' })

    const amountPaise = planAmountPaise(plan.priceInr)
    const receipt = `tw_${Date.now().toString(36)}`
    const mode = paymentGatewayMode()
    const useLive = mode === 'live'
    let paymentLink = getRazorpayPaymentLinkForPlan(plan.id)
    let razorpayOrderId: string | null = null

    if (useLive) {
      const order = await createRazorpayOrder({
        amountPaise,
        currency: 'INR',
        receipt,
        notes: {
          companyId: company.id,
          planId: plan.id,
          companyName: company.name
        }
      })
      razorpayOrderId = order.id
      // Also mint a hosted link for this exact plan amount (opens in new tab if preferred).
      try {
        const link = await createRazorpayPaymentLink({
          amountPaise,
          description: `TransWeb ${plan.label} · ${plan.days} days · ₹${plan.priceInr}`,
          referenceId: receipt,
          customer: {
            name: company.name,
            email: company.email,
            contact: company.phone || undefined
          },
          notes: {
            companyId: company.id,
            planId: plan.id,
            amountInr: String(plan.priceInr)
          }
        })
        paymentLink = link.shortUrl
      } catch {
        /* Checkout modal still works via order_id */
      }
    } else {
      razorpayOrderId = `order_${mode}_${Date.now()}`
    }

    const payment = await prisma.subscriptionPayment.create({
      data: {
        companyId: company.id,
        planId: plan.id,
        planLabel: plan.label,
        planDays: plan.days,
        amountPaise,
        currency: 'INR',
        status: 'CREATED',
        provider: mode === 'live' ? 'razorpay' : mode === 'link' ? 'razorpay_link' : 'demo',
        razorpayOrderId
      }
    })

    res.status(201).json({
      data: {
        paymentId: payment.id,
        orderId: razorpayOrderId,
        amount: amountPaise,
        amountInr: plan.priceInr,
        currency: 'INR',
        keyId: useLive ? getRazorpayKeyId() : 'rzp_demo',
        mode,
        paymentLink: paymentLink || null,
        plan: {
          id: plan.id,
          label: plan.label,
          days: plan.days,
          price: plan.priceInr,
          note: plan.note
        },
        prefill: {
          name: company.name,
          email: company.email,
          contact: company.phone || undefined
        }
      }
    })
  } catch (error) {
    next(error)
  }
})

const verifySchema = z.object({
  paymentId: z.string().min(1),
  razorpayOrderId: z.string().min(1),
  razorpayPaymentId: z.string().min(1).optional(),
  razorpaySignature: z.string().min(1).optional()
})

async function activatePlan(companyId: string, planId: string, planLabel: string, planDays: number) {
  const company = await prisma.company.findUnique({ where: { id: companyId } })
  if (!company) throw new Error('Company not found')
  const base = company.planExpiresAt && company.planExpiresAt.getTime() > Date.now()
    ? company.planExpiresAt
    : new Date()
  const expires = new Date(base.getTime())
  expires.setDate(expires.getDate() + planDays)
  return prisma.company.update({
    where: { id: companyId },
    data: {
      planId,
      planLabel,
      planDays,
      planExpiresAt: expires
    }
  })
}

router.post('/verify', async (req: AuthRequest, res, next) => {
  try {
    const parsed = verifySchema.safeParse(req.body)
    if (!parsed.success) return res.status(400).json({ message: 'Invalid payment verification payload' })

    const payment = await prisma.subscriptionPayment.findFirst({
      where: {
        id: parsed.data.paymentId,
        companyId: req.auth!.companyId
      }
    })
    if (!payment) return res.status(404).json({ message: 'Payment not found' })
    if (payment.status === 'PAID') {
      const company = await prisma.company.findUnique({ where: { id: req.auth!.companyId } })
      return res.json({
        data: {
          status: 'PAID',
          planLabel: payment.planLabel,
          planExpiresAt: company?.planExpiresAt ?? null
        }
      })
    }
    if (payment.razorpayOrderId !== parsed.data.razorpayOrderId) {
      return res.status(400).json({ message: 'Order mismatch' })
    }

    const isDemo = payment.provider === 'demo' || payment.provider === 'razorpay_link' || !razorpayConfigured()
    if (!isDemo) {
      const paymentId = parsed.data.razorpayPaymentId
      const signature = parsed.data.razorpaySignature
      if (!paymentId || !signature) {
        return res.status(400).json({ message: 'Razorpay payment id and signature required' })
      }
      if (!verifyRazorpaySignature(parsed.data.razorpayOrderId, paymentId, signature)) {
        await prisma.subscriptionPayment.update({
          where: { id: payment.id },
          data: { status: 'FAILED' }
        })
        return res.status(400).json({ message: 'Payment signature verification failed' })
      }
    }

    const company = await activatePlan(payment.companyId, payment.planId, payment.planLabel, payment.planDays)
    const updated = await prisma.subscriptionPayment.update({
      where: { id: payment.id },
      data: {
        status: 'PAID',
        razorpayPaymentId: parsed.data.razorpayPaymentId || `pay_demo_${Date.now()}`,
        razorpaySignature: parsed.data.razorpaySignature || 'demo_signature',
        paidAt: new Date()
      }
    })

    res.json({
      data: {
        status: updated.status,
        planId: company.planId,
        planLabel: company.planLabel,
        planDays: company.planDays,
        planExpiresAt: company.planExpiresAt
      }
    })
  } catch (error) {
    next(error)
  }
})

export default router
