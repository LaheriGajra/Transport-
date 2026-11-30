import type { RecordItem } from './types'
import type { Attendance, Bilty, Letterhead, PaymentDoc, ReportSummary } from './types/documents'

const TOKEN_KEY = 'transportos-access-token'

export type AuthUser = {
  id: string
  name: string
  email: string
  role: string
  companyId: string
  companyName: string
  companyLogo: string | null
  branchName: string | null
  subscription?: {
    planId: string | null
    planLabel: string | null
    planDays: number | null
    planExpiresAt: string | null
    active: boolean
  }
}

export type PlanId = 'starter' | 'growth' | 'business' | 'enterprise'

export type CheckoutOrder = {
  paymentId: string
  orderId: string
  amount: number
  amountInr?: number
  currency: string
  keyId: string
  mode: 'live' | 'link' | 'demo'
  paymentLink?: string | null
  plan: { id: PlanId; label: string; days: number; price: number; note: string }
  prefill: { name: string; email: string; contact?: string }
}

export type DashboardData = {
  stats: Array<{ label: string; value: string; delta: string; tone: string }>
  recentTrips: Array<{ id: string; customer: string; route: string; vehicle: string; status: string; freight: string; progress: number }>
  attention: Array<{ title: string; detail: string; href: string; tone: string }>
  overview: Array<{ label: string; value: number }>
  tripCount: number
}

export function getToken() {
  return localStorage.getItem(TOKEN_KEY)
}

export function setToken(token: string | null) {
  if (token) localStorage.setItem(TOKEN_KEY, token)
  else localStorage.removeItem(TOKEN_KEY)
}

const API_BASE = String(import.meta.env.VITE_API_BASE ?? '').replace(/\/$/, '')

function apiUrl(path: string) {
  if (path.startsWith('http://') || path.startsWith('https://')) return path
  return `${API_BASE}${path}`
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers)
  headers.set('Content-Type', 'application/json')
  const token = getToken()
  if (token) headers.set('Authorization', `Bearer ${token}`)

  const response = await fetch(apiUrl(path), { ...options, headers })
  const payload = await response.json().catch(() => ({}))
  if (!response.ok) {
    if (response.status === 401) setToken(null)
    const message = typeof payload.message === 'string' ? payload.message : 'Request failed'
    throw new Error(message)
  }
  return payload as T
}

export async function login(email: string, password: string) {
  const result = await request<{ accessToken: string; user: AuthUser }>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password })
  })
  setToken(result.accessToken)
  return result.user
}

export async function registerCompany(payload: {
  companyName: string
  adminName: string
  email: string
  password: string
  phone: string
  logoUrl?: string | null
}) {
  const result = await request<{ accessToken: string; user: AuthUser }>('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify(payload)
  })
  setToken(result.accessToken)
  return result.user
}

export async function fetchMe() {
  const result = await request<{ user: AuthUser }>('/api/auth/me')
  return result.user
}

export async function fetchDashboard() {
  const result = await request<{ data: DashboardData }>('/api/dashboard')
  return result.data
}

export async function fetchModule(module: string) {
  const result = await request<{ data: RecordItem[] }>(`/api/modules/${module}`)
  return result.data
}

export async function createModuleRecord(module: string, values: string[]) {
  const result = await request<{ data: RecordItem }>(`/api/modules/${module}`, {
    method: 'POST',
    body: JSON.stringify({ values })
  })
  return result.data
}

export async function fetchAllModules(modules: string[]) {
  const entries = await Promise.all(modules.map(async (module) => [module, await fetchModule(module)] as const))
  return Object.fromEntries(entries) as Record<string, RecordItem[]>
}

export async function fetchBilties(unbilled = false) {
  const result = await request<{ data: Bilty[] }>(`/api/bilties${unbilled ? '?unbilled=1' : ''}`)
  return result.data
}

export async function fetchBilty(id: string) {
  const result = await request<{ data: Bilty }>(`/api/bilties/${id}`)
  return result.data
}

export async function createBilty(payload: Partial<Bilty> & { consignor: string; consignee: string }) {
  const result = await request<{ data: Bilty }>('/api/bilties', {
    method: 'POST',
    body: JSON.stringify(payload)
  })
  return result.data
}

export async function fillBiltyFromTrip(tripNumber: string) {
  const result = await request<{ data: Partial<Bilty> }>(`/api/bilties/from-trip/${encodeURIComponent(tripNumber)}`, {
    method: 'POST'
  })
  return result.data
}

export async function createInvoiceFromBilties(payload: { biltyIds: string[]; customerName?: string; taxAmount?: number }) {
  const result = await request<{ data: unknown }>('/api/documents/invoices/from-bilties', {
    method: 'POST',
    body: JSON.stringify(payload)
  })
  return result.data
}

export async function createPaymentReceipt(payload: Record<string, unknown>) {
  const result = await request<{ data: PaymentDoc }>('/api/documents/payment-receipts', {
    method: 'POST',
    body: JSON.stringify(payload)
  })
  return result.data
}

export async function createPaidAdvice(payload: Record<string, unknown>) {
  const result = await request<{ data: PaymentDoc }>('/api/documents/paid-advice', {
    method: 'POST',
    body: JSON.stringify(payload)
  })
  return result.data
}

export async function fetchPaymentDocs(type?: string) {
  const q = type ? `?type=${encodeURIComponent(type)}` : ''
  const result = await request<{ data: PaymentDoc[] }>(`/api/documents/payment-docs${q}`)
  return result.data
}

export async function fetchLetterhead() {
  const result = await request<{ data: Letterhead }>('/api/company/letterhead')
  return result.data
}

export async function updateLetterhead(payload: Partial<Letterhead>) {
  const result = await request<{ data: Letterhead }>('/api/company/letterhead', {
    method: 'PATCH',
    body: JSON.stringify(payload)
  })
  return result.data
}

export async function fetchAttendance() {
  const result = await request<{ data: Attendance[] }>('/api/attendance')
  return result.data
}

export async function createAttendance(payload: Record<string, unknown>) {
  const result = await request<{ data: Attendance }>('/api/attendance', {
    method: 'POST',
    body: JSON.stringify(payload)
  })
  return result.data
}

export async function fetchReportSummary() {
  const result = await request<{ data: ReportSummary }>('/api/reports/summary')
  return result.data
}

export async function fetchOpsDocs(kind: string) {
  const result = await request<{ data: Record<string, unknown>[] }>(`/api/opsdocs/${kind}`)
  return result.data
}

export async function createOpsDoc(kind: string, payload: Record<string, unknown>) {
  const result = await request<{ data: Record<string, unknown> }>(`/api/opsdocs/${kind}`, {
    method: 'POST',
    body: JSON.stringify(payload)
  })
  return result.data
}

export async function fetchDirectory(q = '') {
  const result = await request<{ data: Record<string, unknown>[] }>(`/api/network/directory${q ? `?q=${encodeURIComponent(q)}` : ''}`)
  return result.data
}

export async function createDirectoryEntry(payload: Record<string, unknown>) {
  const result = await request<{ data: Record<string, unknown> }>('/api/network/directory', {
    method: 'POST',
    body: JSON.stringify(payload)
  })
  return result.data
}

export async function fetchMarketplacePosts() {
  const result = await request<{ data: Record<string, unknown>[] }>('/api/network/posts')
  return result.data
}

export async function createMarketplacePost(payload: Record<string, unknown>) {
  const result = await request<{ data: Record<string, unknown> }>('/api/network/posts', {
    method: 'POST',
    body: JSON.stringify(payload)
  })
  return result.data
}

export async function createMarketplaceBid(postId: string, payload: { bidderName: string; amount: number; note?: string }) {
  const result = await request<{ data: Record<string, unknown> }>(`/api/network/posts/${postId}/bids`, {
    method: 'POST',
    body: JSON.stringify(payload)
  })
  return result.data
}

export async function acceptMarketplaceBid(postId: string, bidId: string) {
  const result = await request<{ data: Record<string, unknown> }>(`/api/network/posts/${postId}/bids/${bidId}/accept`, {
    method: 'POST'
  })
  return result.data
}

export async function fetchCreditNotes() {
  const result = await request<{ data: Record<string, unknown>[] }>('/api/network/credit-notes')
  return result.data
}

export async function createCreditNote(payload: Record<string, unknown>) {
  const result = await request<{ data: Record<string, unknown> }>('/api/network/credit-notes', {
    method: 'POST',
    body: JSON.stringify(payload)
  })
  return result.data
}

export type TrackingDevice = {
  id: string
  deviceCode: string
  deviceToken: string
  vehicleNumber: string
  driverName: string | null
  driverPhone: string | null
  tripRef: string | null
  source: string
  consentStatus: string
  consentToken: string | null
  consentLink: string | null
  shareOrigin?: string | null
  whatsappLink: string | null
  consentSentAt: string | null
  consentApprovedAt: string | null
  latitude: number | null
  longitude: number | null
  speedKmph: number | null
  heading: number | null
  accuracyM: number | null
  location: string | null
  status: string
  lastUpdate: string | null
  lastSeenAt: string | null
  companyName?: string | null
  providerName?: string | null
  providerMode?: string | null
  providerConfigured?: boolean
  locationIsSimulated?: boolean
  updateIntervalSec?: number
}

export type TrackingConsentInfo = {
  vehicleNumber: string
  driverName: string | null
  driverPhone: string | null
  tripRef: string | null
  companyName: string
  consentStatus: string
  status: string
  updateIntervalSec?: number
}

export async function fetchTrackingDevices() {
  const result = await request<{ data: TrackingDevice[] }>('/api/tracking/devices')
  return result.data
}

export async function startSimTracking(payload: {
  vehicleNumber: string
  driverName?: string
  driverPhone: string
  tripRef?: string
}) {
  const result = await request<{ data: TrackingDevice; message?: string }>('/api/tracking/start', {
    method: 'POST',
    body: JSON.stringify(payload)
  })
  return result
}

export async function refreshSimLocation(deviceId: string) {
  const result = await request<{ data: TrackingDevice; message?: string }>(
    `/api/tracking/devices/${deviceId}/refresh`,
    { method: 'POST' }
  )
  return result
}

export async function stopSimTracking(deviceId: string) {
  const result = await request<{ data: TrackingDevice; message?: string }>(
    `/api/tracking/devices/${deviceId}/stop`,
    { method: 'POST' }
  )
  return result
}

export async function fetchTrackingConsent(token: string) {
  const result = await request<{ data: TrackingConsentInfo }>(`/api/tracking/consent/${token}`)
  return result.data
}

export async function approveTrackingConsent(token: string) {
  const result = await request<{ data: TrackingDevice & { shareToken: string }; message?: string }>(
    `/api/tracking/consent/${token}/approve`,
    { method: 'POST' }
  )
  return result
}

export async function postTrackingPing(payload: {
  deviceToken: string
  latitude: number
  longitude: number
  speedKmph?: number | null
  heading?: number | null
  accuracyM?: number | null
  locationLabel?: string | null
}) {
  const result = await request<{ data: TrackingDevice; message?: string }>('/api/tracking/ping', {
    method: 'POST',
    body: JSON.stringify(payload)
  })
  return result.data
}

export type MapTileConfig = {
  provider: string
  url: string
  attribution: string
  maxZoom: number
  subdomains?: string
  apiKeyConfigured: boolean
}

export async function fetchMapTileConfig() {
  const result = await request<{ data: MapTileConfig }>('/api/public/map-tiles')
  return result.data
}

export async function lookupPublicBilty(lr: string) {
  const result = await request<{ data: Record<string, unknown> }>(`/api/public/bilty?lr=${encodeURIComponent(lr)}`)
  return result.data
}

export async function lookupPublicDriver(phone: string) {
  const result = await request<{
    data: {
      phone: string
      bilties: Array<Record<string, unknown>>
      tracking: Array<Record<string, unknown>>
    }
  }>(`/api/public/driver?phone=${encodeURIComponent(phone)}`)
  return result.data
}

export async function fetchPaymentPlans() {
  const result = await request<{
    data: Array<{ id: PlanId; label: string; days: number; price: number; note: string }>
    gateway: { provider: string; configured: boolean; mode: 'live' | 'link' | 'demo'; paymentLink?: string | null }
  }>('/api/payments/plans')
  return result
}

export async function fetchSubscription() {
  const result = await request<{
    data: {
      planId: string | null
      planLabel: string | null
      planDays: number | null
      planExpiresAt: string | null
      active: boolean
      payments: Array<{
        id: string
        planLabel: string
        amountPaise: number
        status: string
        provider: string
        paidAt: string | null
        createdAt: string
      }>
    }
    gateway: { provider: string; configured: boolean; mode: 'live' | 'link' | 'demo'; paymentLink?: string | null }
  }>('/api/payments/subscription')
  return result
}

export async function createPaymentOrder(planId: PlanId) {
  const result = await request<{ data: CheckoutOrder }>('/api/payments/create-order', {
    method: 'POST',
    body: JSON.stringify({ planId })
  })
  return result.data
}

export async function verifyPayment(payload: {
  paymentId: string
  razorpayOrderId: string
  razorpayPaymentId?: string
  razorpaySignature?: string
}) {
  const result = await request<{
    data: {
      status: string
      planId?: string | null
      planLabel?: string | null
      planDays?: number | null
      planExpiresAt?: string | null
    }
  }>('/api/payments/verify', {
    method: 'POST',
    body: JSON.stringify(payload)
  })
  return result.data
}

export type EwayBillDetails = {
  ewbNo: string
  consignor: string
  consignee: string
  origin: string
  destination: string
  goodsDesc: string
  packages: string
  weight: string
  truck: string
  transporter: string
  validUpto: string | null
  simulated: boolean
  source: string
}

export async function fetchEwayStatus() {
  return request<{
    gateway: {
      provider: string
      mode: 'mock' | 'live'
      configured: boolean
      free: boolean
      note: string
    }
  }>('/api/eway/status')
}

export async function lookupEwayBill(ewbNo: string) {
  const result = await request<{
    data: EwayBillDetails
    gateway: {
      provider: string
      mode: 'mock' | 'live'
      configured: boolean
      free: boolean
      note: string
    }
  }>('/api/eway/lookup', {
    method: 'POST',
    body: JSON.stringify({ ewbNo })
  })
  return result
}
