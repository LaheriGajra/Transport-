export const marketingFeatures = [
  {
    title: 'Letter Head',
    blurb: 'Create and share professional letterheads anytime, anywhere. No need for manual designing—your company details are auto-fetched. Share digitally with clients in just one click.'
  },
  {
    title: 'Driver Attendance',
    blurb: 'Easily mark and manage driver attendance from the workspace. Automatically calculate salaries and deductions based on working days. Track advance payments given to drivers for transparent settlements.'
  },
  {
    title: 'Website Design & Hosting',
    blurb: 'TransWeb offers website development and hosting for transporters. Get a modern, mobile-friendly website to showcase your business online with reliable service delivery.'
  },
  {
    title: 'Invoice',
    blurb: 'Make Digital Invoice (without GST) / Tax Invoice by selecting unbilled Lorry Receipts / Bilty and maintain Party Ledger from transit amount (transport charges).'
  },
  {
    title: 'Ledger',
    blurb: 'Manage account for Consignor / Consignee & Truck Supplier. Add pending payment reminders & download ledger reports for date range to verify accounts.'
  },
  {
    title: 'Loading Slip',
    blurb: 'Quickly identify loading vehicles arriving at company premises. Useful for gate entry while sending truck for loading before generating Bilty or Lorry Receipt.'
  },
  {
    title: 'Lorry Receipt',
    blurb: 'Get transit details such as sender, receiver, truck, material, freight and POD details. As well as add freight entry into transport ledger / account.'
  },
  {
    title: 'Memo',
    blurb: 'Sending goods via 3rd party transporter (forwarding booking to next carrier). Build transit pass / memo for parcel booking without revealing freight.'
  },
  {
    title: 'Quotation',
    blurb: 'Transporter can generate quotation and confirm fleet quickly. Consignee can ask transporters to submit quotation for given routes to collect rates and confirm trip.'
  },
  {
    title: 'Truck Hiring Note',
    blurb: "Helpful to keep track of freight commitment with truck supplier and manage supplier's account with ease. Share Truck hiring note / Truck note quickly."
  },
  {
    title: 'Reports',
    blurb: 'Download GST report, LR, Invoice, Loading Slip report for archiving for any date range in both Excel and PDF format.'
  },
  {
    title: 'Expense Voucher',
    blurb: 'Transporters can manage personal expenses directly by creating Expense Voucher (Cash Voucher). They can also keep track of advance cash.'
  },
  {
    title: 'Payment receipt For Party',
    blurb: 'Transporter can easily provide payment receipt when payment received from party (Consignor/Consignee) by adding ledger entry.'
  },
  {
    title: 'Paid Advice',
    blurb: 'Transporter can easily provide paid payment receipt when payment given to truck supplier/provider by adding ledger entry.'
  },
  {
    title: 'Subuser',
    blurb: 'Transporter can provide restricted access to their subuser for LR, Invoice, Loading Slip, Memo, Truck Hiring Note, Ledger etc.'
  },
  {
    title: 'Visiting card',
    blurb: 'User can generate their personalised visiting card and share it with party / other brokers / transporters.'
  }
]

export const marketingStats = [
  { value: '1.25+ Cr', label: 'Digital Documents Generated' },
  { value: '1200+', label: 'Trees Saved' },
  { value: '4.6', label: 'App Store Rating' },
  { value: '4.7', label: 'Play Store Rating' }
]

export const marketingReviews = [
  { name: 'Lalleet Mehta', rating: '4.5/5', text: 'Amazing app. Hats off to the people who made this creative application. Offers every feature for creating bilty. Highly recommend for transporters.' },
  { name: 'Agarwal Shifting Division', rating: '4.5/5', text: 'Very helpful application for creating Consignment Copy. Very nice and fantastic, so simple — the biggest solution for all transporters.' },
  { name: 'Ahmed Khan', rating: '4.5/5', text: 'This app is very nice easy to create LR. Share LR to consignors and consignee.' },
  { name: 'Ronaksnooka Patel', rating: '5/5', text: "It's very nice and helpful for transport and also very good response from customer service. Easy to operate and all features available." },
  { name: 'Rohit Road Carrier Pvt Ltd', rating: '5/5', text: 'Really amazed to see how this works. It made all my work very easy. Very helpful and must use for transporters/brokers.' },
  { name: 'Rivon Logistics', rating: '5/5', text: 'Great platform for logistics needs. User-friendly interface, generating LR online saves a lot of time. Smooth tracking and documentation.' }
]

export const marketingCerts = [
  { title: 'ISO 9001:2015', sub: 'Quality management' },
  { title: 'ISO/IEC 27001:2022', sub: 'Information security' },
  { title: 'D-U-N-S Registered', sub: 'Business identity' },
  { title: 'IEC', sub: 'Import Export Code' }
]

export const marketingPlans = [
  { id: 'starter', price: 295, days: 30, label: 'Starter', note: 'Web access · core documents' },
  { id: 'growth', price: 1999, days: 100, label: 'Growth', note: 'Web + ops desk · popular' },
  { id: 'business', price: 4999, days: 360, label: 'Business', note: 'Full year · all modules' },
  { id: 'enterprise', price: 14999, days: 1080, label: 'Enterprise', note: '3 years · priority support' }
]

export const faqItems = [
  {
    q: 'What is TransWeb?',
    a: 'TransWeb is a cloud transport desk to generate LR / Bilty, invoices, loading slips, hiring notes, transit passes, payment receipts, paid advice and more from any browser for transporters.'
  },
  {
    q: 'How does SIM tracking work?',
    a: 'Enter vehicle number and driver mobile, then send the WhatsApp / consent link. The driver opens it on their phone, taps Allow, and shares free live GPS. The office map shows their real location — not a guess from the mobile number. Paid SIM LBS is optional for telecom locate without the phone link.'
  },
  {
    q: 'Can I fill LR from e-way bill?',
    a: 'Yes — enter the 12-digit EWB on Bilty and click Fetch & fill. Mock auto-fill is free for demos. Real government portal data is not free; it needs a paid GSP/ASP API key.'
  },
  {
    q: 'Can multiple staff use one company?',
    a: 'Yes. Admins can create sub-users with roles such as Operations, Accounts, Dispatch or Viewer from Users & Roles.'
  },
  {
    q: 'Is there a free trial / pricing?',
    a: 'Click the plan price you want: Starter ₹295, Growth ₹1,999, Business ₹4,999, Enterprise ₹14,999. Settings opens checkout for that amount. For Razorpay to show the same ₹ amount (not a fixed shared link), add test Key ID + Secret from the Razorpay dashboard, or set one Payment Link per plan in env.'
  },
  {
    q: 'Who is TransWeb for?',
    a: 'TransWeb is for transporters, brokers and fleet offices. Create documents, run billing, manage parties and track consignments from one company login.'
  }
]
