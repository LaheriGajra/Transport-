export type BiltyFormatType = 'ftl' | 'partload' | 'corporate' | 'reefer' | 'container'

export type BiltyLayoutStyle = 'classic' | 'modern' | 'emerald' | 'traditional' | 'minimal' | 'thermal'

export type BiltyPaperSize = 'a4' | 'a4-2up' | 'a5' | 'thermal'

export type BiltyCopyType = 'Consignor' | 'Consignee' | 'Transporter' | 'Driver' | 'Office'

export type PaymentTermType = 'To Pay' | 'Paid' | 'To Be Billed' | 'FOC'

export type GstPayableBy = 'Consignor' | 'Consignee' | 'GTA (RCM 5%)' | 'GTA (Forward 12%)' | 'Exempt'

export type RateUnit = 'Fixed' | 'Per Kg' | 'Per MT' | 'Per Quintal' | 'Per Pkg'

export type BiltyLineItem = {
  id: string
  description: string
  hsnCode: string
  packing: string
  packages: number
  actualWeightKg: number
  chargedWeightKg: number
  rate: number
  rateUnit: RateUnit
  amount: number
}

export type BiltyCharges = {
  basicFreight: number
  hamali: number
  unloading: number
  doorPickup: number
  doorDelivery: number
  fov: number
  lrCharge: number
  detention: number
  other: number
  discount: number
  advance: number
}

export type BiltyInsurance = {
  riskType: 'OWNER_RISK' | 'CARRIER_RISK'
  company: string
  policyNo: string
  amount: number
  date: string
}

export type BiltyTemplateToggles = {
  showLogo: boolean
  showJurisdiction: boolean
  showEwayBill: boolean
  showInsurance: boolean
  showHsnColumn: boolean
  showDetailedCharges: boolean
  showGstBox: boolean
  showDriverBlock: boolean
  showAmountInWords: boolean
  showBankDetails: boolean
  showTerms: boolean
  showWatermark: boolean
}

export type BiltyTemplate = {
  id: string
  name: string
  description: string
  formatType: BiltyFormatType
  layout: BiltyLayoutStyle
  accentColor: string
  paperSize: BiltyPaperSize
  prefix: string
  nextNumber: number
  tagline: string
  jurisdiction: string
  bankName: string
  accountNo: string
  ifsc: string
  upiId: string
  terms: string
  toggles: BiltyTemplateToggles
  isDefault?: boolean
}

export type FullBilty = {
  id: string
  lrNumber: string
  formatType: BiltyFormatType
  templateId: string
  issueDate: string
  tripRef: string
  branch: string

  // Consignor (Sender)
  consignorName: string
  consignorGstin: string
  consignorAddress: string
  consignorPhone: string

  // Consignee (Receiver)
  consigneeName: string
  consigneeGstin: string
  consigneeAddress: string
  consigneePhone: string

  // Route & Reference
  origin: string
  destination: string
  deliveryAt: string
  invoiceNo: string
  invoiceDate: string
  invoiceValue: number
  ewayBillNo: string
  ewayValidUpto: string

  // Vehicle & Driver
  vehicleNumber: string
  vehicleType: string
  transporterName: string
  ownerName: string
  driverName: string
  driverPhone: string
  licenseNo: string

  // Format-specific fields (Reefer / Cold-Chain)
  tempMinC?: string
  tempMaxC?: string
  precoolTempC?: string
  sealNumber?: string

  // Format-specific fields (EXIM Container / ODC)
  containerNo?: string
  containerSize?: string
  shippingLine?: string
  vesselBlNo?: string
  dimensionsLwh?: string
  portName?: string

  // Goods & Financial Breakdown
  items: BiltyLineItem[]
  charges: BiltyCharges
  paymentTerms: PaymentTermType
  gstPayableBy: GstPayableBy
  insurance: BiltyInsurance
  remarks: string

  // Lifecycle
  billed: boolean
  invoiceRef: string | null
  status: 'Draft' | 'Loaded' | 'In Transit' | 'Delivered' | 'Billed'
}
