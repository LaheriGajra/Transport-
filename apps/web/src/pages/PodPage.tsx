import { useEffect, useMemo, useRef, useState } from 'react'
import { Camera, CheckCircle2, Eye, PenTool, Plus, Printer, RotateCcw, Search, Share2, ShieldCheck, X } from 'lucide-react'
import { fetchLetterhead } from '../api'
import { formatInr } from '../lib/format'
import type { Letterhead } from '../types/documents'

type PodRecord = {
  id: string
  podNumber: string
  lrNumber: string
  vehicleNumber: string
  receiver: string
  receivedBy: string
  receiverPhone: string
  deliveryDate: string
  unloadingTime: string
  condition: 'Good' | 'Shortage' | 'Damaged'
  shortageQty: number
  claimDeduction: number
  verification: 'Pending review' | 'Verified'
  signatureDataUrl: string | null
  photoDataUrl?: string | null
  remarks: string
}

const KEY = 'transportos-demo:pods-v2'
const dAgo = (d: number) => { const x = new Date(); x.setDate(x.getDate() - d); return x.toISOString().slice(0, 10) }

const SEEDED: PodRecord[] = [
  {
    id: 'POD-901', podNumber: 'POD-901', lrNumber: 'OVT/FTL/10488', vehicleNumber: 'RJ-14-CD-7724',
    receiver: 'Pink City Supermart', receivedBy: 'K. Sharma (Store Mgr)', receiverPhone: '9414889900',
    deliveryDate: dAgo(3), unloadingTime: '14:20', condition: 'Good', shortageQty: 0, claimDeduction: 0,
    verification: 'Verified', signatureDataUrl: null, remarks: 'All 220 cartons received intact with stamp.'
  },
  {
    id: 'POD-902', podNumber: 'POD-902', lrNumber: 'LR-10460', vehicleNumber: 'KA-01-MN-3302',
    receiver: 'MedLife Distributors', receivedBy: 'Dr. Nair', receiverPhone: '9900112244',
    deliveryDate: dAgo(4), unloadingTime: '10:05', condition: 'Good', shortageQty: 0, claimDeduction: 0,
    verification: 'Verified', signatureDataUrl: null, remarks: 'Cold-chain logger verified +4°C continuous.'
  },
  {
    id: 'POD-903', podNumber: 'POD-903', lrNumber: 'COLD/801', vehicleNumber: 'GJ-01-AQ-4821',
    receiver: 'West Coast Mart Mumbai', receivedBy: '', receiverPhone: '9820112233',
    deliveryDate: dAgo(0), unloadingTime: '', condition: 'Good', shortageQty: 0, claimDeduction: 0,
    verification: 'Pending review', signatureDataUrl: null, remarks: 'Awaiting digital receiver signature at Vashi bay.'
  }
]

const load = (): PodRecord[] => {
  try { const raw = localStorage.getItem(KEY); return raw ? JSON.parse(raw) : SEEDED } catch { return SEEDED }
}
const save = (items: PodRecord[]) => localStorage.setItem(KEY, JSON.stringify(items))

function SignaturePad({ onChange }: { onChange: (dataUrl: string | null) => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const drawing = useRef(false)

  const getPos = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect()
    return { x: e.clientX - r.left, y: e.clientY - r.top }
  }

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 5 }}>
        <small style={{ fontWeight: 600, color: '#334155', display: 'inline-flex', alignItems: 'center', gap: 5 }}><PenTool size={12} /> Receiver Digital Signature (Sign with mouse/touch)</small>
        <button
          type="button"
          className="btn btn-outline btn-sm"
          onClick={() => {
            const c = canvasRef.current
            if (c) c.getContext('2d')?.clearRect(0, 0, c.width, c.height)
            onChange(null)
          }}
        >
          <RotateCcw size={12} /> Clear
        </button>
      </div>
      <canvas
        ref={canvasRef}
        width={480}
        height={130}
        style={{ width: '100%', height: 130, border: '1.5px dashed #94a3b8', borderRadius: 10, background: '#fafafa', touchAction: 'none', cursor: 'crosshair' }}
        onPointerDown={(e) => {
          drawing.current = true
          const ctx = e.currentTarget.getContext('2d')!
          const { x, y } = getPos(e)
          ctx.lineWidth = 2.4
          ctx.lineCap = 'round'
          ctx.strokeStyle = '#0f172a'
          ctx.beginPath()
          ctx.moveTo(x, y)
        }}
        onPointerMove={(e) => {
          if (!drawing.current) return
          const ctx = e.currentTarget.getContext('2d')!
          const { x, y } = getPos(e)
          ctx.lineTo(x, y)
          ctx.stroke()
        }}
        onPointerUp={() => {
          drawing.current = false
          if (canvasRef.current) onChange(canvasRef.current.toDataURL('image/png'))
        }}
        onPointerLeave={() => { drawing.current = false }}
      />
    </div>
  )
}

export default function PodPage() {
  const [items, setItems] = useState<PodRecord[]>(() => load())
  const [letterhead, setLetterhead] = useState<Letterhead | null>(null)
  const [query, setQuery] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [viewing, setViewing] = useState<PodRecord | null>(null)
  const [form, setForm] = useState<PodRecord>({
    id: 'POD-904', podNumber: 'POD-904', lrNumber: '', vehicleNumber: '', receiver: '', receivedBy: '',
    receiverPhone: '', deliveryDate: dAgo(0), unloadingTime: '', condition: 'Good', shortageQty: 0,
    claimDeduction: 0, verification: 'Verified', signatureDataUrl: null, remarks: ''
  })

  useEffect(() => { void fetchLetterhead().then(setLetterhead).catch(() => {}) }, [])

  const update = (next: PodRecord[]) => { setItems(next); save(next) }
  const filtered = useMemo(() => {
    const q = query.toLowerCase()
    return items.filter((p) => `${p.podNumber} ${p.lrNumber} ${p.receiver} ${p.vehicleNumber}`.toLowerCase().includes(q))
  }, [items, query])

  const verifyPod = (id: string) => {
    update(items.map((p) => (p.id === id ? { ...p, verification: 'Verified' } : p)))
  }

  const shareWa = (p: PodRecord) => {
    const msg =
      `*PROOF OF DELIVERY (POD): ${p.podNumber}*\n` +
      `LR No: ${p.lrNumber} | Truck: ${p.vehicleNumber}\n` +
      `Delivered To: ${p.receiver} (${p.receivedBy || '—'})\n` +
      `Date: ${p.deliveryDate} | Condition: *${p.condition}*\n` +
      `Status: ${p.verification}`
    window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, '_blank', 'noopener,noreferrer')
  }

  return (
    <div className="page-stack">
      <div className="page-heading">
        <div>
          <div className="eyebrow">DIGITAL SIGNATURE &amp; SHORTAGE TRACKING</div>
          <h1>Delivery &amp; Proof of Delivery (POD)</h1>
          <p>Capture receiver sign-off directly on screen, log shortage/damage deductions &amp; verify PODs to unlock invoice payments faster.</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={() => { setForm({ ...form, id: `POD-${901 + items.length}`, podNumber: `POD-${901 + items.length}`, signatureDataUrl: null }); setModalOpen(true) }}>
          <Plus size={16} /> Record Digital POD
        </button>
      </div>

      <div className="demo-note" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <ShieldCheck size={18} />
        <span><b>Why POD gets you paid faster:</b> Corporate clients refuse to clear invoices until you submit a signed <b>Proof of Delivery</b>. Capturing a digital signature + condition immediately avoids 30-day paper courier delays!</span>
      </div>

      <div className="stats-grid">
        <div className="stat-card"><span>Total Deliveries</span><strong>{items.length}</strong><small className="muted">All PODs</small></div>
        <div className="stat-card"><span>Verified PODs</span><strong style={{ color: '#059669' }}>{items.filter((p) => p.verification === 'Verified').length}</strong><small className="positive">Ready for billing</small></div>
        <div className="stat-card"><span>Pending Review</span><strong style={{ color: '#d97706' }}>{items.filter((p) => p.verification === 'Pending review').length}</strong><small className="muted">Awaiting sign/stamp</small></div>
        <div className="stat-card"><span>Shortage Claims</span><strong style={{ color: '#dc2626' }}>{formatInr(items.reduce((s, p) => s + p.claimDeduction, 0))}</strong><small className="muted">Total deductions</small></div>
      </div>

      <div className="toolbar">
        <div className="search-box"><Search size={16} /><input placeholder="Search POD, LR, receiver, truck…" value={query} onChange={(e) => setQuery(e.target.value)} /></div>
        <span className="record-count">{filtered.length} records</span>
      </div>

      <section className="panel data-panel">
        <div className="table-wrap">
          <table>
            <thead><tr><th>POD NO.</th><th>LR &amp; TRUCK</th><th>RECEIVER</th><th>CONDITION</th><th>DEDUCTION</th><th>STATUS</th><th>ACTIONS</th></tr></thead>
            <tbody>
              {filtered.map((p) => (
                <tr key={p.id}>
                  <td><button type="button" style={{ border: 0, background: 'transparent', padding: 0, cursor: 'pointer', textAlign: 'left' }} onClick={() => setViewing(p)}><span className="id-cell" style={{ textDecoration: 'underline' }}>{p.podNumber}</span><small className="sub-cell">{p.deliveryDate}</small></button></td>
                  <td><b>{p.lrNumber}</b><small className="sub-cell">{p.vehicleNumber}</small></td>
                  <td><b>{p.receiver}</b><small className="sub-cell">{p.receivedBy || 'Signature pending'}</small></td>
                  <td><span className={`status ${p.condition === 'Good' ? 'delivered' : 'delayed'}`}>{p.condition}{p.shortageQty > 0 ? ` (${p.shortageQty})` : ''}</span></td>
                  <td className="amount">{p.claimDeduction > 0 ? formatInr(p.claimDeduction) : '—'}</td>
                  <td><span className={`status ${p.verification === 'Verified' ? 'delivered' : 'pending'}`}>{p.verification}</span></td>
                  <td>
                    <div style={{ display: 'flex', gap: 5 }}>
                      <button type="button" className="btn btn-outline btn-sm" onClick={() => setViewing(p)}><Eye size={13} /> View</button>
                      <button type="button" className="btn btn-outline btn-sm" onClick={() => shareWa(p)}><Share2 size={13} /></button>
                      {p.verification !== 'Verified' && <button type="button" className="btn btn-primary btn-sm" onClick={() => verifyPod(p.id)}><CheckCircle2 size={13} /> Verify</button>}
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
            <div className="modal-head"><div><h2>Record Digital POD &amp; Signature</h2><p>Have the consignee sign directly on screen to close delivery instantly.</p></div><button type="button" className="icon-btn" onClick={() => setModalOpen(false)}><X /></button></div>
            <form onSubmit={(e) => { e.preventDefault(); update([form, ...items]); setModalOpen(false); setViewing(form) }}>
              <div className="form-grid">
                <label>POD Number *<input required value={form.podNumber} onChange={(e) => setForm({ ...form, podNumber: e.target.value })} /></label>
                <label>LR / Bilty Number *<input required value={form.lrNumber} onChange={(e) => setForm({ ...form, lrNumber: e.target.value })} /></label>
                <label>Vehicle Number<input value={form.vehicleNumber} onChange={(e) => setForm({ ...form, vehicleNumber: e.target.value.toUpperCase() })} /></label>
                <label>Delivery Date<input type="date" value={form.deliveryDate} onChange={(e) => setForm({ ...form, deliveryDate: e.target.value })} /></label>
                <label>Consignee / Receiver Company *<input required value={form.receiver} onChange={(e) => setForm({ ...form, receiver: e.target.value })} /></label>
                <label>Received By (Name &amp; Designation)<input value={form.receivedBy} onChange={(e) => setForm({ ...form, receivedBy: e.target.value })} /></label>
                <label>Goods Condition
                  <select value={form.condition} onChange={(e) => setForm({ ...form, condition: e.target.value as PodRecord['condition'] })}>
                    <option>Good</option><option>Shortage</option><option>Damaged</option>
                  </select>
                </label>
                <label>Shortage Qty / Claim Deduction (₹)
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6, marginTop: 6 }}>
                    <input style={{ marginTop: 0 }} type="number" placeholder="Qty" value={form.shortageQty || ''} onChange={(e) => setForm({ ...form, shortageQty: Number(e.target.value || 0) })} />
                    <input style={{ marginTop: 0 }} type="number" placeholder="₹ Claim" value={form.claimDeduction || ''} onChange={(e) => setForm({ ...form, claimDeduction: Number(e.target.value || 0) })} />
                  </div>
                </label>
                <div className="full">
                  <SignaturePad onChange={(sig) => setForm((old) => ({ ...old, signatureDataUrl: sig }))} />
                </div>
                <div className="full">
                  <label style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 12px', border: '1px dashed #94a3b8', borderRadius: 10, background: '#f8fafc', cursor: 'pointer' }}>
                    <Camera size={18} color="#0f6b56" />
                    <span style={{ fontSize: 12.5, fontWeight: 600, color: '#334155' }}>
                      {form.photoDataUrl ? 'Stamped LR Photo Attached ✓ (Click to replace)' : 'Attach Stamped Paper LR / Cargo Photo (e-POD)'}
                    </span>
                    <input
                      type="file"
                      accept="image/*"
                      hidden
                      onChange={(e) => {
                        const file = e.target.files?.[0]
                        if (!file) return
                        const reader = new FileReader()
                        reader.onload = () => setForm((old) => ({ ...old, photoDataUrl: String(reader.result || '') }))
                        reader.readAsDataURL(file)
                      }}
                    />
                  </label>
                </div>
                <label className="full">Remarks<input value={form.remarks} onChange={(e) => setForm({ ...form, remarks: e.target.value })} /></label>
              </div>
              <div className="modal-foot">
                <button type="button" className="btn btn-outline" onClick={() => setModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary"><CheckCircle2 size={15} /> Save Verified POD</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {viewing && (
        <div className="modal-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) setViewing(null) }}>
          <div className="modal modal-wide print-modal">
            <div className="modal-head no-print"><div><h2>Proof of Delivery · {viewing.podNumber}</h2><p>Signed delivery acknowledgment certificate.</p></div><button type="button" className="icon-btn" onClick={() => setViewing(null)}><X /></button></div>
            <div className="modal-body-pad">
              <div className="blt-sheet print-sheet" style={{ '--blt-accent': '#0f6b56' } as React.CSSProperties}>
                <div className="blt-jur-bar"><span>{letterhead?.name?.toUpperCase() || 'ONE VISION TRANSPORT'}</span><span>PROOF OF DELIVERY CERTIFICATE (POD)</span></div>
                <div className="blt-header">
                  <div><div className="blt-company-name">{letterhead?.name || 'One Vision Transport'}</div><div className="blt-address">{letterhead?.address || 'Transport Nagar, Ahmedabad'}</div></div>
                  <div className="blt-doc-box"><div className="blt-doc-tag">POD NO.</div><div className="blt-lr-no">{viewing.podNumber}</div><div>LR: <b>{viewing.lrNumber}</b></div><div>Date: <b>{viewing.deliveryDate}</b></div></div>
                </div>
                <div className="blt-party-grid" style={{ gridTemplateColumns: '1fr 1fr' }}>
                  <div className="blt-box"><div className="blt-box-title">DELIVERED TO</div><b className="blt-party-name">{viewing.receiver}</b><div className="blt-party-meta">Received by: {viewing.receivedBy || '—'} · Ph: {viewing.receiverPhone || '—'}</div></div>
                  <div className="blt-box"><div className="blt-box-title">CARGO CONDITION</div><b className="blt-party-name">{viewing.condition}</b><div className="blt-party-meta">Shortage: {viewing.shortageQty} · Claim: {formatInr(viewing.claimDeduction)} · Status: {viewing.verification}</div></div>
                </div>
                <div style={{ padding: '12px 14px' }}>
                  <div className="blt-box-title">RECEIVER SIGNATURE</div>
                  {viewing.signatureDataUrl ? (
                    <img src={viewing.signatureDataUrl} alt="Receiver signature" style={{ maxHeight: 90, border: '1px solid #e2e8f0', borderRadius: 6, marginTop: 4 }} />
                  ) : (
                    <div style={{ height: 56, borderBottom: '1px solid #475569', width: 220, marginTop: 8 }} />
                  )}
                  <div style={{ marginTop: 8, fontSize: 10.5, color: '#475569' }}><b>Remarks:</b> {viewing.remarks || '—'}</div>
                  {viewing.photoDataUrl && (
                    <div style={{ marginTop: 12 }}>
                      <div className="blt-box-title">ATTACHED STAMPED LR PHOTO (e-POD)</div>
                      <img src={viewing.photoDataUrl} alt="Stamped LR" style={{ maxWidth: '100%', maxHeight: 220, borderRadius: 8, border: '1px solid #cbd5e1', marginTop: 4 }} />
                    </div>
                  )}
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
