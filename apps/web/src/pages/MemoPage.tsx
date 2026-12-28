import { useEffect, useMemo, useState } from 'react'
import { Eye, Plus, Printer, Search, Share2, ShieldCheck, X } from 'lucide-react'
import { fetchLetterhead } from '../api'
import { loadFullBilties } from '../lib/biltyStore'
import { formatInr } from '../lib/format'
import type { Letterhead } from '../types/documents'

type MemoRecord = {
  id: string
  memoNumber: string
  memoDate: string
  forwarder: string
  vehicleNumber: string
  driverName: string
  driverPhone: string
  origin: string
  destination: string
  sealNumber: string
  lrNumbers: string[]
  totalPackages: number
  totalWeightKg: number
  memoHireAmount: number
  advancePaid: number
  status: 'Issued' | 'In Transit' | 'Delivered'
  remarks: string
}

const KEY = 'transportos-demo:memos-v2'
const dAgo = (d: number) => { const x = new Date(); x.setDate(x.getDate() - d); return x.toISOString().slice(0, 10) }

const SEEDED: MemoRecord[] = [
  {
    id: 'MEM-81', memoNumber: 'MEM-81', memoDate: dAgo(1),
    forwarder: 'Swift Roadlines', vehicleNumber: 'GJ-05-BX-1189', driverName: 'Mahesh Yadav', driverPhone: '9898112233',
    origin: 'Surat', destination: 'Pune', sealNumber: 'SL-MEM-442', lrNumbers: ['OVT/LTL/20310'],
    totalPackages: 86, totalWeightKg: 3800, memoHireAmount: 26000, advancePaid: 10000, status: 'In Transit',
    remarks: 'Customer freight strictly hidden from forwarding copy.'
  },
  {
    id: 'MEM-80', memoNumber: 'MEM-80', memoDate: dAgo(4),
    forwarder: 'NorthStar Carriers', vehicleNumber: 'RJ-14-CD-7724', driverName: 'Vikram Singh', driverPhone: '9414223344',
    origin: 'Rajkot', destination: 'Jaipur', sealNumber: 'SL-MEM-439', lrNumbers: ['OVT/FTL/10488'],
    totalPackages: 220, totalWeightKg: 21000, memoHireAmount: 50000, advancePaid: 20000, status: 'Delivered',
    remarks: 'Manifest closed with stamped POD.'
  }
]

const load = (): MemoRecord[] => {
  try { const raw = localStorage.getItem(KEY); return raw ? JSON.parse(raw) : SEEDED } catch { return SEEDED }
}
const save = (items: MemoRecord[]) => localStorage.setItem(KEY, JSON.stringify(items))

export default function MemoPage() {
  const [items, setItems] = useState<MemoRecord[]>(() => load())
  const [bilties] = useState(() => loadFullBilties())
  const [letterhead, setLetterhead] = useState<Letterhead | null>(null)
  const [query, setQuery] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [viewing, setViewing] = useState<MemoRecord | null>(null)
  const [form, setForm] = useState<MemoRecord>({
    id: 'MEM-82', memoNumber: 'MEM-82', memoDate: dAgo(0), forwarder: '', vehicleNumber: '',
    driverName: '', driverPhone: '', origin: '', destination: '', sealNumber: '', lrNumbers: [],
    totalPackages: 0, totalWeightKg: 0, memoHireAmount: 0, advancePaid: 0, status: 'Issued', remarks: ''
  })

  useEffect(() => { void fetchLetterhead().then(setLetterhead).catch(() => {}) }, [])

  const update = (next: MemoRecord[]) => { setItems(next); save(next) }
  const filtered = useMemo(() => {
    const q = query.toLowerCase()
    return items.filter((m) => `${m.memoNumber} ${m.forwarder} ${m.vehicleNumber} ${m.lrNumbers.join(' ')}`.toLowerCase().includes(q))
  }, [items, query])

  const toggleLr = (lrNo: string) => {
    const exists = form.lrNumbers.includes(lrNo)
    const nextLrs = exists ? form.lrNumbers.filter((x) => x !== lrNo) : [...form.lrNumbers, lrNo]
    const matched = bilties.filter((b) => nextLrs.includes(b.lrNumber))
    const pkgs = matched.reduce((s, b) => s + b.items.reduce((a, i) => a + i.packages, 0), 0)
    const wt = matched.reduce((s, b) => s + b.items.reduce((a, i) => a + i.chargedWeightKg, 0), 0)
    setForm({
      ...form,
      lrNumbers: nextLrs,
      totalPackages: pkgs,
      totalWeightKg: wt,
      origin: form.origin || matched[0]?.origin || '',
      destination: form.destination || matched[0]?.destination || ''
    })
  }

  const shareWa = (m: MemoRecord) => {
    const msg =
      `*TRANSIT MEMO / CHALLAN: ${m.memoNumber}*\n` +
      `Truck: ${m.vehicleNumber} | Seal: ${m.sealNumber || '—'}\n` +
      `Route: ${m.origin} → ${m.destination}\n` +
      `LRs Loaded: ${m.lrNumbers.join(', ')}\n` +
      `Packages: ${m.totalPackages} | Weight: ${m.totalWeightKg} kg\n` +
      `Memo Balance: ${formatInr(Math.max(0, m.memoHireAmount - m.advancePaid))}`
    window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, '_blank', 'noopener,noreferrer')
  }

  return (
    <div className="page-stack">
      <div className="page-heading">
        <div>
          <div className="eyebrow">CONFIDENTIAL FORWARDING MANIFEST</div>
          <h1>Memo / Transit Pass (Challan)</h1>
          <p>Combine multiple LRs onto one truck manifest — strictly hides what your customer pays you from forwarding transporters &amp; drivers.</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={() => { setForm({ ...form, id: `MEM-${81 + items.length}`, memoNumber: `MEM-${81 + items.length}`, lrNumbers: [] }); setModalOpen(true) }}>
          <Plus size={16} /> New Memo / Challan
        </button>
      </div>

      <div className="demo-note" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <ShieldCheck size={18} />
        <span><b>Why transporters need Memos:</b> Protects your <b>profit margin secrecy</b>! When passing LRs to a partner truck, the Memo lists packages, weight, route, and only the <b>forwarding hire rate</b> — never the customer’s LR freight.</span>
      </div>

      <div className="toolbar">
        <div className="search-box"><Search size={16} /><input placeholder="Search memo, forwarder, truck, LR…" value={query} onChange={(e) => setQuery(e.target.value)} /></div>
        <span className="record-count">{filtered.length} memos</span>
      </div>

      <section className="panel data-panel">
        <div className="table-wrap">
          <table>
            <thead><tr><th>MEMO NO.</th><th>FORWARDER &amp; TRUCK</th><th>LINKED LRs</th><th>LOAD</th><th>ROUTE</th><th>MEMO BAL</th><th>STATUS</th><th>ACTIONS</th></tr></thead>
            <tbody>
              {filtered.map((m) => (
                <tr key={m.id}>
                  <td><button type="button" style={{ border: 0, background: 'transparent', padding: 0, cursor: 'pointer', textAlign: 'left' }} onClick={() => setViewing(m)}><span className="id-cell" style={{ textDecoration: 'underline' }}>{m.memoNumber}</span><small className="sub-cell">{m.memoDate}</small></button></td>
                  <td><b>{m.forwarder}</b><small className="sub-cell">{m.vehicleNumber} · Seal: {m.sealNumber || '—'}</small></td>
                  <td><b>{m.lrNumbers.length} LR(s)</b><small className="sub-cell">{m.lrNumbers.join(', ')}</small></td>
                  <td>{m.totalPackages} pkgs<small className="sub-cell">{m.totalWeightKg.toLocaleString('en-IN')} kg</small></td>
                  <td>{m.origin} → {m.destination}</td>
                  <td className="amount">{formatInr(Math.max(0, m.memoHireAmount - m.advancePaid))}<small className="sub-cell">Hire: {formatInr(m.memoHireAmount)}</small></td>
                  <td><span className={`status ${m.status === 'Delivered' ? 'delivered' : 'in-transit'}`}>{m.status}</span></td>
                  <td>
                    <div style={{ display: 'flex', gap: 5 }}>
                      <button type="button" className="btn btn-outline btn-sm" onClick={() => setViewing(m)}><Eye size={13} /> View</button>
                      <button type="button" className="btn btn-outline btn-sm" onClick={() => shareWa(m)}><Share2 size={13} /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {modalOpen && (
        <div className="modal-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) setModalOpen(false) }}>
          <div className="modal modal-wide">
            <div className="modal-head"><div><h2>Create Transit Memo / Challan</h2><p>Select one or more LRs to bundle on a forwarding truck.</p></div><button type="button" className="icon-btn" onClick={() => setModalOpen(false)}><X /></button></div>
            <form onSubmit={(e) => { e.preventDefault(); update([form, ...items]); setModalOpen(false); setViewing(form) }}>
              <div className="form-grid">
                <label>Memo Number *<input required value={form.memoNumber} onChange={(e) => setForm({ ...form, memoNumber: e.target.value })} /></label>
                <label>Forwarding Transporter *<input required value={form.forwarder} onChange={(e) => setForm({ ...form, forwarder: e.target.value })} /></label>
                <label>Vehicle Number *<input required value={form.vehicleNumber} onChange={(e) => setForm({ ...form, vehicleNumber: e.target.value.toUpperCase() })} /></label>
                <label>Seal Number<input value={form.sealNumber} onChange={(e) => setForm({ ...form, sealNumber: e.target.value })} /></label>
                <label>From City<input value={form.origin} onChange={(e) => setForm({ ...form, origin: e.target.value })} /></label>
                <label>To City<input value={form.destination} onChange={(e) => setForm({ ...form, destination: e.target.value })} /></label>
                <label>Forwarding Hire Rate (₹)<input type="number" value={form.memoHireAmount || ''} onChange={(e) => setForm({ ...form, memoHireAmount: Number(e.target.value || 0) })} /></label>
                <label>Advance Paid (₹)<input type="number" value={form.advancePaid || ''} onChange={(e) => setForm({ ...form, advancePaid: Number(e.target.value || 0) })} /></label>
                <div className="full">
                  <b style={{ display: 'block', fontSize: 12.5, marginBottom: 8 }}>Select LRs to Include in Manifest ({form.lrNumbers.length} selected · {form.totalPackages} pkgs · {form.totalWeightKg} kg)</b>
                  <div className="blt-toggle-grid" style={{ gridTemplateColumns: 'repeat(3, minmax(0, 1fr))' }}>
                    {bilties.map((b) => (
                      <label key={b.id} className="blt-switch">
                        <input type="checkbox" checked={form.lrNumbers.includes(b.lrNumber)} onChange={() => toggleLr(b.lrNumber)} />
                        <span><b>{b.lrNumber}</b> ({b.origin}→{b.destination})</span>
                      </label>
                    ))}
                  </div>
                </div>
                <label className="full">Remarks<input value={form.remarks} onChange={(e) => setForm({ ...form, remarks: e.target.value })} /></label>
              </div>
              <div className="modal-foot">
                <button type="button" className="btn btn-outline" onClick={() => setModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Save Memo / Challan</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {viewing && (
        <div className="modal-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) setViewing(null) }}>
          <div className="modal modal-wide print-modal">
            <div className="modal-head no-print"><div><h2>Transit Memo · {viewing.memoNumber}</h2><p>Customer billing freight is intentionally hidden on this challan.</p></div><button type="button" className="icon-btn" onClick={() => setViewing(null)}><X /></button></div>
            <div className="modal-body-pad">
              <div className="blt-sheet print-sheet" style={{ '--blt-accent': '#0f6b56' } as React.CSSProperties}>
                <div className="blt-jur-bar"><span>{letterhead?.name?.toUpperCase() || 'ONE VISION TRANSPORT'}</span><span>CONFIDENTIAL TRANSIT MEMO / CHALLAN</span></div>
                <div className="blt-header">
                  <div><div className="blt-company-name">{letterhead?.name || 'One Vision Transport'}</div><div className="blt-address">Forwarder: <b>{viewing.forwarder}</b> · Truck: <b>{viewing.vehicleNumber}</b></div></div>
                  <div className="blt-doc-box"><div className="blt-doc-tag">MEMO NO.</div><div className="blt-lr-no">{viewing.memoNumber}</div><div>Date: <b>{viewing.memoDate}</b></div><div>Seal: <b>{viewing.sealNumber || '—'}</b></div></div>
                </div>
                <table className="blt-table">
                  <thead><tr><th>LR NO.</th><th>CONSIGNEE</th><th>ROUTE</th><th>PACKAGES</th><th>WEIGHT</th></tr></thead>
                  <tbody>
                    {viewing.lrNumbers.map((lrNo) => {
                      const b = bilties.find((x) => x.lrNumber === lrNo)
                      return (
                        <tr key={lrNo}>
                          <td><b>{lrNo}</b></td>
                          <td>{b?.consigneeName || 'As per LR'}</td>
                          <td>{b ? `${b.origin} → ${b.destination}` : `${viewing.origin} → ${viewing.destination}`}</td>
                          <td className="num">{b ? b.items.reduce((s, i) => s + i.packages, 0) : '—'}</td>
                          <td className="num">{b ? `${b.items.reduce((s, i) => s + i.chargedWeightKg, 0)} kg` : '—'}</td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
                <div style={{ padding: '10px 14px', borderTop: '1px solid #cbd5e1', display: 'flex', justifyContent: 'space-between', fontSize: 11 }}>
                  <span>Total: <b>{viewing.totalPackages} pkgs · {viewing.totalWeightKg} kg</b></span>
                  <span>Memo Hire: <b>{formatInr(viewing.memoHireAmount)}</b> · Adv: {formatInr(viewing.advancePaid)} · Bal: <b>{formatInr(Math.max(0, viewing.memoHireAmount - viewing.advancePaid))}</b></span>
                </div>
                <div className="blt-footer-grid"><div className="blt-terms-text">{viewing.remarks}</div><div className="blt-sign-col" style={{ gridTemplateColumns: '1fr 1fr' }}><div><span>Driver Sign</span></div><div><span>Dispatch Officer</span></div></div></div>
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
