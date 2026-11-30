import { FileText, MapPin, Receipt, Truck } from 'lucide-react'

/** Full-bleed desk visual for the marketing hero */
export default function HeroPreview() {
  return (
    <div className="tw-hero-visual" aria-hidden>
      <div className="tw-desk">
        <div className="tw-desk-chrome">
          <i /><i /><i />
          <b>transweb · transporter desk</b>
        </div>
        <div className="tw-desk-body">
          <aside className="tw-desk-side">
            <span className="on"><FileText size={14} /> Lorry Receipt</span>
            <span><Receipt size={14} /> Invoice</span>
            <span><Truck size={14} /> Hiring Note</span>
            <span><MapPin size={14} /> SIM Track</span>
          </aside>
          <div className="tw-desk-main">
            <header>
              <div>
                <b>Lorry Receipt · LR-10482</b>
                <small>Ahmedabad → Mumbai · FY 2026-27</small>
              </div>
              <span className="tw-desk-badge">Print ready</span>
            </header>
            <div className="tw-lr">
              <div className="tw-lr-top">
                <b>TRANS<span>WEB</span> · Consignment</b>
                <em>COPY A</em>
              </div>
              <div className="tw-lr-grid">
                <label>Consignor<b>Shree Trading Co.</b></label>
                <label>Consignee<b>West Coast Mart</b></label>
                <label>Vehicle<b>GJ01 AB 2190</b></label>
                <label>Freight<b>₹18,500 · To Pay</b></label>
              </div>
              <div className="tw-lr-bar"><i /></div>
              <div className="tw-lr-foot">
                <span>Material · FMCG cartons</span>
                <span>Packages · 42</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
