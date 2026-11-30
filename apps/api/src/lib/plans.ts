export type PlanId = 'starter' | 'growth' | 'business' | 'enterprise'

export const SUBSCRIPTION_PLANS: Array<{
  id: PlanId
  label: string
  days: number
  priceInr: number
  note: string
}> = [
  { id: 'starter', label: 'Starter', days: 30, priceInr: 295, note: 'Web access · core documents' },
  { id: 'growth', label: 'Growth', days: 100, priceInr: 1999, note: 'Web + ops desk · popular' },
  { id: 'business', label: 'Business', days: 360, priceInr: 4999, note: 'Full year · all modules' },
  { id: 'enterprise', label: 'Enterprise', days: 1080, priceInr: 14999, note: '3 years · priority support' }
]

export function getPlan(planId: string) {
  return SUBSCRIPTION_PLANS.find((p) => p.id === planId)
}

export function planAmountPaise(priceInr: number) {
  return Math.round(priceInr * 100)
}
