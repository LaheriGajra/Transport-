import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowRight, BookOpen, CheckCircle2, HelpCircle, ShieldCheck, X } from 'lucide-react'

const WORKFLOW_STEPS = [
  { step: '01', title: 'Quotation (Rate Card)', desc: 'Give customer freight rate, truck size & validity before booking.', to: '/quotations' },
  { step: '02', title: 'Booking / Order', desc: 'Confirm load pickup city, delivery city & required date.', to: '/bookings' },
  { step: '03', title: 'Loading Slip (Gate Entry)', desc: 'Record truck arrival at factory gate before issuing legal Bilty.', to: '/loading' },
  { step: '04', title: 'Lorry Receipt / Bilty (LR)', desc: 'The legal consignment note — 4 copies (Consignor, Consignee, Driver, Office) + 12-digit E-Way Bill.', to: '/bilty' },
  { step: '05', title: 'Truck Hiring Note & Memo', desc: 'If hired from a broker/market truck: record advance & balance (Hiring Note) and hide customer freight (Memo).', to: '/hiring' },
  { step: '06', title: 'Live 3D & SIM Tracking', desc: 'Monitor truck live on highway, log diesel/toll/driver bhatta expenses.', to: '/live-3d' },
  { step: '07', title: 'Delivery & POD', desc: 'Capture receiver stamp/signature & verify goods arrived with zero shortage/damage.', to: '/pod' },
  { step: '08', title: 'GST Invoice (from Unbilled LRs)', desc: 'Bundle unbilled LRs into 1 invoice with RCM 5% or Forward Charge 12% GST. Locks LRs to stop double-billing.', to: '/billing' },
  { step: '09', title: 'Payment Receipt & Paid Advice', desc: 'Record customer collections & supplier payouts. Auto-updates party Khata/Ledger.', to: '/payment-receipts' },
  { step: '10', title: 'Trip Profit & Loss + Reports', desc: 'Freight − Truck Hiring − Diesel/Toll/Bhatta = True Net Profit per trip + GST summary.', to: '/reports' }
]

const ONLINELR_FIXES = [
  { title: 'Zero Double-Billing Lock', desc: 'Once an LR is added to an invoice, it automatically marks as Billed and disappears from Unbilled LRs.' },
  { title: 'Self-Serve Print Templates (No Support Ticket)', desc: 'Switch Bilty between A4 Full Sheet, A5 Compact, and 80mm Thermal Receipt instantly inside the preview.' },
  { title: 'Built-in GST Calculator (RCM 5% / FC 12%)', desc: 'Auto-splits CGST + SGST (intra-state) vs IGST (inter-state) vs RCM 0% recipient-pays.' },
  { title: 'True Trip Profit & Loss (P&L)', desc: 'OnlineLR stops at revenue; TransWeb subtracts truck hiring + diesel + toll + bhatta to show exact trip profit.' },
  { title: 'Offline-Safe Backup & Restore', desc: 'Export/restore full workspace JSON inside Settings so highway network drops never wipe data.' },
  { title: '1-Click WhatsApp Sharing', desc: 'Send formatted Bilty, Invoice, and Payment reminders to parties and drivers directly via WhatsApp.' },
  { title: 'Driver Copy Freight Privacy', desc: 'Selecting the Driver copy on any Bilty automatically hides freight amounts from the printout.' },
  { title: 'Real-Time 3D Command Center', desc: 'Track India highway corridors, chase moving trucks in 3D, and inspect vehicles with openable cargo doors.' }
]

const GLOSSARY = [
  ['LR / Bilty / CNote / GR', 'Lorry Receipt — the legal proof that a transporter received goods to carry from City A to City B.'],
  ['Consignor / Consignee', 'Consignor = Sender (factory/seller). Consignee = Receiver (buyer/warehouse).'],
  ['To Pay / Paid / TBB', 'To Pay = Receiver pays on delivery. Paid = Sender paid upfront. TBB (To Be Billed) = Monthly credit billing.'],
  ['E-Way Bill (EWB)', 'Mandatory 12-digit GST document for moving goods worth over ₹50,000 across/within states.'],
  ['Truck Hiring Note (THN)', 'Contract with an outside truck owner/broker specifying agreed hire freight, advance paid & balance due.'],
  ['Memo / Challan / Manifest', 'Dispatch sheet sent with a hired/forwarding truck — lists goods & route while hiding what your customer pays you.'],
  ['POD (Proof of Delivery)', 'Signed & stamped LR returned after unloading. Without POD, corporate customers refuse to pay the invoice!'],
  ['RCM 5% vs Forward 12%', 'Under GST, most transporters use RCM (customer pays 5% GST directly to govt). Forward Charge adds 12% GST on the invoice.'],
  ['Khata / Ledger', 'Running account balance showing how much a customer owes you (Dr) or you owe a truck owner (Cr).'],
  ['Bhatta / Hamali', 'Bhatta = Driver daily food/highway allowance. Hamali = Loading/unloading labor charge.'],
  ['Detention / Halting', 'Extra daily charge billed to the customer if their warehouse delays loading or unloading the truck.']
]

export default function GuideDrawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [tab, setTab] = useState<'flow' | 'fixes' | 'glossary'>('flow')
  const navigate = useNavigate()

  if (!open) return null

  return (
    <div className="tw-guide-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose() }}>
      <aside className="tw-guide-drawer" role="dialog" aria-modal="true" aria-label="Transporter Guide">
        <div className="tw-guide-head">
          <div>
            <span className="tw-guide-eyebrow"><BookOpen size={13} /> BUILT-IN PLAYBOOK</span>
            <h2>Transporter Workflow Guide</h2>
            <p>Everything a developer or new operator needs to run a real Indian transport business.</p>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close guide"><X size={18} /></button>
        </div>

        <div className="tw-guide-tabs">
          <button type="button" className={tab === 'flow' ? 'active' : ''} onClick={() => setTab('flow')}>
            10-Step Flow
          </button>
          <button type="button" className={tab === 'fixes' ? 'active' : ''} onClick={() => setTab('fixes')}>
            OnlineLR Fixes
          </button>
          <button type="button" className={tab === 'glossary' ? 'active' : ''} onClick={() => setTab('glossary')}>
            <HelpCircle size={13} /> Glossary
          </button>
        </div>

        <div className="tw-guide-body">
          {tab === 'flow' && (
            <div className="tw-guide-list">
              {WORKFLOW_STEPS.map((item) => (
                <button
                  type="button"
                  key={item.step}
                  className="tw-guide-step"
                  onClick={() => {
                    navigate(item.to)
                    onClose()
                  }}
                >
                  <em>{item.step}</em>
                  <div>
                    <b>{item.title}</b>
                    <small>{item.desc}</small>
                  </div>
                  <ArrowRight size={15} className="tw-guide-arrow" />
                </button>
              ))}
            </div>
          )}

          {tab === 'fixes' && (
            <div className="tw-guide-list">
              <div className="tw-guide-callout">
                <ShieldCheck size={16} />
                <span>Every item below addresses a documented gap or complaint from Indian OnlineLR / TMS users.</span>
              </div>
              {ONLINELR_FIXES.map((fix) => (
                <div key={fix.title} className="tw-guide-fix">
                  <CheckCircle2 size={16} />
                  <div>
                    <b>{fix.title}</b>
                    <small>{fix.desc}</small>
                  </div>
                </div>
              ))}
            </div>
          )}

          {tab === 'glossary' && (
            <div className="tw-guide-list">
              {GLOSSARY.map(([term, def]) => (
                <div key={term} className="tw-guide-term">
                  <b>{term}</b>
                  <p>{def}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </aside>
    </div>
  )
}
