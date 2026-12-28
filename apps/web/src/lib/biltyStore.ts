import type {
  BiltyCharges,
  BiltyFormatType,
  BiltyLineItem,
  BiltyTemplate,
  FullBilty
} from '../types/bilty'

const TEMPLATES_KEY = 'transportos-demo:bilty-templates-v2'
const BILTIES_KEY = 'transportos-demo:full-bilties-v2'

export const BILTY_FORMAT_META: Record<
  BiltyFormatType,
  { label: string; short: string; badge: string; desc: string; color: string }
> = {
  ftl: {
    label: 'Standard FTL (Full Truck)',
    short: 'FTL',
    badge: 'Most Popular',
    desc: 'Single sender to single receiver, fixed trip freight, advance & balance.',
    color: '#2563eb'
  },
  partload: {
    label: 'Part Load / Sundry (LTL)',
    short: 'Part Load',
    badge: 'Multi-Item',
    desc: 'Itemized goods rows with HSN, packing, actual vs charged weight & rate/kg.',
    color: '#0891b2'
  },
  corporate: {
    label: 'Corporate GST Consignment',
    short: 'Corporate',
    badge: 'Full Legal',
    desc: 'Complete charges breakdown (hamali, FOV, door delivery), GST & insurance risk box.',
    color: '#4f46e5'
  },
  reefer: {
    label: 'Cold-Chain / Reefer LR',
    short: 'Reefer',
    badge: 'Temp-Logged',
    desc: 'Pharma, dairy & frozen cargo with °C range, pre-cool check & seal number.',
    color: '#0284c7'
  },
  container: {
    label: 'EXIM Container / ODC',
    short: 'Container',
    badge: 'Port / Heavy',
    desc: '20ft/40ft container no., seal, shipping line, vessel BL, port & L×W×H dimensions.',
    color: '#059669'
  }
}

export const DEFAULT_TERMS = [
  '1. Subject to Ahmedabad jurisdiction only.',
  '2. Goods are carried strictly at Owner’s Risk unless Carrier’s Risk insurance is opted.',
  '3. Demurrage / halting charges apply after 24 hours of arrival at destination.',
  '4. Consignee must verify packages & seal intact before signing POD.'
].join('\n')

export const DEFAULT_TEMPLATES: BiltyTemplate[] = [
  {
    id: 'tpl-classic-ftl',
    name: 'Classic Red FTL Book',
    description: 'Traditional Indian transport office boxed grid LR for full truck loads.',
    formatType: 'ftl',
    layout: 'classic',
    accentColor: '#b91c1c',
    paperSize: 'a4',
    prefix: 'OVT/FTL/',
    nextNumber: 10490,
    tagline: 'Daily Full Truck Load Service · All Over India',
    jurisdiction: 'SUBJECT TO AHMEDABAD JURISDICTION',
    bankName: 'HDFC Bank · Aslali Branch',
    accountNo: '50200012345678',
    ifsc: 'HDFC0001234',
    upiId: 'onevision@hdfcbank',
    terms: DEFAULT_TERMS,
    isDefault: true,
    toggles: {
      showLogo: true,
      showJurisdiction: true,
      showEwayBill: true,
      showInsurance: true,
      showHsnColumn: false,
      showDetailedCharges: true,
      showGstBox: true,
      showDriverBlock: true,
      showAmountInWords: true,
      showBankDetails: true,
      showTerms: true,
      showWatermark: true
    }
  },
  {
    id: 'tpl-modern-partload',
    name: 'Modern Sundry / Part Load',
    description: 'Blue corporate layout with itemized HSN, packing & actual/charged weight table.',
    formatType: 'partload',
    layout: 'modern',
    accentColor: '#2563eb',
    paperSize: 'a4',
    prefix: 'OVT/LTL/',
    nextNumber: 20312,
    tagline: 'Express Part-Load & Parcel Logistics',
    jurisdiction: 'SUBJECT TO AHMEDABAD JURISDICTION',
    bankName: 'ICICI Bank · Transport Nagar',
    accountNo: '002405009876',
    ifsc: 'ICIC0000024',
    upiId: 'onevision@icici',
    terms: DEFAULT_TERMS,
    toggles: {
      showLogo: true,
      showJurisdiction: true,
      showEwayBill: true,
      showInsurance: true,
      showHsnColumn: true,
      showDetailedCharges: true,
      showGstBox: true,
      showDriverBlock: true,
      showAmountInWords: true,
      showBankDetails: true,
      showTerms: true,
      showWatermark: false
    }
  },
  {
    id: 'tpl-corporate-gst',
    name: 'Enterprise GST Consignment',
    description: 'Full legal corporate consignment note with complete charges & insurance risk.',
    formatType: 'corporate',
    layout: 'traditional',
    accentColor: '#4338ca',
    paperSize: 'a4',
    prefix: 'CORP/26-27/',
    nextNumber: 4510,
    tagline: 'Registered GTA · GST Compliant Consignment Note',
    jurisdiction: 'SUBJECT TO MUMBAI & AHMEDABAD JURISDICTION',
    bankName: 'HDFC Bank · Corporate Desk',
    accountNo: '50200099887766',
    ifsc: 'HDFC0001234',
    upiId: 'corp.onevision@hdfcbank',
    terms: DEFAULT_TERMS,
    toggles: {
      showLogo: true,
      showJurisdiction: true,
      showEwayBill: true,
      showInsurance: true,
      showHsnColumn: true,
      showDetailedCharges: true,
      showGstBox: true,
      showDriverBlock: true,
      showAmountInWords: true,
      showBankDetails: true,
      showTerms: true,
      showWatermark: true
    }
  },
  {
    id: 'tpl-reefer-cold',
    name: 'Cold-Chain Reefer LR',
    description: 'Pharma & frozen dairy format highlighting temperature log & seal number.',
    formatType: 'reefer',
    layout: 'modern',
    accentColor: '#0284c7',
    paperSize: 'a4',
    prefix: 'COLD/',
    nextNumber: 804,
    tagline: 'GDP Compliant Temperature-Controlled Fleet',
    jurisdiction: 'SUBJECT TO AHMEDABAD JURISDICTION',
    bankName: 'HDFC Bank · Aslali Branch',
    accountNo: '50200012345678',
    ifsc: 'HDFC0001234',
    upiId: 'onevision@hdfcbank',
    terms: '1. Reefer unit temperature must be maintained continuously.\n2. Seal intact verification mandatory prior to unloading.\n3. Any power/cooling deviation must be reported immediately.',
    toggles: {
      showLogo: true,
      showJurisdiction: true,
      showEwayBill: true,
      showInsurance: true,
      showHsnColumn: true,
      showDetailedCharges: true,
      showGstBox: true,
      showDriverBlock: true,
      showAmountInWords: true,
      showBankDetails: true,
      showTerms: true,
      showWatermark: true
    }
  },
  {
    id: 'tpl-container-exim',
    name: 'EXIM Container & ODC Pass',
    description: 'Emerald port-logistics format for 20ft/40ft containers, BL & dimensions.',
    formatType: 'container',
    layout: 'emerald',
    accentColor: '#059669',
    paperSize: 'a4',
    prefix: 'EXIM/',
    nextNumber: 615,
    tagline: 'JNPT · Mundra · Pipavav Container Haulage',
    jurisdiction: 'SUBJECT TO AHMEDABAD / GANDHIDHAM JURISDICTION',
    bankName: 'Axis Bank · Port Road',
    accountNo: '9180200334455',
    ifsc: 'UTIB0000445',
    upiId: 'exim.onevision@axisbank',
    terms: '1. Container detention after free days billed to consignor/consignee.\n2. Port gate-in/out EIR copy required for closure.\n3. Heavy cargo lashed as per highway safety norms.',
    toggles: {
      showLogo: true,
      showJurisdiction: true,
      showEwayBill: true,
      showInsurance: true,
      showHsnColumn: false,
      showDetailedCharges: true,
      showGstBox: true,
      showDriverBlock: true,
      showAmountInWords: true,
      showBankDetails: true,
      showTerms: true,
      showWatermark: true
    }
  },
  {
    id: 'tpl-thermal-80',
    name: '80mm Bluetooth Thermal Slip',
    description: 'Instant compact receipt format for roadside/godown thermal printers.',
    formatType: 'partload',
    layout: 'thermal',
    accentColor: '#0f172a',
    paperSize: 'thermal',
    prefix: 'TH/',
    nextNumber: 9021,
    tagline: 'Quick Godown Parcel Receipt',
    jurisdiction: 'AHMEDABAD JURISDICTION',
    bankName: '',
    accountNo: '',
    ifsc: '',
    upiId: 'onevision@hdfcbank',
    terms: 'Goods carried at owner risk. Keep slip for delivery.',
    toggles: {
      showLogo: false,
      showJurisdiction: true,
      showEwayBill: true,
      showInsurance: false,
      showHsnColumn: false,
      showDetailedCharges: false,
      showGstBox: true,
      showDriverBlock: true,
      showAmountInWords: false,
      showBankDetails: false,
      showTerms: true,
      showWatermark: false
    }
  }
]

/* ============================================================================
   REALISTIC PURE CALCULATORS (Item Totals, Charges, Balance, Words)
   ============================================================================ */

export function calcLineItemAmount(item: BiltyLineItem): number {
  if (item.rateUnit === 'Fixed') return Math.round(Number(item.rate || 0))
  if (item.rateUnit === 'Per Pkg') return Math.round(Number(item.packages || 0) * Number(item.rate || 0))
  if (item.rateUnit === 'Per Kg') return Math.round(Number(item.chargedWeightKg || 0) * Number(item.rate || 0))
  if (item.rateUnit === 'Per Quintal') return Math.round((Number(item.chargedWeightKg || 0) / 100) * Number(item.rate || 0))
  if (item.rateUnit === 'Per MT') return Math.round((Number(item.chargedWeightKg || 0) / 1000) * Number(item.rate || 0))
  return Math.round(Number(item.amount || 0))
}

export function calcChargesSummary(charges: BiltyCharges) {
  const grossFreight =
    Number(charges.basicFreight || 0) +
    Number(charges.hamali || 0) +
    Number(charges.unloading || 0) +
    Number(charges.doorPickup || 0) +
    Number(charges.doorDelivery || 0) +
    Number(charges.fov || 0) +
    Number(charges.lrCharge || 0) +
    Number(charges.detention || 0) +
    Number(charges.other || 0)
  const netPayable = Math.max(0, grossFreight - Number(charges.discount || 0))
  const advance = Number(charges.advance || 0)
  const balance = Math.max(0, netPayable - advance)
  return { grossFreight, netPayable, advance, balance }
}

/** Converts INR integer to Indian English words (Lakh/Crore system) */
export function numberToIndianWords(input: number): string {
  const num = Math.round(Math.max(0, input))
  if (num === 0) return 'Zero Rupees Only'
  const a = [
    '', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine',
    'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen',
    'Seventeen', 'Eighteen', 'Nineteen'
  ]
  const b = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety']
  const two = (n: number) => (n < 20 ? a[n] : `${b[Math.floor(n / 10)]}${n % 10 ? ' ' + a[n % 10] : ''}`)
  const three = (n: number) => {
    const h = Math.floor(n / 100)
    const r = n % 100
    return `${h ? a[h] + ' Hundred' : ''}${h && r ? ' ' : ''}${r ? two(r) : ''}`
  }
  const crore = Math.floor(num / 10000000)
  const lakh = Math.floor((num % 10000000) / 100000)
  const thousand = Math.floor((num % 100000) / 1000)
  const rest = num % 1000
  const parts = [
    crore ? `${two(crore)} Crore` : '',
    lakh ? `${two(lakh)} Lakh` : '',
    thousand ? `${two(thousand)} Thousand` : '',
    rest ? three(rest) : ''
  ].filter(Boolean)
  return `${parts.join(' ')} Rupees Only`
}

/* ============================================================================
   SEEDED SAMPLE BILTIES (One real example of EACH of the 5 formats!)
   ============================================================================ */

function dAgo(days: number) {
  const d = new Date()
  d.setDate(d.getDate() - days)
  return d.toISOString().slice(0, 10)
}

export const SEEDED_FULL_BILTIES: FullBilty[] = [
  {
    id: 'FB-10482',
    lrNumber: 'COLD/801',
    formatType: 'reefer',
    templateId: 'tpl-reefer-cold',
    issueDate: dAgo(1),
    tripRef: 'TRP-1048',
    branch: 'Ahmedabad HO',
    consignorName: 'Arctic Foods Pvt Ltd',
    consignorGstin: '24AAACA1234A1Z5',
    consignorAddress: 'Plot 12, Sanand GIDC Phase II, Ahmedabad',
    consignorPhone: '9876543210',
    consigneeName: 'West Coast Mart Mumbai',
    consigneeGstin: '27AAACW9911B1Z8',
    consigneeAddress: 'Cold Storage Bay 4, Vashi APMC, Navi Mumbai',
    consigneePhone: '9820112233',
    origin: 'Ahmedabad',
    destination: 'Mumbai',
    deliveryAt: 'Vashi Cold Storage Gate 4',
    invoiceNo: 'AF-26-8841',
    invoiceDate: dAgo(1),
    invoiceValue: 640000,
    ewayBillNo: '241234567890',
    ewayValidUpto: dAgo(-3),
    vehicleNumber: 'GJ-01-AQ-4821',
    vehicleType: '20 ft Cold-Chain Reefer',
    transporterName: 'One Vision Transport',
    ownerName: 'One Vision Fleet',
    driverName: 'Ramesh Patel',
    driverPhone: '9876543210',
    licenseNo: 'GJ01-2016-0048219',
    tempMinC: '-18',
    tempMaxC: '-15',
    precoolTempC: '-18.4',
    sealNumber: 'SL-RF-99210',
    items: [
      { id: 'i1', description: 'Frozen Dairy & Ice Cream Tubs', hsnCode: '2105', packing: 'Insulated Boxes', packages: 140, actualWeightKg: 16200, chargedWeightKg: 16400, rate: 46000, rateUnit: 'Fixed', amount: 46000 }
    ],
    charges: { basicFreight: 46000, hamali: 1200, unloading: 0, doorPickup: 0, doorDelivery: 800, fov: 350, lrCharge: 150, detention: 0, other: 0, discount: 0, advance: 15000 },
    paymentTerms: 'To Be Billed',
    gstPayableBy: 'GTA (RCM 5%)',
    insurance: { riskType: 'CARRIER_RISK', company: 'ICICI Lombard Marine', policyNo: 'POL-881204', amount: 640000, date: dAgo(1) },
    remarks: 'Maintain -18°C continuous logger recording.',
    billed: false,
    invoiceRef: null,
    status: 'In Transit'
  },
  {
    id: 'FB-10479',
    lrNumber: 'OVT/LTL/20310',
    formatType: 'partload',
    templateId: 'tpl-modern-partload',
    issueDate: dAgo(2),
    tripRef: 'TRP-1047',
    branch: 'Surat Branch',
    consignorName: 'Nexus Industries',
    consignorGstin: '24AAACN5678B1Z2',
    consignorAddress: 'Ring Road Textile Market, Surat',
    consignorPhone: '9898112233',
    consigneeName: 'Deccan Garments Pune',
    consigneeGstin: '27AAACD1122K1Z4',
    consigneeAddress: 'Hinjewadi Logistics Park, Pune',
    consigneePhone: '9765001122',
    origin: 'Surat',
    destination: 'Pune',
    deliveryAt: 'Door Delivery · Hinjewadi',
    invoiceNo: 'NX-992',
    invoiceDate: dAgo(2),
    invoiceValue: 285000,
    ewayBillNo: '241298765432',
    ewayValidUpto: dAgo(-2),
    vehicleNumber: 'GJ-05-BX-1189',
    vehicleType: '32 ft Multi-Axle Container',
    transporterName: 'Swift Roadlines',
    ownerName: 'Harish Mehta',
    driverName: 'Mahesh Yadav',
    driverPhone: '9898112233',
    licenseNo: 'GJ05-2019-1122334',
    items: [
      { id: 'i2', description: 'Dyed Cotton Fabric Rolls', hsnCode: '5208', packing: 'Rolls', packages: 54, actualWeightKg: 2450, chargedWeightKg: 2600, rate: 8, rateUnit: 'Per Kg', amount: 20800 },
      { id: 'i3', description: 'Polyester Yarn Cartons', hsnCode: '5402', packing: 'Cartons', packages: 32, actualWeightKg: 1120, chargedWeightKg: 1200, rate: 400, rateUnit: 'Per Pkg', amount: 12800 }
    ],
    charges: { basicFreight: 33600, hamali: 950, unloading: 550, doorPickup: 0, doorDelivery: 900, fov: 0, lrCharge: 200, detention: 0, other: 0, discount: 0, advance: 10000 },
    paymentTerms: 'To Pay',
    gstPayableBy: 'Consignee',
    insurance: { riskType: 'OWNER_RISK', company: '', policyNo: '', amount: 0, date: '' },
    remarks: 'Keep dry. Tarpaulin sealed before dispatch.',
    billed: false,
    invoiceRef: null,
    status: 'Loaded'
  },
  {
    id: 'FB-10471',
    lrNumber: 'OVT/FTL/10488',
    formatType: 'ftl',
    templateId: 'tpl-classic-ftl',
    issueDate: dAgo(5),
    tripRef: 'TRP-1046',
    branch: 'Ahmedabad HO',
    consignorName: 'Metro Retail India',
    consignorGstin: '24AAACM9012C1Z9',
    consignorAddress: 'Metoda GIDC, Rajkot',
    consigneeName: 'Pink City Supermart',
    consigneeGstin: '08AAACP4455E1Z1',
    consigneeAddress: 'VKI Industrial Area, Jaipur',
    consignorPhone: '9414223344',
    consigneePhone: '9414889900',
    origin: 'Rajkot',
    destination: 'Jaipur',
    deliveryAt: 'Jaipur Main Depot',
    invoiceNo: 'MR-4410',
    invoiceDate: dAgo(5),
    invoiceValue: 920000,
    ewayBillNo: '241277665544',
    ewayValidUpto: dAgo(1),
    vehicleNumber: 'RJ-14-CD-7724',
    vehicleType: '32 ft Multi-Axle Container',
    transporterName: 'NorthStar Carriers',
    ownerName: 'Mahendra Choudhary',
    driverName: 'Vikram Singh',
    driverPhone: '9414223344',
    licenseNo: 'RJ14-2015-9988112',
    items: [
      { id: 'i4', description: 'FMCG Cartons & Personal Care Assorted', hsnCode: '3304', packing: 'Cartons', packages: 220, actualWeightKg: 20500, chargedWeightKg: 21000, rate: 62000, rateUnit: 'Fixed', amount: 62000 }
    ],
    charges: { basicFreight: 62000, hamali: 600, unloading: 0, doorPickup: 0, doorDelivery: 0, fov: 0, lrCharge: 200, detention: 0, other: 0, discount: 0, advance: 20000 },
    paymentTerms: 'Paid',
    gstPayableBy: 'GTA (RCM 5%)',
    insurance: { riskType: 'OWNER_RISK', company: '', policyNo: '', amount: 0, date: '' },
    remarks: 'Delivered intact with signed POD.',
    billed: true,
    invoiceRef: 'INV-2407',
    status: 'Billed'
  },
  {
    id: 'FB-10465',
    lrNumber: 'CORP/26-27/4508',
    formatType: 'corporate',
    templateId: 'tpl-corporate-gst',
    issueDate: dAgo(3),
    tripRef: 'TRP-1045',
    branch: 'Delhi NCR Hub',
    consignorName: 'Bharat Electronics',
    consignorGstin: '07AAACB3344D1Z1',
    consignorAddress: 'Okhla Industrial Estate, New Delhi',
    consignorPhone: '9811556677',
    consigneeName: 'Western Grid Corp',
    consigneeGstin: '27AAACW7788G1Z3',
    consigneeAddress: 'MIDC Rabale, Navi Mumbai',
    consigneePhone: '9820445566',
    origin: 'Delhi NCR',
    destination: 'Mumbai',
    deliveryAt: 'MIDC Rabale Plant 2',
    invoiceNo: 'BEL-26-7712',
    invoiceDate: dAgo(3),
    invoiceValue: 2450000,
    ewayBillNo: '071244332211',
    ewayValidUpto: dAgo(-4),
    vehicleNumber: 'DL-01-HG-9034',
    vehicleType: '32 ft Multi-Axle Container',
    transporterName: 'One Vision Transport',
    ownerName: 'One Vision Fleet',
    driverName: 'Sandeep Kumar',
    driverPhone: '9811556677',
    licenseNo: 'DL01-2017-5544332',
    items: [
      { id: 'i5', description: 'Solar Inverters 10kW Units', hsnCode: '8504', packing: 'Wooden Crates', packages: 48, actualWeightKg: 14800, chargedWeightKg: 15000, rate: 84000, rateUnit: 'Fixed', amount: 84000 }
    ],
    charges: { basicFreight: 84000, hamali: 1800, unloading: 1200, doorPickup: 0, doorDelivery: 1400, fov: 800, lrCharge: 200, detention: 0, other: 0, discount: 0, advance: 25000 },
    paymentTerms: 'To Be Billed',
    gstPayableBy: 'GTA (Forward 12%)',
    insurance: { riskType: 'CARRIER_RISK', company: 'New India Assurance', policyNo: 'NIA-26-99104', amount: 2450000, date: dAgo(3) },
    remarks: 'Fragile electronics · no double stacking.',
    billed: false,
    invoiceRef: null,
    status: 'In Transit'
  },
  {
    id: 'FB-10455',
    lrNumber: 'EXIM/612',
    formatType: 'container',
    templateId: 'tpl-container-exim',
    issueDate: dAgo(4),
    tripRef: 'TRP-1043',
    branch: 'JNPT Port Desk',
    consignorName: 'Kaveri Auto Components',
    consignorGstin: '33AAACK6655F1Z7',
    consignorAddress: 'Sriperumbudur Industrial Park, Chennai',
    consignorPhone: '9840778899',
    consigneeName: 'Mundra Export CFS',
    consigneeGstin: '24AAACM2233H1Z6',
    consigneeAddress: 'Mundra Port Terminal 2, Gujarat',
    consigneePhone: '9825009988',
    origin: 'Chennai',
    destination: 'Mundra Port',
    deliveryAt: 'CFS Gate 1, Mundra',
    invoiceNo: 'KAC-EXP-309',
    invoiceDate: dAgo(4),
    invoiceValue: 3800000,
    ewayBillNo: '331288776655',
    ewayValidUpto: dAgo(-2),
    vehicleNumber: 'TN-09-TR-6615',
    vehicleType: 'Heavy Steel Flatbed Trailer',
    transporterName: 'One Vision Transport',
    ownerName: 'One Vision Fleet',
    driverName: 'Karthik Rajan',
    driverPhone: '9840778899',
    licenseNo: 'TN09-2014-3322110',
    containerNo: 'MSKU 884210 9',
    containerSize: '40 ft High Cube',
    shippingLine: 'Maersk Line',
    vesselBlNo: 'MAEU-26128810',
    dimensionsLwh: '40 × 8 × 9.6 ft',
    portName: 'Mundra / JNPT',
    items: [
      { id: 'i6', description: 'Export Stamped Steel Chassis Frames', hsnCode: '8708', packing: 'Steel Skids', packages: 24, actualWeightKg: 24500, chargedWeightKg: 25000, rate: 4800, rateUnit: 'Per MT', amount: 120000 }
    ],
    charges: { basicFreight: 120000, hamali: 0, unloading: 0, doorPickup: 0, doorDelivery: 0, fov: 1500, lrCharge: 300, detention: 0, other: 2500, discount: 0, advance: 40000 },
    paymentTerms: 'To Be Billed',
    gstPayableBy: 'GTA (RCM 5%)',
    insurance: { riskType: 'CARRIER_RISK', company: 'HDFC ERGO Marine', policyNo: 'ERGO-990211', amount: 3800000, date: dAgo(4) },
    remarks: 'Port cut-off 18:00 hrs. Escort not required.',
    billed: false,
    invoiceRef: null,
    status: 'In Transit'
  }
]

/* ============================================================================
   PERSISTENCE HELPERS
   ============================================================================ */

export function loadTemplates(): BiltyTemplate[] {
  try {
    const raw = localStorage.getItem(TEMPLATES_KEY)
    if (!raw) return DEFAULT_TEMPLATES
    const parsed = JSON.parse(raw) as BiltyTemplate[]
    return Array.isArray(parsed) && parsed.length ? parsed : DEFAULT_TEMPLATES
  } catch {
    return DEFAULT_TEMPLATES
  }
}

export function saveTemplates(templates: BiltyTemplate[]) {
  localStorage.setItem(TEMPLATES_KEY, JSON.stringify(templates))
}

export function loadFullBilties(): FullBilty[] {
  try {
    const raw = localStorage.getItem(BILTIES_KEY)
    if (!raw) return SEEDED_FULL_BILTIES
    const parsed = JSON.parse(raw) as FullBilty[]
    return Array.isArray(parsed) && parsed.length ? parsed : SEEDED_FULL_BILTIES
  } catch {
    return SEEDED_FULL_BILTIES
  }
}

export function saveFullBilties(bilties: FullBilty[]) {
  localStorage.setItem(BILTIES_KEY, JSON.stringify(bilties))
}

export function formatNextLr(template: BiltyTemplate): string {
  return `${template.prefix}${template.nextNumber}`
}

export function createEmptyBilty(template: BiltyTemplate): FullBilty {
  return {
    id: `FB-${Date.now()}`,
    lrNumber: formatNextLr(template),
    formatType: template.formatType,
    templateId: template.id,
    issueDate: new Date().toISOString().slice(0, 10),
    tripRef: '',
    branch: 'Ahmedabad HO',
    consignorName: '',
    consignorGstin: '',
    consignorAddress: '',
    consignorPhone: '',
    consigneeName: '',
    consigneeGstin: '',
    consigneeAddress: '',
    consigneePhone: '',
    origin: '',
    destination: '',
    deliveryAt: '',
    invoiceNo: '',
    invoiceDate: new Date().toISOString().slice(0, 10),
    invoiceValue: 0,
    ewayBillNo: '',
    ewayValidUpto: '',
    vehicleNumber: '',
    vehicleType: template.formatType === 'reefer' ? '20 ft Cold-Chain Reefer' : template.formatType === 'container' ? '40 ft Container Trailer' : '32 ft Multi-Axle Container',
    transporterName: 'One Vision Transport',
    ownerName: '',
    driverName: '',
    driverPhone: '',
    licenseNo: '',
    tempMinC: template.formatType === 'reefer' ? '-18' : '',
    tempMaxC: template.formatType === 'reefer' ? '-15' : '',
    precoolTempC: '',
    sealNumber: '',
    containerNo: '',
    containerSize: template.formatType === 'container' ? '40 ft High Cube' : '',
    shippingLine: '',
    vesselBlNo: '',
    dimensionsLwh: '',
    portName: '',
    items: [
      {
        id: `it-${Date.now()}`,
        description: '',
        hsnCode: '',
        packing: 'Cartons',
        packages: 0,
        actualWeightKg: 0,
        chargedWeightKg: 0,
        rate: 0,
        rateUnit: template.formatType === 'partload' ? 'Per Kg' : 'Fixed',
        amount: 0
      }
    ],
    charges: {
      basicFreight: 0,
      hamali: 0,
      unloading: 0,
      doorPickup: 0,
      doorDelivery: 0,
      fov: 0,
      lrCharge: 200,
      detention: 0,
      other: 0,
      discount: 0,
      advance: 0
    },
    paymentTerms: 'To Be Billed',
    gstPayableBy: 'GTA (RCM 5%)',
    insurance: {
      riskType: 'OWNER_RISK',
      company: '',
      policyNo: '',
      amount: 0,
      date: ''
    },
    remarks: '',
    billed: false,
    invoiceRef: null,
    status: 'Loaded'
  }
}
