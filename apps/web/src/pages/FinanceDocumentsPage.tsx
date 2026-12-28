import { useEffect, useState } from 'react'
import { CreditCard, Eye, Plus, Printer, Search, Share2, X } from 'lucide-react'
import {
  createInvoiceFromBilties, createPaidAdvice, createPaymentReceipt,
  fetchBilties, fetchInvoices, fetchLetterhead, fetchPaymentDocs, fetchModule,
  type SavedInvoice
} from '../api'
import NumericInput from '../components/NumericInput'
import { formatInr } from '../lib/format'
import type { Bilty, Letterhead, PaymentDoc } from '../types/documents'
import type { RecordItem } from '../types'

type Mode = 'overview' | 'invoice' | 'receipt' | 'advice'

export default function FinanceDocumentsPage({ initialMode = 'overview' }: { initialMode?: Mode }) {
  const [mode, setMode] = useState<Mode>(initialMode)
  const [unbilled, setUnbilled] = useState<Bilty[]>([])
  const [invoices, setInvoices] = useState<SavedInvoice[]>([])
  const [selected, setSelected] = useState<string[]>([])
  const [gstMode, setGstMode] = useState<SavedInvoice['gstMode']>('RCM_5')
  const [docs, setDocs] = useState<PaymentDoc[]>([])
  const [customers, setCustomers] = useState<RecordItem[]>([])
  const [transporters, setTransporters] = useState<RecordItem[]>([])
  const [letterhead, setLetterhead] = useState<Letterhead | null>(null)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const [query, setQuery] = useState('')
  const [viewDoc, setViewDoc] = useState<PaymentDoc | null>(null)
  const [viewInv, setViewInv] = useState<SavedInvoice | null>(null)
  const [receiptForm, setReceiptForm] = useState({ partyName: '', amount: '', mode: 'UPI', invoiceRef: '', tripRef: '', reference: '', note: '' })
  const [adviceForm, setAdviceForm] = useState({ partyName: '', amount: '', mode: 'NEFT', lrNumber: '', tripRef: '', reference: '', note: '' })

  const load = async () => {
    setError('')
    try {
      const [b, invs, d, c, t, lh] = await Promise.all([
        fetchBilties(true),
        fetchInvoices(),
        fetchPaymentDocs(),
        fetchModule('customers'),
        fetchModule('transporters'),
        fetchLetterhead()
      ])
      setUnbilled(b)
      setInvoices(invs)
      setDocs(d)
      setCustomers(c)
      setTransporters(t)
      setLetterhead(lh)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load finance documents')
    }
  }

  useEffect(() => { void load() }, [])
  useEffect(() => { setMode(initialMode) }, [initialMode])

  const filteredDocs = docs.filter((d) => Object.values(d).join(' ').toLowerCase().includes(query.toLowerCase()))

  const toggle = (id: string) => {
    setSelected((old) => old.includes(id) ? old.filter((x) => x !== id) : [...old, id])
  }

  const selectedSubtotal = unbilled
    .filter((b) => selected.includes(b.id))
    .reduce((s, b) => s + Number(b.freight || 0), 0)
  const calcCgst = gstMode === 'FC_12_INTRA' ? Math.round(selectedSubtotal * 0.06) : 0
  const calcSgst = gstMode === 'FC_12_INTRA' ? Math.round(selectedSubtotal * 0.06) : 0
  const calcIgst = gstMode === 'FC_12_INTER' ? Math.round(selectedSubtotal * 0.12) : 0
  const calcTax = calcCgst + calcSgst + calcIgst
  const calcTotal = selectedSubtotal + calcTax

  const makeInvoice = async () => {
    if (selected.length === 0) {
      setError('Select at least one unbilled LR')
      return
    }
    setSaving(true)
    setError('')
    try {
      await createInvoiceFromBilties({ biltyIds: selected, gstMode, taxAmount: calcTax })
      setSelected([])
      setMode('overview')
      await load()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invoice creation failed')
    } finally {
      setSaving(false)
    }
  }

  const saveReceipt = async () => {
    setSaving(true)
    setError('')
    try {
      const created = await createPaymentReceipt({
        ...receiptForm,
        amount: Number(receiptForm.amount || 0)
      })
      setViewDoc(created)
      setMode('overview')
      setReceiptForm({ partyName: '', amount: '', mode: 'UPI', invoiceRef: '', tripRef: '', reference: '', note: '' })
      await load()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save payment receipt')
    } finally {
      setSaving(false)
    }
  }

  const saveAdvice = async () => {
    setSaving(true)
    setError('')
    try {
      const created = await createPaidAdvice({
        ...adviceForm,
        amount: Number(adviceForm.amount || 0)
      })
      setViewDoc(created)
      setMode('overview')
      setAdviceForm({ partyName: '', amount: '', mode: 'NEFT', lrNumber: '', tripRef: '', reference: '', note: '' })
      await load()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save paid advice')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="page-stack">
      <div className="page-heading">
        <div>
          <div className="eyebrow">FINANCE</div>
          <h1>{mode === 'invoice' ? 'Invoice from Lorry Receipts' : mode === 'receipt' ? 'Payment Receipt' : mode === 'advice' ? 'Paid Advice' : 'Billing & Settlements'}</h1>
          <p>Create invoices from unbilled LRs, party payment receipts and transporter paid advice.</p>
        </div>
        <div className="heading-actions">
          <button className="btn btn-outline" onClick={() => setMode('advice')}><Plus size={16} /> Paid advice</button>
          <button className="btn btn-outline" onClick={() => setMode('receipt')}><Plus size={16} /> Payment receipt</button>
          <button className="btn btn-primary" onClick={() => setMode('invoice')}><Plus size={16} /> Invoice from LRs</button>
        </div>
      </div>

      {error && <div className="api-error">{error}</div>}

      {mode === 'overview' && (
        <>
          <div className="stats-grid">
            <div className="stat-card"><span>Unbilled LRs</span><strong>{unbilled.length}</strong><small className="muted">Ready for invoicing</small></div>
            <div className="stat-card"><span>Invoices issued</span><strong>{invoices.length}</strong><small className="positive">{formatInr(invoices.reduce((s, i) => s + i.total, 0))}</small></div>
            <div className="stat-card"><span>Pending collection</span><strong>{formatInr(invoices.reduce((s, i) => s + Math.max(0, i.total - i.received), 0))}</strong><small className="muted">Auto-updates on receipt</small></div>
            <div className="stat-card"><span>Payment docs</span><strong>{docs.length}</strong><small className="positive">Receipts &amp; advice</small></div>
          </div>

          <section className="panel data-panel">
            <div className="panel-head"><div><h2>Generated GST Invoices</h2><p>Linked directly to LRs — billed LRs cannot be double-billed</p></div></div>
            <div className="table-wrap">
              <table>
                <thead><tr><th>INVOICE</th><th>CUSTOMER</th><th>LRs</th><th>GST MODE</th><th>TAX</th><th>TOTAL</th><th>STATUS</th><th></th></tr></thead>
                <tbody>
                  {invoices.map((inv) => (
                    <tr key={inv.id}>
                      <td className="id-cell">{inv.invoiceNumber}</td>
                      <td><b>{inv.customer}</b><small className="sub-cell">{inv.date}</small></td>
                      <td>{inv.lrNumbers.join(', ')}</td>
                      <td>{inv.gstMode === 'RCM_5' ? 'RCM 5%' : inv.gstMode === 'FC_12_INTRA' ? 'FC 12% CGST+SGST' : inv.gstMode === 'FC_12_INTER' ? 'FC 12% IGST' : 'Exempt'}</td>
                      <td>{formatInr(inv.taxAmount)}</td>
                      <td className="amount">{formatInr(inv.total)}</td>
                      <td><span className={`status ${inv.status.toLowerCase().replaceAll(' ', '-')}`}>{inv.status}</span></td>
                      <td>
                        <div style={{ display: 'flex', gap: 5 }}>
                          <button type="button" className="btn btn-outline btn-sm" onClick={() => setViewInv(inv)}>
                            <Eye size={13} /> View
                          </button>
                          <a
                            className="btn btn-outline btn-sm"
                            href={`https://wa.me/?text=${encodeURIComponent(`*INVOICE ${inv.invoiceNumber}* (${inv.customer})\nLRs: ${inv.lrNumbers.join(', ')}\nTotal: ₹${inv.total}\nPending: ₹${Math.max(0, inv.total - inv.received)}\nStatus: ${inv.status}`)}`}
                            target="_blank"
                            rel="noreferrer"
                          >
                            <Share2 size={13} /> Remind
                          </a>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {invoices.length === 0 && <div className="empty-state">No invoices generated yet. Click Invoice from LRs.</div>}
            </div>
          </section>

          <div className="toolbar">
            <div className="search-box"><Search size={16} /><input placeholder="Search receipts / advice…" value={query} onChange={(e) => setQuery(e.target.value)} /></div>
          </div>
          <section className="panel data-panel">
            <div className="panel-head"><div><h2>Payment documents</h2><p>Party receipts and transporter paid advice</p></div></div>
            <div className="table-wrap">
              <table>
                <thead><tr><th>DOC NO.</th><th>TYPE</th><th>PARTY</th><th>DATE</th><th>MODE</th><th>AMOUNT</th><th></th></tr></thead>
                <tbody>
                  {filteredDocs.map((d) => (
                    <tr key={d.id}>
                      <td className="id-cell">{d.paymentNumber}</td>
                      <td>{d.docType === 'PAYMENT_RECEIPT' ? 'Payment receipt' : d.docType === 'PAID_ADVICE' ? 'Paid advice' : 'Payment'}</td>
                      <td>{d.partyName}</td>
                      <td>{d.paymentDate ?? '—'}</td>
                      <td>{d.mode}</td>
                      <td className="amount">{formatInr(d.amount)}</td>
                      <td><button className="btn btn-outline btn-sm" onClick={() => setViewDoc(d)}>View</button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {filteredDocs.length === 0 && <div className="empty-state">No payment documents yet.</div>}
            </div>
          </section>
        </>
      )}

      {mode === 'invoice' && (
        <section className="panel data-panel">
          <div className="panel-head">
            <div><h2>Select unbilled lorry receipts</h2><p>One invoice can include multiple LRs. Already-billed LRs are hidden to stop double billing.</p></div>
            <button className="btn btn-outline" onClick={() => setMode('overview')}>Back</button>
          </div>
          <div style={{ padding: '14px 20px', borderBottom: '1px solid #e2e8f0', background: '#f8fafc', display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'center' }}>
            <b style={{ fontSize: 12.5, color: '#334155' }}>GST Tax Mode:</b>
            <select
              value={gstMode}
              onChange={(e) => setGstMode(e.target.value as SavedInvoice['gstMode'])}
              style={{ height: 36, borderRadius: 8, border: '1px solid #cbd5e1', padding: '0 10px', background: '#fff', fontSize: 13 }}
            >
              <option value="RCM_5">RCM 5% — Customer pays GST directly (Most Common)</option>
              <option value="FC_12_INTRA">Forward Charge 12% — Intra-state (CGST 6% + SGST 6%)</option>
              <option value="FC_12_INTER">Forward Charge 12% — Inter-state (IGST 12%)</option>
              <option value="EXEMPT">Exempt / Non-GST</option>
            </select>
          </div>
          <div className="table-wrap">
            <table>
              <thead><tr><th></th><th>LR NO.</th><th>CONSIGNOR</th><th>ROUTE</th><th>FREIGHT</th></tr></thead>
              <tbody>
                {unbilled.map((b) => (
                  <tr key={b.id}>
                    <td><input type="checkbox" checked={selected.includes(b.id)} onChange={() => toggle(b.id)} /></td>
                    <td className="id-cell">{b.lrNumber}</td>
                    <td>{b.consignor}</td>
                    <td>{b.origin} → {b.destination}</td>
                    <td className="amount">{formatInr(b.freight)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {unbilled.length === 0 && <div className="empty-state">All LRs are billed! Create a new Bilty first.</div>}
          </div>
          <div className="modal-foot" style={{ flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16, fontSize: 13, color: '#334155' }}>
              <span>Subtotal: <b>{formatInr(selectedSubtotal)}</b></span>
              {gstMode === 'FC_12_INTRA' && <span>CGST 6%: <b>{formatInr(calcCgst)}</b> · SGST 6%: <b>{formatInr(calcSgst)}</b></span>}
              {gstMode === 'FC_12_INTER' && <span>IGST 12%: <b>{formatInr(calcIgst)}</b></span>}
              {gstMode === 'RCM_5' && <span style={{ color: '#0369a1' }}>RCM: Tax payable by recipient</span>}
              <span className="amount">Grand Total: {formatInr(calcTotal)}</span>
            </div>
            <button className="btn btn-primary" disabled={saving || selected.length === 0} onClick={() => void makeInvoice()}>
              <CreditCard size={16} /> {saving ? 'Creating…' : `Create Invoice (${selected.length} LR)`}
            </button>
          </div>
        </section>
      )}

      {mode === 'receipt' && (
        <section className="panel settings-card">
          <div className="panel-head"><div><h2>Receive party payment</h2><p>Creates a printable payment receipt and ledger credit.</p></div><button className="btn btn-outline" onClick={() => setMode('overview')}>Back</button></div>
          <div className="form-grid">
            <label>Customer / party *
              <input list="customerOptions" value={receiptForm.partyName} onChange={(e) => setReceiptForm({ ...receiptForm, partyName: e.target.value })} />
              <datalist id="customerOptions">{customers.map((c) => <option key={c.id} value={c['0']} />)}</datalist>
            </label>
            <label>Amount (₹) *<NumericInput mode="decimal" required value={receiptForm.amount} onChange={(amount) => setReceiptForm({ ...receiptForm, amount })} placeholder="0" /></label>
            <label>Mode<select value={receiptForm.mode} onChange={(e) => setReceiptForm({ ...receiptForm, mode: e.target.value })}>
              <option>UPI</option><option>NEFT</option><option>RTGS</option><option>IMPS</option><option>Cash</option><option>Cheque</option>
            </select></label>
            <label>Invoice reference<input value={receiptForm.invoiceRef} onChange={(e) => setReceiptForm({ ...receiptForm, invoiceRef: e.target.value })} /></label>
            <label>Trip reference<input value={receiptForm.tripRef} onChange={(e) => setReceiptForm({ ...receiptForm, tripRef: e.target.value })} /></label>
            <label>UTR / reference<input value={receiptForm.reference} onChange={(e) => setReceiptForm({ ...receiptForm, reference: e.target.value })} /></label>
            <label className="full">Note<input value={receiptForm.note} onChange={(e) => setReceiptForm({ ...receiptForm, note: e.target.value })} /></label>
          </div>
          <button className="btn btn-primary" style={{ marginTop: 16 }} disabled={saving} onClick={() => void saveReceipt()}>
            {saving ? 'Saving…' : 'Save payment receipt'}
          </button>
        </section>
      )}

      {mode === 'advice' && (
        <section className="panel settings-card">
          <div className="panel-head"><div><h2>Paid advice to transporter</h2><p>Record payout to truck supplier with printable advice.</p></div><button className="btn btn-outline" onClick={() => setMode('overview')}>Back</button></div>
          <div className="form-grid">
            <label>Transporter *
              <input list="transporterOptions" value={adviceForm.partyName} onChange={(e) => setAdviceForm({ ...adviceForm, partyName: e.target.value })} />
              <datalist id="transporterOptions">{transporters.map((t) => <option key={t.id} value={t['0']} />)}</datalist>
            </label>
            <label>Amount (₹) *<NumericInput mode="decimal" required value={adviceForm.amount} onChange={(amount) => setAdviceForm({ ...adviceForm, amount })} placeholder="0" /></label>
            <label>Mode<select value={adviceForm.mode} onChange={(e) => setAdviceForm({ ...adviceForm, mode: e.target.value })}>
              <option>NEFT</option><option>RTGS</option><option>IMPS</option><option>UPI</option><option>Cash</option>
            </select></label>
            <label>LR number<input value={adviceForm.lrNumber} onChange={(e) => setAdviceForm({ ...adviceForm, lrNumber: e.target.value })} /></label>
            <label>Trip reference<input value={adviceForm.tripRef} onChange={(e) => setAdviceForm({ ...adviceForm, tripRef: e.target.value })} /></label>
            <label>UTR / reference<input value={adviceForm.reference} onChange={(e) => setAdviceForm({ ...adviceForm, reference: e.target.value })} /></label>
            <label className="full">Note<input value={adviceForm.note} onChange={(e) => setAdviceForm({ ...adviceForm, note: e.target.value })} /></label>
          </div>
          <button className="btn btn-primary" style={{ marginTop: 16 }} disabled={saving} onClick={() => void saveAdvice()}>
            {saving ? 'Saving…' : 'Save paid advice'}
          </button>
        </section>
      )}

      {viewInv && letterhead && (
        <div className="modal-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) setViewInv(null) }}>
          <div className="modal modal-wide print-modal">
            <div className="modal-head no-print">
              <div><h2>GST Freight Invoice · {viewInv.invoiceNumber}</h2><p>Printable tax invoice mapped to {viewInv.lrNumbers.join(', ')}.</p></div>
              <button type="button" className="icon-btn" onClick={() => setViewInv(null)}><X /></button>
            </div>
            <div className="modal-body-pad">
              <div className="blt-sheet print-sheet" style={{ '--blt-accent': '#0f6b56' } as React.CSSProperties}>
                <div className="blt-jur-bar"><span>{letterhead.name.toUpperCase()}</span><span>{viewInv.gstMode === 'RCM_5' ? 'FREIGHT INVOICE (RCM 5%)' : 'TAX INVOICE (GST)'}</span></div>
                <div className="blt-header">
                  <div>
                    <div className="blt-company-name">{letterhead.name}</div>
                    <div className="blt-address">{letterhead.address || '—'}</div>
                    <div className="blt-contact">GSTIN: {letterhead.gstin || '—'} · Ph: {letterhead.phone || '—'}</div>
                  </div>
                  <div className="blt-doc-box">
                    <div className="blt-doc-tag">INVOICE NO.</div>
                    <div className="blt-lr-no">{viewInv.invoiceNumber}</div>
                    <div>Date: <b>{viewInv.date}</b></div>
                    <div>Status: <b className="blt-term-pill">{viewInv.status}</b></div>
                  </div>
                </div>
                <div style={{ padding: '10px 14px', borderBottom: '1px solid #cbd5e1', background: '#f8fafc' }}>
                  <div className="blt-box-title">BILL TO</div>
                  <b style={{ fontSize: 13 }}>{viewInv.customer}</b>
                </div>
                <table className="blt-table">
                  <thead><tr><th>PARTICULARS</th><th>LINKED LR(s)</th><th>SAC</th><th style={{ textAlign: 'right' }}>AMOUNT</th></tr></thead>
                  <tbody>
                    <tr>
                      <td>Road Goods Transport Services (GTA)</td>
                      <td><b>{viewInv.lrNumbers.join(', ')}</b></td>
                      <td>996511</td>
                      <td className="num"><b>{formatInr(viewInv.subtotal)}</b></td>
                    </tr>
                  </tbody>
                </table>
                <div style={{ padding: '10px 14px', maxWidth: 340, marginLeft: 'auto' }}>
                  <div className="blt-charge-row"><span>Taxable Freight</span><b>{formatInr(viewInv.subtotal)}</b></div>
                  {viewInv.cgst > 0 && <div className="blt-charge-row"><span>CGST (6%)</span><span>{formatInr(viewInv.cgst)}</span></div>}
                  {viewInv.sgst > 0 && <div className="blt-charge-row"><span>SGST (6%)</span><span>{formatInr(viewInv.sgst)}</span></div>}
                  {viewInv.igst > 0 && <div className="blt-charge-row"><span>IGST (12%)</span><span>{formatInr(viewInv.igst)}</span></div>}
                  {viewInv.gstMode === 'RCM_5' && <div className="blt-charge-row"><span>GST (RCM 5%)</span><span>Payable by Recipient</span></div>}
                  <div className="blt-charge-row total"><span>GRAND TOTAL</span><b>{formatInr(viewInv.total)}</b></div>
                  <div className="blt-charge-row"><span>Received</span><span>{formatInr(viewInv.received)}</span></div>
                  <div className="blt-charge-row balance"><span>BALANCE DUE</span><b>{formatInr(Math.max(0, viewInv.total - viewInv.received))}</b></div>
                </div>
                <div className="blt-footer-grid"><div className="blt-terms-text">{letterhead.letterheadNote}</div><div className="blt-sign-col" style={{ gridTemplateColumns: '1fr' }}><div><span>For {letterhead.name}</span></div></div></div>
              </div>
            </div>
            <div className="modal-foot no-print">
              <button type="button" className="btn btn-outline" onClick={() => setViewInv(null)}>Close</button>
              <button type="button" className="btn btn-primary" onClick={() => window.print()}><Printer size={14} /> Print / PDF</button>
            </div>
          </div>
        </div>
      )}

      {viewDoc && letterhead && (
        <div className="modal-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) setViewDoc(null) }}>
          <div className="modal modal-wide print-modal">
            <div className="modal-head no-print">
              <div><h2>{viewDoc.docType === 'PAID_ADVICE' ? 'Paid advice' : 'Payment receipt'} · {viewDoc.paymentNumber}</h2></div>
              <button className="icon-btn" onClick={() => setViewDoc(null)}><X /></button>
            </div>
            <div className="modal-body-pad">
              <div className="lrpaper print-sheet">
                <div className="lr-top">
                  <div className="lr-brand-block">
                    {letterhead.logoUrl && <img className="lr-logo" src={letterhead.logoUrl} alt="" />}
                    <div>
                      <div className="lr-company">{letterhead.name}</div>
                      <div>{letterhead.address || '—'}</div>
                    </div>
                  </div>
                  <div className="lr-title">
                    <strong>{viewDoc.docType === 'PAID_ADVICE' ? 'PAID ADVICE' : 'PAYMENT RECEIPT'}</strong>
                    <span>{viewDoc.direction === 'RECEIVABLE' ? 'Money received' : 'Payment made'}</span>
                  </div>
                </div>
                <div className="lr-number">
                  <span><b>Doc no.:</b> {viewDoc.paymentNumber}</span>
                  <span><b>Date:</b> {viewDoc.paymentDate || '—'}</span>
                </div>
                <div className="lr-parties">
                  <div><b>{viewDoc.direction === 'RECEIVABLE' ? 'RECEIVED FROM' : 'PAID TO'}</b><p>{viewDoc.partyName}</p></div>
                  <div><b>AMOUNT</b><p>{formatInr(viewDoc.amount)}</p></div>
                </div>
                <div className="lr-grid">
                  <div><b>Payment method</b><span>{viewDoc.mode}</span></div>
                  <div><b>UTR / Reference</b><span>{viewDoc.reference || '—'}</span></div>
                  <div><b>Trip</b><span>{viewDoc.tripRef || '—'}</span></div>
                  <div><b>LR / Invoice</b><span>{viewDoc.lrNumber || viewDoc.invoiceRef || '—'}</span></div>
                </div>
                <div className="lr-declaration">{viewDoc.note || 'Recorded in TransWeb ledger. Verify bank settlement for electronic payments.'}</div>
                <div className="lr-sign"><div>Prepared by</div><div>Authorised signatory</div></div>
              </div>
            </div>
            <div className="modal-foot no-print">
              <button className="btn btn-outline" onClick={() => setViewDoc(null)}>Close</button>
              <button className="btn btn-primary" onClick={() => window.print()}><Printer size={16} /> Print / Save PDF</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
