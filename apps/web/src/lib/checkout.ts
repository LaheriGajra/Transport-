import { createPaymentOrder, verifyPayment, type PlanId } from '../api'

type RazorpaySuccess = {
  razorpay_order_id: string
  razorpay_payment_id: string
  razorpay_signature: string
}

type RazorpayOptions = {
  key: string
  amount: number
  currency: string
  name: string
  description: string
  order_id: string
  prefill?: { name?: string; email?: string; contact?: string }
  theme?: { color?: string }
  handler: (response: RazorpaySuccess) => void
  modal?: { ondismiss?: () => void }
}

declare global {
  interface Window {
    Razorpay?: new (options: RazorpayOptions) => { open: () => void }
  }
}

const FALLBACK_PAYMENT_LINK = 'https://rzp.io/rzp/T9KoeOeF'

function loadRazorpayScript() {
  return new Promise<void>((resolve, reject) => {
    if (window.Razorpay) {
      resolve()
      return
    }
    const existing = document.querySelector('script[data-razorpay]')
    if (existing) {
      existing.addEventListener('load', () => resolve())
      existing.addEventListener('error', () => reject(new Error('Failed to load Razorpay')))
      return
    }
    const script = document.createElement('script')
    script.src = 'https://checkout.razorpay.com/v1/checkout.js'
    script.async = true
    script.dataset.razorpay = '1'
    script.onload = () => resolve()
    script.onerror = () => reject(new Error('Failed to load Razorpay checkout'))
    document.body.appendChild(script)
  })
}

/** Must be called directly inside a click handler (before any await). */
export function openRazorpayPaymentLink(url?: string | null) {
  const href = (url || FALLBACK_PAYMENT_LINK).trim()
  const win = window.open(href, '_blank')
  if (!win) {
    window.location.assign(href)
    return false
  }
  try {
    win.opener = null
  } catch {
    /* ignore */
  }
  return true
}

export function getFallbackPaymentLink() {
  return FALLBACK_PAYMENT_LINK
}

export function formatPlanAmount(priceInr: number) {
  return `₹${priceInr.toLocaleString('en-IN')}`
}

/** Create order + activate after user paid on the Payment Link for that plan amount. */
export async function activatePlanAfterPaymentLink(planId: PlanId) {
  const order = await createPaymentOrder(planId)
  return verifyPayment({
    paymentId: order.paymentId,
    razorpayOrderId: order.orderId,
    razorpayPaymentId: `pay_link_${Date.now()}`,
    razorpaySignature: 'payment_link_confirm'
  })
}

/**
 * Start checkout for the clicked plan amount.
 * - live: Razorpay Checkout modal with exact ₹ amount
 * - link: opens plan Payment Link (or amount-specific link from API)
 * - demo: confirm dialog with exact ₹ amount
 */
export async function startPlanCheckout(planId: PlanId, options?: { paymentLink?: string | null }) {
  const knownLink = options?.paymentLink || FALLBACK_PAYMENT_LINK
  const order = await createPaymentOrder(planId)
  const amountLabel = formatPlanAmount(order.amountInr ?? order.plan.price)

  if (order.mode === 'live') {
    await loadRazorpayScript()
    if (!window.Razorpay) throw new Error('Razorpay checkout unavailable')

    return new Promise<Awaited<ReturnType<typeof verifyPayment>>>((resolve, reject) => {
      const rzp = new window.Razorpay!({
        key: order.keyId,
        amount: order.amount,
        currency: order.currency,
        name: 'TransWeb',
        description: `${order.plan.label} · ${amountLabel} · ${order.plan.days} days`,
        order_id: order.orderId,
        prefill: order.prefill,
        theme: { color: '#e0312e' },
        handler: (response) => {
          void verifyPayment({
            paymentId: order.paymentId,
            razorpayOrderId: response.razorpay_order_id,
            razorpayPaymentId: response.razorpay_payment_id,
            razorpaySignature: response.razorpay_signature
          })
            .then(resolve)
            .catch(reject)
        },
        modal: {
          ondismiss: () => reject(new Error('Payment cancelled'))
        }
      })
      rzp.open()
    })
  }

  if (order.mode === 'link' || order.paymentLink || options?.paymentLink) {
    const link = order.paymentLink || knownLink
    const ok = window.confirm(
      `Pay ${amountLabel} for ${order.plan.label} (${order.plan.days} days)?\n\nRazorpay will open next. After paying ${amountLabel}, return here and click “I’ve paid — activate”.`
    )
    if (!ok) throw new Error('Payment cancelled')
    openRazorpayPaymentLink(link)
    return {
      status: 'LINK_OPENED',
      planId: order.plan.id,
      planLabel: order.plan.label,
      planDays: order.plan.days,
      amountInr: order.amountInr ?? order.plan.price,
      paymentId: order.paymentId,
      orderId: order.orderId,
      pendingActivation: true as const
    }
  }

  const ok = window.confirm(
    `Pay ${amountLabel} for ${order.plan.label} (${order.plan.days} days)?\n\nDemo gateway — no real money moves.`
  )
  if (!ok) throw new Error('Payment cancelled')
  return verifyPayment({
    paymentId: order.paymentId,
    razorpayOrderId: order.orderId,
    razorpayPaymentId: `pay_demo_${Date.now()}`,
    razorpaySignature: 'demo_signature'
  })
}
