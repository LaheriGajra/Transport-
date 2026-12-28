import { useEffect, useMemo, useState } from 'react'
import { AlertTriangle, Download, Eye, Plus, Printer, Search, Share2, X } from 'lucide-react'
import { fetchLetterhead, fetchModule, fetchOpsDocs, createOpsDoc } from '../api'
import { exportCsv } from '../lib/exportCsv'
import { formatInr } from '../lib/format'
import type { Letterhead } from '../types/documents'
import type { RecordItem } from '../types'

const CATEGORIES = [
  'Diesel',
  'Toll',
  'Driver advance',
  'Loading / unloading',
  'Repair & maintenance',
  'Tyre & spares',
  'RTO / Border',
  'Office expense'
] as const

export default function ExpensesPage() {
  const [items, setItems] = useState<Record<string, unknown>[]>([])
  const [fleet, setFleet] = useState<RecordItem[]>([])
  const [letterhead, setLetterhead] = useState<Letterhead | null>(null)
  const [query, setQuery] = useState('')
  const [catFilter, setCatFilter] = useState('all')
  const [modalOpen, setModalOpen] = useState(false)
  const [viewing, setViewing] = useState<Record<string, unknown> | null>(null)
  const [form, setForm] = useState({
    category: 'Diesel',
    payee: '',
    vehicleNumber: '',
    tripRef: '',
    amount: '',
    litres: '',
    distanceKm: '',
    paymentMode: 'FASTag',
    expenseDate: new Date().toISOString().slice(0, 10),
    remarks: ''
  })
  const calcKmpl = Number(form.litres) > 0 && Number(form.distanceKm) > 0
    ? Number((Number(form.distanceKm) / Number(form.litres)).toFixed(2))
    : 0
  const calcPricePerL = Number(form.litres) > 0 && Number(form.amount) > 0
    ? Number((Number(form.amount) / Number(form.litres)).toFixed(2))
    : 0

  const load = async () => {
    try {
      const [docs, flt, lh] = await Promise.all([
        fetchOpsDocs('expense'),
        fetchModule('fleet'),
        fetchLetterhead()
      ])
      setItems(docs)
      setFleet(flt)
      setLetterhead(lh)
    } catch { /* ignore */ }
  }

  useEffect(() => { void load() }, [])

  const filtered = useMemo(() => {
    const q = query.toLowerCase()
    return items.filter((e) => {
      if (catFilter !== 'all' && String(e.category) !== catFilter) return false
      return Object.values(e).join(' ').toLowerCase().includes(q)
    })
  }, [items, query, catFilter])

  const total = items.reduce((s, e) => s + Number(e.amount || 0), 0)
  const byCat = (name: string) => items.filter((e) => String(e.category).toLowerCase().includes(name.toLowerCase())).reduce((s, e) => s + Number(e.amount || 0), 0)
  const catBreakdown = useMemo(() => {
    const map = new Map<string, number>()
    items.forEach((e) => {
      const k = String(e.category || 'Other')
      map.set(k, (map.get(k) ?? 0) + Number(e.amount || 0))
    })
    return Array.from(map.entries()).sort((a, b) => b[1] - a[1])
  }, [items])

  const saveExpense = async (ev: React.FormEvent) => {
    ev.preventDefault()
    const created = await createOpsDoc('expense', {
      ...form,
      amount: Number(form.amount || 0),
      kmpl: calcKmpl || null,
      remarks: calcKmpl > 0 ? `${form.remarks ? form.remarks + ' · ' : ''}${form.litres}L @ ₹${calcPricePerL}/L (${calcKmpl} KMPL)` : form.remarks
    })
    setModalOpen(false)
    setViewing(created)
    setForm({ category: 'Diesel', payee: '', vehicleNumber: '', tripRef: '', amount: '', litres: '', distanceKm: '', paymentMode: 'FASTag', expenseDate: new Date().toISOString().slice(0, 10), remarks: '' })
    await load()
  }

  const exportList = () => {
    exportCsv(
      `transweb-expenses-${new Date().toISOString().slice(0, 10)}.csv`,
      ['Voucher', 'Date', 'Category', 'Payee', 'Trip', 'Mode', 'Amount', 'Remarks'],
      filtered.map((e) => [String(e.voucherNumber || e.id), String(e.expenseDate || ''), String(e.category || ''), String(e.payee || ''), String(e.tripRef || ''), String(e.paymentMode || ''), String(e.amount || 0), String(e.remarks || '')])
    )
  }

  return (
    <div className="page-stack">
      <div className="page-heading">
        <div>
          <div className="eyebrow">FUEL, TOLL, BHATTA &amp; CASH VOUCHERS</div>
          <h1>Expenses &amp; Vouchers</h1>
          <p>Log diesel, FASTag tolls, driver bhatta, hamali &amp; repairs — feeds live into your Trip Profit &amp; Loss reports.</p>
        </div>
        <div className="heading-actions">
          <button type="button" className="btn btn-outline" onClick={exportList}><Download size={14} /> Export CSV</button>
          <button type="button" className="btn btn-primary" onClick={() => setModalOpen(true)}><Plus size={16} /> Add Expense Voucher</button>
        </div>
      </div>

      <div className="stats-grid">
        <div className="stat-card"><span>Total Expenses</span><strong>{formatInr(total)}</strong><small className="muted">{items.length} vouchers logged</small></div>
        <div className="stat-card"><span>Diesel / Fuel</span><strong style={{ color: '#d97706' }}>{formatInr(byCat('Diesel'))}</strong><small className="muted">{total ? Math.round((byCat('Diesel') / total) * 100) : 0}% of spend</small></div>
        <div className="stat-card"><span>Toll / FASTag</span><strong>{formatInr(byCat('Toll'))}</strong><small className="muted">Highway plazas</small></div>
        <div className="stat-card"><span>Driver Bhatta / Adv</span><strong>{formatInr(byCat('Driver'))}</strong><small className="muted">Trip allowances</small></div>
      </div>

      {catBreakdown.length > 0 && (
        <section className="panel" style={{ padding: '16px 20px' }}>
          <h2 style={{ margin: '0 0 12px', fontSize: 14.5, fontWeight: 700 }}>Spend Breakdown by Category</h2>
          <div style={{ display: 'grid', gap: 9 }}>
            {catBreakdown.map(([cat, amt]) => (
              <div key={cat} style={{ display: 'grid', gridTemplateColumns: '160px 1fr 90px', gap: 12, alignItems: 'center', fontSize: 12.5 }}>
                <b style={{ color: '#334155' }}>{cat}</b>
                <div style={{ height: 8, background: '#eef2f0', borderRadius: 999, overflow: 'hidden' }}>
                  <i style={{ display: 'block', height: '100%', width: `${Math.max(4, Math.round((amt / Math.max(1, total)) * 100))}%`, background: 'var(--tw-primary)', borderRadius: 999 }} />
                </div>
                <b style={{ textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>{formatInr(amt)}</b>
              </div>
            ))}
          </div>
        </section>
      )}

      <div className="toolbar">
        <div className="search-box"><Search size={16} /><input placeholder="Search voucher, payee, trip, mode…" value={query} onChange={(e) => setQuery(e.target.value)} /></div>
        <select value={catFilter} onChange={(e) => setCatFilter(e.target.value)} style={{ height: 38, borderRadius: 8, border: '1px solid var(--tw-border-strong)', padding: '0 10px', background: '#fff', fontSize: 12.5 }}>
          <option value="all">All Categories</option>
          {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        <span className="record-count">{filtered.length} vouchers</span>
      </div>

      <section className="panel data-panel">
        <div className="table-wrap">
          <table>
            <thead><tr><th>VOUCHER</th><th>CATEGORY</th><th>PAYEE</th><th>TRIP / MODE</th><th>DATE</th><th>AMOUNT</th><th>ACTIONS</th></tr></thead>
            <tbody>
              {filtered.map((e) => (
                <tr key={String(e.id)}>
                  <td><button type="button" style={{ border: 0, background: 'transparent', padding: 0, cursor: 'pointer' }} onClick={() => setViewing(e)}><span className="id-cell" style={{ textDecoration: 'underline' }}>{String(e.voucherNumber || e.id)}</span></button></td>
                  <td><span className="status pending">{String(e.category)}</span></td>
                  <td><b>{String(e.payee || '—')}</b><small className="sub-cell">{String(e.remarks || '—')}</small></td>
                  <td><b>{String(e.tripRef || 'General')}</b><small className="sub-cell">{String(e.paymentMode || 'Cash')}</small></td>
                  <td>{String(e.expenseDate || '—')}</td>
                  <td className="amount">{formatInr(Number(e.amount || 0))}</td>
                  <td>
                    <div style={{ display: 'flex', gap: 5 }}>
                      <button type="button" className="btn btn-outline btn-sm" onClick={() => setViewing(e)}><Eye size={13} /> View</button>
                      <button type="button" className="btn btn-outline btn-sm" onClick={() => window.open(`https://wa.me/?text=${encodeURIComponent(`*EXPENSE VOUCHER: ${e.voucherNumber}*\nCategory: ${e.category}\nPayee: ${e.payee}\nAmount: ${formatInr(Number(e.amount || 0))}\nMode: ${e.paymentMode}`)}`, '_blank', 'noopener,noreferrer')}><Share2 size={13} /></button>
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
          <div className="modal">
            <div className="modal-head"><div><h2>Add Expense Voucher</h2><p>Automatically updates Reports &amp; Trip Profit &amp; Loss.</p></div><button type="button" className="icon-btn" onClick={() => setModalOpen(false)}><X /></button></div>
            <form onSubmit={(ev) => void saveExpense(ev)}>
              <div className="form-grid">
                <label>Category<select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select></label>
                <label>Amount (₹) *<input required type="number" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} /></label>
                <label>Paid To / Pump Name *<input required value={form.payee} onChange={(e) => setForm({ ...form, payee: e.target.value })} /></label>
                <label>Payment Mode<select value={form.paymentMode} onChange={(e) => setForm({ ...form, paymentMode: e.target.value })}><option>FASTag</option><option>Diesel Card</option><option>UPI</option><option>Cash</option><option>NEFT</option></select></label>
                <label>Trip Reference<input value={form.tripRef} placeholder="TRP-1048" onChange={(e) => setForm({ ...form, tripRef: e.target.value })} /></label>
                <label>Vehicle Number<input list="exp-flt" value={form.vehicleNumber} onChange={(e) => setForm({ ...form, vehicleNumber: e.target.value.toUpperCase() })} /><datalist id="exp-flt">{fleet.map((f) => <option key={f.id} value={f['0']} />)}</datalist></label>
                <label>Date<input type="date" value={form.expenseDate} onChange={(e) => setForm({ ...form, expenseDate: e.target.value })} /></label>
                <label>Remarks / Bill Ref<input value={form.remarks} onChange={(e) => setForm({ ...form, remarks: e.target.value })} /></label>
                {form.category === 'Diesel' && (
                  <>
                    <label>Diesel Litres Filled (L)<input type="number" placeholder="e.g. 120" value={form.litres} onChange={(e) => setForm({ ...form, litres: e.target.value })} /></label>
                    <label>KM Covered Since Last Fill<input type="number" placeholder="e.g. 460" value={form.distanceKm} onChange={(e) => setForm({ ...form, distanceKm: e.target.value })} /></label>
                    {calcKmpl > 0 && (
                      <div className="full" style={{ padding: '9px 12px', borderRadius: 9, fontSize: 12.5, fontWeight: 600, display: 'flex', alignItems: 'center', gap: 8, background: calcKmpl < 3.5 ? '#fef2f2' : '#ecfdf5', border: `1px solid ${calcKmpl < 3.5 ? '#fecaca' : '#a7f3d0'}`, color: calcKmpl < 3.5 ? '#b91c1c' : '#065f46' }}>
                        <AlertTriangle size={15} />
                        <span>
                          Rate: ₹{calcPricePerL}/L · Mileage: <b>{calcKmpl} KMPL</b>{' '}
                          {calcKmpl < 3.5 ? '— ⚠️ Low mileage! Check for diesel pilferage or leak.' : '— Normal heavy-truck efficiency.'}
                        </span>
                      </div>
                    )}
                  </>
                )}
              </div>
              <div className="modal-foot">
                <button type="button" className="btn btn-outline" onClick={() => setModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Save Voucher</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {viewing && (
        <div className="modal-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) setViewing(null) }}>
          <div className="modal print-modal">
            <div className="modal-head no-print"><div><h2>Expense Voucher · {String(viewing.voucherNumber || viewing.id)}</h2><p>Printable cash / fuel / trip voucher.</p></div><button type="button" className="icon-btn" onClick={() => setViewing(null)}><X /></button></div>
            <div className="modal-body-pad">
              <div className="blt-sheet print-sheet" style={{ '--blt-accent': '#0f6b56' } as React.CSSProperties}>
                <div className="blt-jur-bar"><span>{letterhead?.name?.toUpperCase() || 'ONE VISION TRANSPORT'}</span><span>EXPENSE / CASH VOUCHER</span></div>
                <div style={{ padding: '14px' }}>
                  <div className="blt-charge-row"><span>Voucher No.</span><b>{String(viewing.voucherNumber || viewing.id)}</b></div>
                  <div className="blt-charge-row"><span>Date</span><b>{String(viewing.expenseDate || '—')}</b></div>
                  <div className="blt-charge-row"><span>Category</span><b>{String(viewing.category)}</b></div>
                  <div className="blt-charge-row"><span>Paid To</span><b>{String(viewing.payee)}</b></div>
                  <div className="blt-charge-row"><span>Trip / Mode</span><b>{String(viewing.tripRef || 'General')} · {String(viewing.paymentMode)}</b></div>
                  <div className="blt-charge-row"><span>Particulars</span><span>{String(viewing.remarks || '—')}</span></div>
                  <div className="blt-charge-row balance"><span>TOTAL PAID</span><b>{formatInr(Number(viewing.amount || 0))}</b></div>
                </div>
                <div className="blt-footer-grid"><span /><div className="blt-sign-col" style={{ gridTemplateColumns: '1fr 1fr' }}><div><span>Receiver Sign</span></div><div><span>Authorised By</span></div></div></div>
              </div>
            </div>
            <div className="modal-foot no-print">
              <button type="button" className="btn btn-outline" onClick={() => setViewing(null)}>Close</button>
              <button type="button" className="btn btn-primary" onClick={() => window.print()}><Printer size={14} /> Print</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
