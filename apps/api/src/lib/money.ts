export function formatInr(value: number | string | { toString(): string }): string {
  const num = typeof value === 'number' ? value : Number(value.toString())
  if (Number.isNaN(num)) return '₹ 0'
  return `₹ ${num.toLocaleString('en-IN')}`
}

export function parseMoney(input: string | undefined | null): number {
  if (!input) return 0
  const cleaned = input.replace(/[₹,\s]/g, '')
  const num = Number(cleaned)
  return Number.isFinite(num) ? num : 0
}

export function statusLabel(status: string): string {
  return status
    .replaceAll('_', ' ')
    .toLowerCase()
    .replace(/\b\w/g, (c) => c.toUpperCase())
}

export function toTripStatus(input: string | undefined): 'BOOKED' | 'LOADING' | 'IN_TRANSIT' | 'DELIVERED' | 'CANCELLED' {
  const key = (input ?? 'BOOKED').toUpperCase().replaceAll(' ', '_')
  if (key === 'IN_TRANSIT' || key === 'LOADING' || key === 'DELIVERED' || key === 'CANCELLED' || key === 'BOOKED') return key
  return 'BOOKED'
}

export function nextNumber(prefix: string, count: number): string {
  const stamp = Date.now().toString().slice(-5)
  return `${prefix}-${stamp}${count % 10}`
}
