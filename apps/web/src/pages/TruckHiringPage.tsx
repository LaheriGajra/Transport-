import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Eye, Plus, Printer, Search, Share2, ShieldCheck, Wallet, X } from 'lucide-react'
import { createPaidAdvice, fetchLetterhead, fetchModule } from '../api'
import { formatInr } from '../lib/format'
import type { Letterhead } from '../types/documents'
import type { RecordItem } from '../types'

type HiringRecord = {
  id: string
  hiringNumber: string
  hiringDate: string
  status: 'Confirmed' | 'In Transit' | 'Delivered' | 'Settled'
  transporter: string
  ownerPan: string
  ownerBank: string
  brokerName: string
  vehicleNumber: string
  driverName: string
  driverPhone: string
  origin: string
  destination: string
  lrRef: string
  hireFreight: number
  haltingCharge: number
  commission: number
  tdsPct: 0 | 1 | 2
  advanceCash: number
  advanceDiesel: number
  remarks: string
}

const KEY = 'transportos-demo:hiring-v2'
const dAgo = (d: number) => { const x = new Date(); x.setDate(x.getDate() - d); return x.toISOString().slice(0, 10) }

const SEEDED: HiringRecord[] = [
  {
    id: 'THN-501', hiringNumber: 'THN-501', hiringDate: dAgo(1), status: 'In Transit',
    transporter: 'Swift Roadlines', ownerPan: 'AAECS4821K', ownerBank: 'SBI A/c 30981122004 · SBIN0001234',
    brokerName: 'Direct Owner', vehicleNumber: 'GJ-05-BX-1189', driverName: 'Mahesh Yadav', driverPhone: '9898112233',
    origin: 'Surat', destination: 'Pune', lrRef: 'OVT/LTL/20310',
    hireFreight: 30000, haltingCharge: 0, commission: 1000, tdsPct: 1, advanceCash: 6000, advanceDiesel: 4000,
    remarks: 'Balance payable within 3 days of clean signed POD.'
  },
  {
    id: 'THN-502', hiringNumber: 'THN-502', hiringDate: dAgo(5), status: 'Delivered',
    transporter: 'Deccan Fleet Movers', ownerPan: 'AAECD9910M', ownerBank: 'HDFC A/c 50200991122 · HDFC0000412',
    brokerName: 'Pune Transport Broker', vehicleNumber: 'KA-01-MN-3302', driverName: 'Prakash Reddy', driverPhone: '9900445566',
    origin: 'Hyderabad', destination: 'Bengaluru', lrRef: 'LR-10460',
    hireFreight: 34000, haltingCharge: 1500, commission: 1200, tdsPct: 2, advanceCash: 10000, advanceDiesel: 5500,
    remarks: 'Halting approved for 12 hrs unloading delay.'
  }
]

function calcThn(r: HiringRecord) {
  const gross = Number(r.hireFreight || 0) + Number(r.haltingCharge || 0)
  const tdsAmt = Math.round((gross * Number(r.tdsPct || 0)) / 100)
  const totalDeduct = Number(r.commission || 0) + tdsAmt + Number(r.advanceCash || 0) + Number(r.advanceDiesel || 0)
  const balance = Math.max(0, gross - totalDeduct)
  return { gross, tdsAmt, totalDeduct, balance }
}

const load = (): HiringRecord[] => {
  try { const raw = localStorage.getItem(KEY); return raw ? JSON.parse(raw) : SEEDED } catch { return SEEDED }
}
const save = (items: HiringRecord[]) => localStorage.setItem(KEY, JSON.stringify(items))

export default function TruckHiringPage() {
  const navigate = useNavigate()
  const [items, setItems] = useState<HiringRecord[]>(() => load())
  const [transporters, setTransporters] = useState<RecordItem[]>([])
  const [letterhead, setLetterhead] = useState<Letterhead | null>(null)
  const [query, setQuery] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [viewing, setViewing] = useState<HiringRecord | null>(null)
  const [notice, setNotice] = useState('')
  const [form, setForm] = useState<HiringRecord>({
    id: `THN-${503}`, hiringNumber: `THN-${503}`, hiringDate: dAgo(0), status: 'Confirmed',
    transporter: '', ownerPan: '', ownerBank: '', brokerName: 'Direct', vehicleNumber: '',
    driverName: '', driverPhone: '', origin: '', destination: '', lrRef: '',
    hireFreight: 0, haltingCharge: 0, commission: 0, tdsPct: 1, advanceCash: 0, advanceDiesel: 0, remarks: ''
  })

  useEffect(() => {
    void (async () => {
      try {
        const [lh, tr] = await Promise.all([fetchLetterhead(), fetchModule('transporters')])
        setLetterhead(lh); setTransporters(tr)
      } catch { /* ignore */ }
    })()
  }, [])

  const update = (next: HiringRecord[]) => { setItems(next); save(next) }
  const filtered = useMemo(() => {
    const q = query.toLowerCase()
    return items.filter((r) => `${r.hiringNumber} ${r.transporter} ${r.vehicleNumber} ${r.origin} ${r.destination} ${r.lrRef}`.toLowerCase().includes(q))
  }, [items, query])

  const totalPayable = items.filter((i) => i.status !== 'Settled').reduce((s, i) => s + calcThn(i).balance, 0)
  const totalTds = items.reduce((s, i) => s + calcThn(i).tdsAmt, 0)

  const payBalance = async (r: HiringRecord) => {
    const c = calcThn(r)
    await createPaidAdvice({
      partyName: r.transporter, amount: c.balance, mode: 'NEFT', lrNumber: r.lrRef,
      note: `Balance settlement for ${r.hiringNumber} (TDS ₹${c.tdsAmt}, Comm ₹${r.commission})`
    })
    update(items.map((x) => (x.id === r.id ? { ...x, status: 'Settled' } : x)))
    setNotice(`Paid Advice created for ${r.transporter} (${formatInr(c.balance)}) & posted to Ledger!`)
  }

  const shareWa = (r: HiringRecord) => {
    const c = calcThn(r)
    const msg =
      `*TRUCK HIRING NOTE: ${r.hiringNumber}*\n` +
      `Supplier: ${r.transporter}\nTruck: ${r.vehicleNumber} · ${r.origin} → ${r.destination}\n` +
      `Hire Freight: ${formatInr(c.gross)}\nLess Adv (Cash+Diesel): ${formatInr(r.advanceCash + r.advanceDiesel)}\n` +
      `TDS (${r.tdsPct}%): ${formatInr(c.tdsAmt)} | Comm: ${formatInr(r.commission)}\n` +
      `*Balance Payable: ${formatInr(c.balance)}* (after clean POD)`
    window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, '_blank', 'noopener,noreferrer')
  }

  return (
    <div className="page-stack">
      <div className="page-heading">
        <div>
          <div className="eyebrow">MARKET TRUCK PROCUREMENT &amp; PAYOUTS</div>
          <h1>Truck Hiring Notes (THN)</h1>
          <p>Lock outside truck owner freight, auto-deduct TDS u/s 194C, broker commission, cash &amp; diesel advance — and settle balance in 1 click.</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={() => { setForm({ ...form, id: `THN-${501 + items.length}`, hiringNumber: `THN-${501 + items.length}` }); setModalOpen(true) }}>
          <Plus size={16} /> New Hiring Note
        </button>
      </div>

      <div className="demo-note" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <ShieldCheck size={18} />
        <span><b>Why transporters need THN:</b> When you hire an outside market truck, this legal contract tracks <b>agreed hire freight vs. advances (cash/diesel)</b>, <b>broker commission</b>, and <b>TDS u/s 194C (1% / 2%)</b> so you never overpay a supplier!</span>
      </div>

      {notice && <div className="demo-note" style={{ background: '#ecfdf5', borderColor: '#a7f3d0', color: '#065f46' }}><b>✓ {notice}</b> <button type="button" className="btn btn-outline btn-sm" onClick={() => navigate('/paid-advice')}>View Paid Advice</button></div>}

      <div className="stats-grid">
        <div className="stat-card"><span>Total Hiring Notes</span><strong>{items.length}</strong><small className="muted">Market trucks</small></div>
        <div className="stat-card"><span>Balance Payable</span><strong style={{ color: '#d97706' }}>{formatInr(totalPayable)}</strong><small className="muted">Pending after POD</small></div>
        <div className="stat-card"><span>TDS u/s 194C</span><strong>{formatInr(totalTds)}</strong><small className="muted">Auto-deducted</small></div>
        <div className="stat-card"><span>Settled</span><strong style={{ color: '#059669' }}>{items.filter((i) => i.status === 'Settled').length}</strong><small className="positive">Paid advice posted</small></div>
      </div>

      <div className="toolbar">
        <div className="search-box"><Search size={16} /><input placeholder="Search THN, transporter, truck, LR…" value={query} onChange={(e) => setQuery(e.target.value)} /></div>
        <span className="record-count">{filtered.length} notes</span>
      </div>

      <section className="panel data-panel">
        <div className="table-wrap">
          <table>
            <thead><tr><th>THN NO.</th><th>SUPPLIER &amp; PAN</th><th>TRUCK &amp; ROUTE</th><th>GROSS HIRE</th><th>ADV + TDS + COMM</th><th>BALANCE PAYABLE</th><th>STATUS</th><th>ACTIONS</th></tr></thead>
            <tbody>
              {filtered.map((r) => {
                const c = calcThn(r)
                return (
                  <tr key={r.id}>
                    <td><button type="button" style={{ border: 0, background: 'transparent', padding: 0, cursor: 'pointer', textAlign: 'left' }} onClick={() => setViewing(r)}><span className="id-cell" style={{ textDecoration: 'underline' }}>{r.hiringNumber}</span><small className="sub-cell">{r.hiringDate}</small></button></td>
                    <td><b>{r.transporter}</b><small className="sub-cell">PAN: {r.ownerPan || '—'} · LR: {r.lrRef || '—'}</small></td>
                    <td><b>{r.vehicleNumber}</b><small className="sub-cell">{r.origin} → {r.destination}</small></td>
                    <td className="amount">{formatInr(c.gross)}</td>
                    <td>{formatInr(c.totalDeduct)}<small className="sub-cell">TDS {r.tdsPct}%: {formatInr(c.tdsAmt)} · Comm: {formatInr(r.commission)}</small></td>
                    <td className="amount" style={{ color: c.balance > 0 && r.status !== 'Settled' ? '#d97706' : '#059669' }}>{formatInr(r.status === 'Settled' ? 0 : c.balance)}</td>
                    <td><span className={`status ${r.status === 'Settled' || r.status === 'Delivered' ? 'delivered' : 'in-transit'}`}>{r.status}</span></td>
                    <td>
                      <div style={{ display: 'flex', gap: 5 }}>
                        <button type="button" className="btn btn-outline btn-sm" onClick={() => setViewing(r)}><Eye size={13} /> View</button>
                        <button type="button" className="btn btn-outline btn-sm" onClick={() => shareWa(r)}><Share2 size={13} /></button>
                        {r.status !== 'Settled' && <button type="button" className="btn btn-primary btn-sm" onClick={() => void payBalance(r)}><Wallet size={13} /> Pay Balance</button>}
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </section>

      {modalOpen && (
        <div className="modal-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) setModalOpen(false) }}>
          <div className="modal modal-wide">
            <div className="modal-head"><div><h2>New Truck Hiring Note</h2><p>Auto-calculates TDS u/s 194C, commission, advances &amp; exact balance payable.</p></div><button type="button" className="icon-btn" onClick={() => setModalOpen(false)}><X /></button></div>
            <form onSubmit={(e) => { e.preventDefault(); update([form, ...items]); setModalOpen(false); setViewing(form) }}>
              <div className="form-grid">
                <label>THN Number *<input required value={form.hiringNumber} onChange={(e) => setForm({ ...form, hiringNumber: e.target.value })} /></label>
                <label>Linked LR / Bilty<input value={form.lrRef} placeholder="e.g. OVT/FTL/10488" onChange={(e) => setForm({ ...form, lrRef: e.target.value })} /></label>
                <label>Truck Supplier / Owner *<input required list="thn-sup" value={form.transporter} onChange={(e) => setForm({ ...form, transporter: e.target.value })} /><datalist id="thn-sup">{transporters.map((t) => <option key={t.id} value={t['0']} />)}</datalist></label>
                <label>Owner PAN (for TDS)<input value={form.ownerPan} maxLength={10} onChange={(e) => setForm({ ...form, ownerPan: e.target.value.toUpperCase() })} /></label>
                <label>Vehicle Number *<input required value={form.vehicleNumber} onChange={(e) => setForm({ ...form, vehicleNumber: e.target.value.toUpperCase() })} /></label>
                <label>Owner Bank / A/c / IFSC<input value={form.ownerBank} onChange={(e) => setForm({ ...form, ownerBank: e.target.value })} /></label>
                <label>From City<input value={form.origin} onChange={(e) => setForm({ ...form, origin: e.target.value })} /></label>
                <label>To City<input value={form.destination} onChange={(e) => setForm({ ...form, destination: e.target.value })} /></label>
                <label>Agreed Hire Freight (₹)<input type="number" value={form.hireFreight || ''} onChange={(e) => setForm({ ...form, hireFreight: Number(e.target.value || 0) })} /></label>
                <label>Halting / Extra (₹)<input type="number" value={form.haltingCharge || ''} onChange={(e) => setForm({ ...form, haltingCharge: Number(e.target.value || 0) })} /></label>
                <label>Broker Commission (₹)<input type="number" value={form.commission || ''} onChange={(e) => setForm({ ...form, commission: Number(e.target.value || 0) })} /></label>
                <label>TDS Rate (u/s 194C)
                  <select value={form.tdsPct} onChange={(e) => setForm({ ...form, tdsPct: Number(e.target.value) as 0 | 1 | 2 })}>
                    <option value={0}>0% — Declaration Submitted (10 or fewer trucks)</option>
                    <option value={1}>1% — Individual / HUF Owner</option>
                    <option value={2}>2% — Company / Firm Owner</option>
                  </select>
                </label>
                <label>Cash / Bank Advance (₹)<input type="number" value={form.advanceCash || ''} onChange={(e) => setForm({ ...form, advanceCash: Number(e.target.value || 0) })} /></label>
                <label>Diesel Card / Slip Advance (₹)<input type="number" value={form.advanceDiesel || ''} onChange={(e) => setForm({ ...form, advanceDiesel: Number(e.target.value || 0) })} /></label>
                <label className="full">Remarks<input value={form.remarks} onChange={(e) => setForm({ ...form, remarks: e.target.value })} /></label>
              </div>
              <div className="modal-foot" style={{ justifyContent: 'space-between', alignItems: 'center' }}>
                <b style={{ fontSize: 14 }}>Balance Payable: {formatInr(calcThn(form).balance)} (TDS: {formatInr(calcThn(form).tdsAmt)})</b>
                <div style={{ display: 'flex', gap: 8 }}>
                  <button type="button" className="btn btn-outline" onClick={() => setModalOpen(false)}>Cancel</button>
                  <button type="submit" className="btn btn-primary">Save Hiring Note</button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {viewing && (
        <div className="modal-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) setViewing(null) }}>
          <div className="modal modal-wide print-modal">
            <div className="modal-head no-print"><div><h2>Truck Hiring Note · {viewing.hiringNumber}</h2><p>Legal supplier commitment sheet with TDS &amp; deductions.</p></div><button type="button" className="icon-btn" onClick={() => setViewing(null)}><X /></button></div>
            <div className="modal-body-pad">
              <div className="blt-sheet print-sheet" style={{ '--blt-accent': '#0f6b56' } as React.CSSProperties}>
                <div className="blt-jur-bar"><span>{letterhead?.name?.toUpperCase() || 'ONE VISION TRANSPORT'}</span><span>TRUCK HIRING NOTE / LORRY HIRE CHALLAN</span></div>
                <div className="blt-header">
                  <div><div className="blt-company-name">{letterhead?.name || 'One Vision Transport'}</div><div className="blt-address">{letterhead?.address || 'Transport Nagar, Ahmedabad'}</div></div>
                  <div className="blt-doc-box"><div className="blt-doc-tag">THN NO.</div><div className="blt-lr-no">{viewing.hiringNumber}</div><div>Date: <b>{viewing.hiringDate}</b></div><div>LR Ref: <b>{viewing.lrRef || '—'}</b></div></div>
                </div>
                <div className="blt-party-grid" style={{ gridTemplateColumns: '1fr 1fr' }}>
                  <div className="blt-box"><div className="blt-box-title">TRUCK OWNER / SUPPLIER</div><b className="blt-party-name">{viewing.transporter}</b><div className="blt-party-meta">PAN: {viewing.ownerPan || '—'} · Bank: {viewing.ownerBank || '—'}</div></div>
                  <div className="blt-box"><div className="blt-box-title">VEHICLE &amp; ROUTE</div><b className="blt-party-name">{viewing.vehicleNumber}</b><div className="blt-party-meta">{viewing.origin} → {viewing.destination} · Driver: {viewing.driverName} ({viewing.driverPhone})</div></div>
                </div>
                <div style={{ padding: '10px 14px' }}>
                  <div className="blt-charge-row"><span>Agreed Hire Freight</span><b>{formatInr(viewing.hireFreight)}</b></div>
                  <div className="blt-charge-row"><span>Halting / Extra Charges</span><span>{formatInr(viewing.haltingCharge)}</span></div>
                  <div className="blt-charge-row"><span>Less: Broker Commission</span><span>− {formatInr(viewing.commission)}</span></div>
                  <div className="blt-charge-row"><span>Less: TDS u/s 194C ({viewing.tdsPct}%)</span><span>− {formatInr(calcThn(viewing).tdsAmt)}</span></div>
                  <div className="blt-charge-row"><span>Less: Cash / Bank Advance</span><span>− {formatInr(viewing.advanceCash)}</span></div>
                  <div className="blt-charge-row"><span>Less: Diesel Advance</span><span>− {formatInr(viewing.advanceDiesel)}</span></div>
                  <div className="blt-charge-row balance"><span>NET BALANCE PAYABLE (AFTER POD)</span><b>{formatInr(calcThn(viewing).balance)}</b></div>
                </div>
                <div className="blt-footer-grid">
                  <div className="blt-terms-text">{viewing.remarks}</div>
                  <div className="blt-sign-col" style={{ gridTemplateColumns: '1fr 1fr' }}><div><span>Owner / Driver Sign</span></div><div><span>Authorised Signatory</span></div></div>
                </div>
              </div>
            </div>
            <div className="modal-foot no-print">
              <button type="button" className="btn btn-outline" onClick={() => setViewing(null)}>Close</button>
              <button type="button" className="btn btn-outline" onClick={() => shareWa(viewing)}><Share2 size={14} /> WhatsApp</button>
              <button type="button" className="btn btn-primary" onClick={() => window.print()}><Printer size={14} /> Print / PDF</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
