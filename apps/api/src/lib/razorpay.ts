import crypto from 'crypto'

type PlanLinkId = 'starter' | 'growth' | 'business' | 'enterprise'

export function razorpayConfigured() {
  return Boolean(process.env.RAZORPAY_KEY_ID?.trim() && process.env.RAZORPAY_KEY_SECRET?.trim())
}

export function getRazorpayKeyId() {
  return process.env.RAZORPAY_KEY_ID?.trim() || ''
}

/** true when Key Id starts with rzp_live_ (real money). */
export function razorpayIsProduction() {
  return getRazorpayKeyId().startsWith('rzp_live_')
}

function sanitizeLink(link: string) {
  const value = link.trim()
  if (!value) return ''
  try {
    const url = new URL(value)
    if (!['http:', 'https:'].includes(url.protocol)) return ''
    return url.toString()
  } catch {
    return ''
  }
}

export function getRazorpayPaymentLink() {
  return sanitizeLink(process.env.RAZORPAY_PAYMENT_LINK || '')
}

/** Optional fixed Payment Links per plan amount (when API keys are not set). */
export function getRazorpayPaymentLinkForPlan(planId: PlanLinkId) {
  const byPlan: Record<PlanLinkId, string | undefined> = {
    starter: process.env.RAZORPAY_PAYMENT_LINK_STARTER,
    growth: process.env.RAZORPAY_PAYMENT_LINK_GROWTH,
    business: process.env.RAZORPAY_PAYMENT_LINK_BUSINESS,
    enterprise: process.env.RAZORPAY_PAYMENT_LINK_ENTERPRISE
  }
  return sanitizeLink(byPlan[planId] || '') || getRazorpayPaymentLink()
}

export function paymentGatewayMode(): 'live' | 'link' | 'demo' {
  if (razorpayConfigured()) return 'live'
  if (getRazorpayPaymentLink() || getRazorpayPaymentLinkForPlan('starter')) return 'link'
  return 'demo'
}

function razorpayAuthHeader() {
  const keyId = process.env.RAZORPAY_KEY_ID?.trim()
  const keySecret = process.env.RAZORPAY_KEY_SECRET?.trim()
  if (!keyId || !keySecret) throw new Error('Razorpay keys are not configured')
  return `Basic ${Buffer.from(`${keyId}:${keySecret}`).toString('base64')}`
}

export async function createRazorpayOrder(input: {
  amountPaise: number
  currency: string
  receipt: string
  notes?: Record<string, string>
}) {
  const response = await fetch('https://api.razorpay.com/v1/orders', {
    method: 'POST',
    headers: {
      Authorization: razorpayAuthHeader(),
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      amount: input.amountPaise,
      currency: input.currency,
      receipt: input.receipt,
      notes: input.notes ?? {},
      payment_capture: 1
    })
  })

  const payload = await response.json().catch(() => ({})) as { id?: string; amount?: number; currency?: string; error?: { description?: string } }
  if (!response.ok || !payload.id) {
    throw new Error(payload.error?.description || 'Failed to create Razorpay order')
  }
  return {
    id: payload.id,
    amount: payload.amount ?? input.amountPaise,
    currency: payload.currency ?? input.currency
  }
}

/** Hosted Payment Link with exact plan amount (requires API keys). */
export async function createRazorpayPaymentLink(input: {
  amountPaise: number
  currency?: string
  description: string
  referenceId: string
  customer?: { name?: string; email?: string; contact?: string }
  notes?: Record<string, string>
}) {
  const response = await fetch('https://api.razorpay.com/v1/payment_links', {
    method: 'POST',
    headers: {
      Authorization: razorpayAuthHeader(),
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      amount: input.amountPaise,
      currency: input.currency || 'INR',
      accept_partial: false,
      description: input.description,
      reference_id: input.referenceId.slice(0, 40),
      customer: input.customer || {},
      notify: { sms: false, email: false },
      reminder_enable: false,
      notes: input.notes ?? {},
      callback_url: process.env.WEB_ORIGIN?.trim() || undefined,
      callback_method: 'get'
    })
  })

  const payload = await response.json().catch(() => ({})) as {
    id?: string
    short_url?: string
    amount?: number
    error?: { description?: string }
  }
  if (!response.ok || !payload.short_url) {
    throw new Error(payload.error?.description || 'Failed to create Razorpay payment link')
  }
  return {
    id: payload.id || '',
    shortUrl: payload.short_url,
    amount: payload.amount ?? input.amountPaise
  }
}

export function verifyRazorpaySignature(orderId: string, paymentId: string, signature: string) {
  const keySecret = process.env.RAZORPAY_KEY_SECRET?.trim()
  if (!keySecret) return false
  const expected = crypto
    .createHmac('sha256', keySecret)
    .update(`${orderId}|${paymentId}`)
    .digest('hex')
  return expected === signature
}
