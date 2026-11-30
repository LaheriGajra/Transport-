import 'dotenv/config'
import bcrypt from 'bcryptjs'
import { PrismaClient, UserRole } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
  await prisma.invoiceBilty.deleteMany()
  await prisma.creditDebitNote.deleteMany()
  await prisma.marketplacePost.deleteMany()
  await prisma.directoryEntry.deleteMany()
  await prisma.driverAttendance.deleteMany()
  await prisma.payment.deleteMany()
  await prisma.expense.deleteMany()
  await prisma.invoice.deleteMany()
  await prisma.pod.deleteMany()
  await prisma.memo.deleteMany()
  await prisma.hiringNote.deleteMany()
  await prisma.bilty.deleteMany()
  await prisma.loadingSlip.deleteMany()
  await prisma.quotation.deleteMany()
  await prisma.booking.deleteMany()
  await prisma.ledgerEntry.deleteMany()
  await prisma.trackingPing.deleteMany()
  await prisma.trackingDevice.deleteMany()
  await prisma.report.deleteMany()
  await prisma.trip.deleteMany()
  await prisma.vehicle.deleteMany()
  await prisma.transporter.deleteMany()
  await prisma.customer.deleteMany()
  await prisma.user.deleteMany()
  await prisma.branch.deleteMany()
  await prisma.company.deleteMany()

  const company = await prisma.company.create({
    data: {
      name: 'One Vision Technology',
      email: 'admin@onevision.in',
      phone: '+91 90000 00000',
      gstin: '27AABCA1234A1Z5',
      address: 'Mumbai, Maharashtra, India',
      productName: 'TransWeb',
      letterheadNote: 'Goods consigned as per declarations. Subject to company terms of carriage.'
    }
  })

  const mumbai = await prisma.branch.create({
    data: { companyId: company.id, name: 'Mumbai HO', code: 'MUM', city: 'Mumbai', manager: 'Laheri Gajra', status: 'Active' }
  })
  await prisma.branch.create({
    data: { companyId: company.id, name: 'Pune Branch', code: 'PUN', city: 'Pune', manager: 'Operations Team', status: 'Active' }
  })

  const passwordHash = await bcrypt.hash('Demo@123', 12)
  await prisma.user.create({
    data: {
      companyId: company.id,
      branchId: mumbai.id,
      name: 'Laheri Gajra',
      email: 'demo@onevision.in',
      passwordHash,
      role: UserRole.OWNER
    }
  })
  await prisma.user.create({
    data: {
      companyId: company.id,
      branchId: mumbai.id,
      name: 'Operations Team',
      email: 'ops@onevision.in',
      passwordHash,
      role: UserRole.OPERATIONS
    }
  })

  const [northstar, apex, meridian] = await Promise.all([
    prisma.customer.create({
      data: { companyId: company.id, code: 'CUS-01', name: 'Northstar Imports', contactPerson: 'Amit Shah', phone: '+91 98200 11223', city: 'Mumbai', gstin: '27AAACN1234A1Z5', outstanding: 28500 }
    }),
    prisma.customer.create({
      data: { companyId: company.id, code: 'CUS-02', name: 'Apex Consumer Goods', contactPerson: 'Neha Patel', phone: '+91 98200 22334', city: 'Pune', gstin: '27AABCA2345B1Z2', outstanding: 0 }
    }),
    prisma.customer.create({
      data: { companyId: company.id, code: 'CUS-03', name: 'Meridian Exports', contactPerson: 'Rohan Mehta', phone: '+91 98200 33445', city: 'Navi Mumbai', gstin: '27AACCM3456C1Z9', outstanding: 59000 }
    })
  ])

  const [patel] = await Promise.all([
    prisma.transporter.create({
      data: { companyId: company.id, code: 'TRN-01', name: 'Patel Roadways', contactPerson: 'Kunal Patel', phone: '+91 98700 11111', city: 'Mumbai', gstin: '27AABCP1111P1Z1', payable: 33200, accountLast4: '4821', bankName: 'HDFC Bank', ifsc: 'HDFC0001234' }
    }),
    prisma.transporter.create({
      data: { companyId: company.id, code: 'TRN-02', name: 'Shree Cargo', contactPerson: 'Vijay Shah', phone: '+91 98700 22222', city: 'Ahmedabad', gstin: '24AABCS2222S1Z2', payable: 38000, accountLast4: '9033', bankName: 'ICICI Bank', ifsc: 'ICIC0000456' }
    })
  ])

  await Promise.all([
    prisma.vehicle.create({ data: { companyId: company.id, code: 'VEH-01', vehicleNumber: 'MH 04 KT 2189', vehicleType: '32 ft container', driverName: 'Ramesh Yadav', capacityTons: '9 MT', status: 'On Trip' } }),
    prisma.vehicle.create({ data: { companyId: company.id, code: 'VEH-02', vehicleNumber: 'MH 12 PQ 7301', vehicleType: 'Trailer', driverName: 'Suresh Pawar', capacityTons: '15 MT', status: 'Available' } }),
    prisma.vehicle.create({ data: { companyId: company.id, code: 'VEH-03', vehicleNumber: 'GJ 05 BX 9042', vehicleType: '14 ft truck', driverName: 'Imran Khan', capacityTons: '4 MT', status: 'Available' } })
  ])

  const [trip1048, trip1047, trip1046] = await Promise.all([
    prisma.trip.create({
      data: {
        companyId: company.id, branchId: mumbai.id, tripNumber: 'TRP-1048', customerId: northstar.id, transporterId: patel.id,
        customerName: 'Northstar Imports', origin: 'Mumbai', destination: 'Pune', vehicleNumber: 'MH 04 KT 2189',
        freightAmount: 24500, status: 'IN_TRANSIT', progress: 68
      }
    }),
    prisma.trip.create({
      data: {
        companyId: company.id, branchId: mumbai.id, tripNumber: 'TRP-1047', customerId: apex.id,
        customerName: 'Apex Consumer Goods', origin: 'Surat', destination: 'Mumbai', vehicleNumber: 'GJ 05 BX 9042',
        freightAmount: 18000, status: 'DELIVERED', progress: 100
      }
    }),
    prisma.trip.create({
      data: {
        companyId: company.id, branchId: mumbai.id, tripNumber: 'TRP-1046', customerId: meridian.id,
        customerName: 'Meridian Exports', origin: 'Nashik', destination: 'Ahmedabad', vehicleNumber: 'MH 15 GN 6621',
        freightAmount: 31200, status: 'LOADING', progress: 22
      }
    }),
    prisma.trip.create({
      data: {
        companyId: company.id, branchId: mumbai.id, tripNumber: 'TRP-1045', customerId: northstar.id,
        customerName: 'Northstar Imports', origin: 'Pune', destination: 'Bengaluru', vehicleNumber: 'MH 12 PQ 7301',
        freightAmount: 42000, status: 'BOOKED', progress: 5
      }
    })
  ])

  const bilty1 = await prisma.bilty.create({
    data: {
      companyId: company.id,
      lrNumber: 'OVT/LR/26-27/001',
      tripRef: 'TRP-1048',
      issueDate: '2026-11-13',
      consignor: 'Northstar Imports',
      consignee: 'Northstar Imports - Pune Depot',
      origin: 'Mumbai',
      destination: 'Pune',
      truck: 'MH 04 KT 2189',
      transporter: 'Patel Roadways',
      goodsDesc: 'Industrial components',
      packages: '120 cartons',
      weight: '9 MT',
      freight: 24500,
      advance: 5000,
      paidBy: 'To Pay',
      driver: 'Ramesh Yadav',
      driverPhone: '+91 90000 11111',
      remarks: 'Handle with care',
      status: 'Issued',
      billed: false
    }
  })
  const bilty2 = await prisma.bilty.create({
    data: {
      companyId: company.id,
      lrNumber: 'OVT/LR/26-27/002',
      tripRef: 'TRP-1047',
      issueDate: '2026-11-12',
      consignor: 'Apex Consumer Goods',
      consignee: 'Apex Mumbai Depot',
      origin: 'Surat',
      destination: 'Mumbai',
      truck: 'GJ 05 BX 9042',
      transporter: 'One Vision Technology',
      goodsDesc: 'Packaged goods',
      packages: '80 boxes',
      weight: '4 MT',
      freight: 18000,
      advance: 18000,
      paidBy: 'Paid',
      driver: 'Imran Khan',
      status: 'Delivered',
      billed: true,
      invoiceRef: 'OVT/26-27/013'
    }
  })
  await prisma.bilty.create({
    data: {
      companyId: company.id,
      lrNumber: 'OVT/LR/26-27/003',
      tripRef: 'TRP-1046',
      issueDate: '2026-11-11',
      consignor: 'Meridian Exports',
      consignee: 'Meridian Ahmedabad Depot',
      origin: 'Nashik',
      destination: 'Ahmedabad',
      truck: 'MH 15 GN 6621',
      transporter: 'Shree Cargo',
      goodsDesc: 'Export cargo',
      packages: '1 x 32 ft',
      weight: '12 MT',
      freight: 31200,
      advance: 10000,
      paidBy: 'To Pay',
      status: 'Issued',
      billed: false
    }
  })

  const paidInvoice = await prisma.invoice.create({
    data: {
      companyId: company.id,
      customerId: apex.id,
      tripId: trip1047.id,
      invoiceNumber: 'OVT/26-27/013',
      customerName: 'Apex Consumer Goods',
      tripRef: 'TRP-1047',
      issueDate: '12 Nov 2026',
      subtotal: 18000,
      taxAmount: 0,
      total: 18000,
      received: 18000,
      status: 'PAID'
    }
  })
  await prisma.invoiceBilty.create({ data: { invoiceId: paidInvoice.id, biltyId: bilty2.id } })

  await Promise.all([
    prisma.booking.create({ data: { companyId: company.id, bookingNumber: 'BKG-208', customer: 'Northstar Imports', origin: 'Mumbai', destination: 'Pune', requestedDate: '16 Nov 2026', status: 'Confirmed' } }),
    prisma.quotation.create({
      data: {
        companyId: company.id, quoteNumber: 'QTN-031', customer: 'Meridian Exports', route: 'Nashik → Ahmedabad',
        origin: 'Nashik', destination: 'Ahmedabad', vehicleType: '32 ft', freightAmount: 31200,
        validUntil: '20 Nov 2026', quoteDate: '2026-11-10', status: 'Sent'
      }
    }),
    prisma.loadingSlip.create({
      data: {
        companyId: company.id, slipNumber: 'LS-0001', tripRef: 'TRP-1046', party: 'Meridian Exports',
        vehicleNumber: 'MH 15 GN 6621', loadingPoint: 'Nashik Warehouse', material: 'Packaged goods',
        packages: '40', slipDate: '2026-11-11', status: 'Loading'
      }
    }),
    prisma.hiringNote.create({
      data: {
        companyId: company.id, hiringNumber: 'THN-0001', transporter: 'Patel Roadways', vehicleNumber: 'MH 04 KT 2189',
        route: 'Mumbai → Pune', origin: 'Mumbai', destination: 'Pune', freightAmount: 19000, advanceAmount: 5000,
        balanceAmount: 14000, hiringDate: '2026-11-13', status: 'Confirmed'
      }
    }),
    prisma.memo.create({
      data: {
        companyId: company.id, memoNumber: 'MEM-031', tripRef: 'TRP-1048', forwarder: 'Patel Roadways',
        lrNumber: 'OVT/LR/26-27/001', origin: 'Mumbai', destination: 'Pune', amount: 2500,
        terms: 'To Pay', memoDate: '2026-11-13', status: 'Issued'
      }
    }),
    prisma.pod.create({
      data: {
        companyId: company.id, podNumber: 'POD-018', tripRef: 'TRP-1047', lrNumber: 'OVT/LR/26-27/002',
        receiver: 'Apex Mumbai Depot', deliveryDate: '2026-11-15', receivedBy: 'Store Incharge',
        condition: 'Good', verification: 'Verified'
      }
    }),
    prisma.invoice.create({
      data: {
        companyId: company.id, customerId: northstar.id, tripId: trip1048.id, invoiceNumber: 'OVT/26-27/014',
        customerName: 'Northstar Imports', tripRef: 'TRP-1048', issueDate: '13 Nov 2026',
        subtotal: 24500, taxAmount: 0, total: 24500, received: 0, status: 'DRAFT'
      }
    }),
    prisma.payment.create({
      data: {
        companyId: company.id, tripId: trip1048.id, paymentNumber: 'ADV-0001', direction: 'PAYABLE',
        docType: 'PAID_ADVICE', partyName: 'Patel Roadways', tripRef: 'TRP-1048', lrNumber: 'OVT/LR/26-27/001',
        paymentDate: '2026-11-13', amount: 5000, mode: 'NEFT', status: 'PAID', reference: 'NEFT-DEMO-8821'
      }
    }),
    prisma.payment.create({
      data: {
        companyId: company.id, tripId: trip1047.id, paymentNumber: 'RCP-0001', direction: 'RECEIVABLE',
        docType: 'PAYMENT_RECEIPT', partyName: 'Apex Consumer Goods', tripRef: 'TRP-1047',
        invoiceRef: 'OVT/26-27/013', paymentDate: '2026-11-12', amount: 18000, mode: 'UPI', status: 'PAID', reference: 'UPI-DEMO-7744'
      }
    }),
    prisma.expense.create({
      data: {
        companyId: company.id, tripId: trip1048.id, voucherNumber: 'EXP-091', category: 'Toll',
        tripRef: 'TRP-1048', payee: 'Fastag', amount: 850, paymentMode: 'FASTag', expenseDate: '2026-11-13', remarks: 'Expressway'
      }
    }),
    prisma.ledgerEntry.create({
      data: {
        companyId: company.id, entryNumber: 'LED-001', entryDate: '13 Nov 2026', party: 'Northstar Imports',
        partyType: 'CUSTOMER', reference: 'OVT/LR/26-27/001', debit: '₹ 24,500', credit: '—', balance: '₹ 28,500'
      }
    }),
    prisma.trackingDevice.create({
      data: {
        companyId: company.id,
        deviceCode: 'GPS-001',
        deviceToken: 'tw_mobile_mh04kt2189_001',
        vehicleNumber: 'MH 04 KT 2189',
        driverName: 'Ramesh Yadav',
        driverPhone: '9876543210',
        tripRef: 'TRP-1048',
        source: 'SIM',
        consentStatus: 'NONE',
        consentToken: 'consent_demo_mh04kt2189',
        status: 'OFFLINE',
        location: null,
        lastUpdate: null,
        latitude: null,
        longitude: null
      }
    }),
    prisma.trackingDevice.create({
      data: {
        companyId: company.id,
        deviceCode: 'GPS-002',
        deviceToken: 'tw_gps_mh12ef7890_002',
        vehicleNumber: 'MH 12 EF 7890',
        driverName: 'Suresh Patil',
        driverPhone: '9123456780',
        tripRef: null,
        source: 'GPS_TRACKER',
        consentStatus: 'NONE',
        status: 'OFFLINE',
        location: null,
        lastUpdate: null,
        latitude: null,
        longitude: null
      }
    }),
    prisma.driverAttendance.create({
      data: {
        companyId: company.id, recordNumber: 'ATT-0001', attendanceDate: '2026-11-16',
        driverName: 'Ramesh Yadav', vehicleNumber: 'MH 04 KT 2189', status: 'Present', dailyRate: 1200
      }
    }),
    prisma.report.create({
      data: {
        companyId: company.id, reportCode: 'RPT-01', name: 'LR register',
        description: 'Lorry receipts for selected period', period: 'This month', action: 'Export'
      }
    }),
    prisma.report.create({
      data: {
        companyId: company.id, reportCode: 'RPT-02', name: 'GST / tax summary',
        description: 'Invoice tax and freight totals', period: 'This month', action: 'Export'
      }
    }),
    prisma.directoryEntry.create({
      data: {
        companyId: company.id, entryCode: 'DIR-001', name: 'Patel Roadways', entryType: 'TRANSPORTER',
        city: 'Mumbai', state: 'Maharashtra', phone: '+91 98700 11111', routes: 'Mumbai-Delhi, Mumbai-Pune'
      }
    }),
    prisma.directoryEntry.create({
      data: {
        companyId: company.id, entryCode: 'DIR-002', name: 'West Coast Brokers', entryType: 'BROKER',
        city: 'Surat', state: 'Gujarat', phone: '+91 98700 33333', routes: 'Surat-Mumbai, Surat-Ahmedabad'
      }
    }),
    prisma.marketplacePost.create({
      data: {
        companyId: company.id, postNumber: 'POST-0001', postType: 'LOAD', origin: 'Mumbai', destination: 'Delhi',
        vehicleType: '32 MT', material: 'Industrial components', rate: 68000, contactName: 'Ops Desk',
        contactPhone: '+91 90000 00000', notes: 'Urgent loading tomorrow', status: 'Open'
      }
    }),
    prisma.marketplacePost.create({
      data: {
        companyId: company.id, postNumber: 'POST-0002', postType: 'TRUCK', origin: 'Pune', destination: 'Ahmedabad',
        vehicleType: '20 MT', material: 'Available truck', rate: 42000, contactName: 'Fleet Desk',
        contactPhone: '+91 90000 00000', status: 'Open'
      }
    }),
    prisma.creditDebitNote.create({
      data: {
        companyId: company.id, noteNumber: 'CN-0001', noteType: 'CREDIT', partyName: 'Northstar Imports',
        amount: 1500, reason: 'Freight adjustment', reference: 'OVT/LR/26-27/001', noteDate: '2026-11-14'
      }
    })
  ])

  console.log('Seeded One Vision Technology workspace')
  console.log('Demo login: demo@onevision.in / Demo@123')
  void bilty1
  void trip1046
}

main()
  .catch((error) => {
    console.error(error)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
