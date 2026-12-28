import { useEffect, useMemo, useState } from 'react'
import { ChevronDown, Download, Plus, Printer, Search, X } from 'lucide-react'
import { fetchLetterhead, fetchOpsDocs, createOpsDoc } from '../api'
import NumericInput from '../components/NumericInput'
import { exportCsv } from '../lib/exportCsv'
import { formatInr } from '../lib/format'
import type { Letterhead } from '../types/documents'

type Kind = 'loading' | 'quotation' | 'hiring' | 'memo' | 'pod' | 'expense'

const meta: Record<Kind, { title: string; eyebrow: string; subtitle: string; createLabel: string }> = {
  loading: { title: 'Loading Slips', eyebrow: 'DOCUMENTS & DISPATCH', subtitle: 'Gate entry when a vehicle arrives for loading before LR generation.', createLabel: 'Create loading slip' },
  quotation: { title: 'Quotations', eyebrow: 'SALES & BOOKINGS', subtitle: 'Prepare freight offers, validity and vehicle requirements.', createLabel: 'Create quotation' },
  hiring: { title: 'Truck Hiring Notes', eyebrow: 'FLEET PROCUREMENT', subtitle: 'Record supplier freight commitment, advance and balance.', createLabel: 'Create hiring note' },
  memo: { title: 'Memo / Transit Pass', eyebrow: 'FORWARDING', subtitle: 'Forward consignments to another transporter.', createLabel: 'Create memo' },
  pod: { title: 'Delivery & POD', eyebrow: 'DELIVERY MANAGEMENT', subtitle: 'Capture delivery confirmation and proof of delivery.', createLabel: 'Record POD' },
  expense: { title: 'Expense Vouchers', eyebrow: 'FINANCE', subtitle: 'Cash and trip expense vouchers with payment mode.', createLabel: 'Add expense voucher' }
}

function fieldsFor(kind: Kind) {
  if (kind === 'loading') return [
    ['party', 'Customer / consignor', 'text'],
    ['vehicleNumber', 'Vehicle number', 'text'],
    ['loadingPoint', 'Loading point', 'text'],
    ['material', 'Goods description', 'text'],
    ['packages', 'Packages', 'text'],
    ['tripRef', 'Trip ID', 'text'],
    ['slipDate', 'Loading date', 'date'],
    ['status', 'Status', 'select:Waiting|Loading|Loaded']
  ] as const
  if (kind === 'quotation') return [
    ['customer', 'Customer', 'text'],
    ['origin', 'From city', 'text'],
    ['destination', 'To city', 'text'],
    ['vehicleType', 'Vehicle type', 'text'],
    ['freightAmount', 'Quoted freight (₹)', 'number'],
    ['validUntil', 'Valid until', 'date'],
    ['quoteDate', 'Quote date', 'date'],
    ['status', 'Status', 'select:Draft|Sent|Accepted|Rejected']
  ] as const
  if (kind === 'hiring') return [
    ['transporter', 'Truck supplier', 'text'],
    ['vehicleNumber', 'Vehicle number', 'text'],
    ['origin', 'From', 'text'],
    ['destination', 'To', 'text'],
    ['freightAmount', 'Agreed freight (₹)', 'number'],
    ['advanceAmount', 'Advance paid (₹)', 'number'],
    ['hiringDate', 'Hiring date', 'date'],
    ['status', 'Status', 'select:Confirmed|Completed|Cancelled']
  ] as const
  if (kind === 'memo') return [
    ['lrNumber', 'LR / Bilty number', 'text'],
    ['forwarder', 'Forwarding transporter', 'text'],
    ['origin', 'From', 'text'],
    ['destination', 'To', 'text'],
    ['amount', 'Forwarding freight (₹)', 'number'],
    ['terms', 'Payment terms', 'select:To Pay|Paid|To Be Billed'],
    ['tripRef', 'Trip ID', 'text'],
    ['memoDate', 'Memo date', 'date']
  ] as const
  if (kind === 'pod') return [
    ['tripRef', 'Trip ID', 'text'],
    ['lrNumber', 'LR / Bilty number', 'text'],
    ['receiver', 'Delivered to', 'text'],
    ['deliveryDate', 'Delivery date', 'date'],
    ['receivedBy', 'Received by', 'text'],
    ['condition', 'Goods condition', 'select:Good|Damaged|Shortage|Remarks required'],
    ['verification', 'POD status', 'select:Pending review|Verified'],
    ['remarks', 'Remarks', 'text']
  ] as const
  return [
    ['category', 'Expense category', 'select:Diesel|Toll|Driver advance|Loading / unloading|Repair & maintenance|Food / allowance|Office expense|Other'],
    ['payee', 'Paid to', 'text'],
    ['tripRef', 'Related trip', 'text'],
    ['amount', 'Amount (₹)', 'number'],
    ['paymentMode', 'Payment mode', 'select:Cash|UPI|Bank transfer|Card|FASTag'],
    ['expenseDate', 'Expense date', 'date'],
    ['remarks', 'Remarks', 'text']
  ] as const
}

function statusTone(val: unknown) {
  return String(val ?? '').toLowerCase().replaceAll(' ', '-')
}

export default function OpsDocumentPage({ kind }: { kind: Kind }) {
  const [items, setItems] = useState<Record<string, unknown>[]>([])
  const [letterhead, setLetterhead] = useState<Letterhead | null>(null)
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [filterOpen, setFilterOpen] = useState(false)
  const [error, setError] = useState('')
  const [open, setOpen] = useState(false)
  const [view, setView] = useState<Record<string, unknown> | null>(null)
  const [saving, setSaving] = useState(false)
  const fieldDefs = useMemo(() => fieldsFor(kind), [kind])
  const [form, setForm] = useState<Record<string, string>>({})

  const load = async () => {
    try {
      const [docs, lh] = await Promise.all([fetchOpsDocs(kind), fetchLetterhead()])
      setItems(docs)
      setLetterhead(lh)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load documents')
    }
  }

  useEffect(() => {
    setStatusFilter('all')
    setQuery('')
    setForm(Object.fromEntries(fieldDefs.map(([id, , type]) => [id, type === 'date' ? new Date().toISOString().slice(0, 10) : type.startsWith('select:') ? type.slice(7).split('|')[0] : ''])))
    void load()
  }, [kind])

  const statusKey = kind === 'pod' ? 'verification' : kind === 'expense' ? 'category' : kind === 'hiring' ? 'status' : 'status'
  const statusOptions = useMemo(
    () => [...new Set(items.map((r) => String(r[statusKey] ?? '')).filter((v) => v && v !== 'undefined'))].sort(),
    [items, statusKey]
  )
  const rows = items.filter((r) => {
    const matchesQuery = Object.values(r).join(' ').toLowerCase().includes(query.toLowerCase())
    const matchesStatus = statusFilter === 'all' || String(r[statusKey] ?? '') === statusFilter
    return matchesQuery && matchesStatus
  })
  const info = meta[kind]

  const onExport = () => {
    const headers = Object.keys(rows[0] ?? { id: '' }).filter((k) => !['companyId', 'createdAt', 'updatedAt'].includes(k))
    exportCsv(`transweb-${kind}-${new Date().toISOString().slice(0, 10)}.csv`, headers, rows.map((r) => headers.map((h) => String(r[h] ?? ''))))
  }

  const onSave = async () => {
    setSaving(true)
    setError('')
    try {
      const created = await createOpsDoc(kind, form)
      setItems((old) => [created, ...old])
      setOpen(false)
      setView(created)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Save failed')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="page-stack">
      <div className="page-heading">
        <div>
          <div className="eyebrow">{info.eyebrow}</div>
          <h1>{info.title}</h1>
          <p>{info.subtitle}</p>
        </div>
        <button className="btn btn-primary" onClick={() => setOpen(true)}><Plus size={17} /> {info.createLabel}</button>
      </div>
      {error && <div className="api-error">{error}</div>}
      <div className="toolbar">
        <div className="search-box"><Search size={16} /><input placeholder={`Search ${info.title.toLowerCase()}…`} value={query} onChange={(e) => setQuery(e.target.value)} /></div>
        <div className="filter-wrap">
          <button type="button" className={`btn btn-outline ${filterOpen || statusFilter !== 'all' ? 'active-filter' : ''}`} onClick={() => setFilterOpen((v) => !v)}>
            Filter <ChevronDown size={15} />
          </button>
          {filterOpen && (
            <div className="filter-menu">
              <div className="filter-menu-head">Filter list</div>
              <button type="button" className={statusFilter === 'all' ? 'active' : ''} onClick={() => { setStatusFilter('all'); setFilterOpen(false) }}>All records</button>
              {statusOptions.map((opt) => (
                <button type="button" key={opt} className={statusFilter === opt ? 'active' : ''} onClick={() => { setStatusFilter(opt); setFilterOpen(false) }}>{opt}</button>
              ))}
            </div>
          )}
        </div>
        <button type="button" className="btn btn-outline" onClick={onExport} disabled={rows.length === 0}>
          <Download size={15} /> Export
        </button>
        <span className="record-count">{rows.length} of {items.length} records</span>
      </div>
      {statusFilter !== 'all' && (
        <div className="active-filters">
          <span>Filter: <b>{statusFilter}</b></span>
          <button type="button" className="btn btn-outline btn-sm" onClick={() => setStatusFilter('all')}>Clear filter</button>
        </div>
      )}
      <section className="panel data-panel">
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                {kind === 'loading' && <><th>SLIP</th><th>DATE</th><th>PARTY</th><th>VEHICLE</th><th>STATUS</th><th></th></>}
                {kind === 'quotation' && <><th>QUOTE</th><th>CUSTOMER</th><th>ROUTE</th><th>FREIGHT</th><th>STATUS</th><th></th></>}
                {kind === 'hiring' && <><th>NOTE</th><th>SUPPLIER</th><th>VEHICLE</th><th>FREIGHT</th><th>BALANCE</th><th></th></>}
                {kind === 'memo' && <><th>MEMO</th><th>LR</th><th>FORWARDER</th><th>AMOUNT</th><th>STATUS</th><th></th></>}
                {kind === 'pod' && <><th>POD</th><th>TRIP/LR</th><th>RECEIVER</th><th>DATE</th><th>STATUS</th><th></th></>}
                {kind === 'expense' && <><th>VOUCHER</th><th>CATEGORY</th><th>PAYEE</th><th>AMOUNT</th><th>DATE</th><th></th></>}
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={String(r.id)}>
                  {kind === 'loading' && <><td className="id-cell">{String(r.slipNumber)}</td><td>{String(r.slipDate ?? '—')}</td><td>{String(r.party ?? '—')}</td><td>{String(r.vehicleNumber)}</td><td><span className={`status ${statusTone(r.status)}`}>{String(r.status)}</span></td></>}
                  {kind === 'quotation' && <><td className="id-cell">{String(r.quoteNumber)}</td><td>{String(r.customer)}</td><td>{String(r.route)}</td><td className="amount">{formatInr(Number(r.freightAmount))}</td><td><span className={`status ${statusTone(r.status)}`}>{String(r.status)}</span></td></>}
                  {kind === 'hiring' && <><td className="id-cell">{String(r.hiringNumber)}</td><td>{String(r.transporter)}</td><td>{String(r.vehicleNumber)}</td><td className="amount">{formatInr(Number(r.freightAmount))}</td><td className="amount">{formatInr(Number(r.balanceAmount))}</td></>}
                  {kind === 'memo' && <><td className="id-cell">{String(r.memoNumber)}</td><td>{String(r.lrNumber)}</td><td>{String(r.forwarder)}</td><td className="amount">{formatInr(Number(r.amount))}</td><td><span className={`status ${statusTone(r.status)}`}>{String(r.status)}</span></td></>}
                  {kind === 'pod' && <><td className="id-cell">{String(r.podNumber)}</td><td>{String(r.tripRef || r.lrNumber || '—')}</td><td>{String(r.receiver)}</td><td>{String(r.deliveryDate)}</td><td><span className={`status ${statusTone(r.verification)}`}>{String(r.verification)}</span></td></>}
                  {kind === 'expense' && <><td className="id-cell">{String(r.voucherNumber)}</td><td>{String(r.category)}</td><td>{String(r.payee)}</td><td className="amount">{formatInr(Number(r.amount))}</td><td>{String(r.expenseDate)}</td></>}
                  <td><button className="btn btn-outline btn-sm" onClick={() => setView(r)}>View / Print</button></td>
                </tr>
              ))}
            </tbody>
          </table>
          {rows.length === 0 && <div className="empty-state">No records yet. Create your first document.</div>}
        </div>
      </section>

      {open && (
        <div className="modal-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) setOpen(false) }}>
          <div className="modal modal-wide">
            <div className="modal-head"><div><h2>{info.createLabel}</h2><p>Saved locally in this browser demo workspace.</p></div><button className="icon-btn" onClick={() => setOpen(false)}><X /></button></div>
            <div className="modal-body-pad">
              <div className="form-grid">
                {fieldDefs.map(([id, label, type]) => (
                  <label key={id} className={id === 'remarks' ? 'full' : ''}>
                    {label}
                    {type.startsWith('select:') ? (
                      <select value={form[id] ?? ''} onChange={(e) => setForm({ ...form, [id]: e.target.value })}>
                        {type.slice(7).split('|').map((opt) => <option key={opt}>{opt}</option>)}
                      </select>
                    ) : type === 'number' ? (
                      <NumericInput mode="decimal" value={form[id] ?? ''} onChange={(next) => setForm({ ...form, [id]: next })} placeholder="0" />
                    ) : (
                      <input type={type === 'date' ? 'date' : 'text'} value={form[id] ?? ''} onChange={(e) => setForm({ ...form, [id]: e.target.value })} />
                    )}
                  </label>
                ))}
              </div>
            </div>
            <div className="modal-foot">
              <button className="btn btn-outline" onClick={() => setOpen(false)}>Cancel</button>
              <button className="btn btn-primary" disabled={saving} onClick={() => void onSave()}>{saving ? 'Saving…' : 'Save document'}</button>
            </div>
          </div>
        </div>
      )}

      {view && letterhead && (
        <div className="modal-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) setView(null) }}>
          <div className="modal modal-wide print-modal">
            <div className="modal-head no-print"><div><h2>{info.title} document</h2></div><button className="icon-btn" onClick={() => setView(null)}><X /></button></div>
            <div className="modal-body-pad">
              <div className="lrpaper print-sheet">
                <div className="lr-top">
                  <div className="lr-brand-block">
                    {letterhead.logoUrl && <img className="lr-logo" src={letterhead.logoUrl} alt="" />}
                    <div><div className="lr-company">{letterhead.name}</div><div>{letterhead.address || '—'}</div></div>
                  </div>
                  <div className="lr-title"><strong>{info.title.toUpperCase()}</strong><span>TransWeb document</span></div>
                </div>
                <div className="lr-grid">
                  {Object.entries(view).filter(([k]) => !['id', 'companyId', 'createdAt', 'updatedAt'].includes(k)).slice(0, 12).map(([k, v]) => (
                    <div key={k}><b>{k}</b><span>{String(v ?? '—')}</span></div>
                  ))}
                </div>
                <div className="lr-declaration">{letterhead.letterheadNote || 'Generated in TransWeb.'}</div>
                <div className="lr-sign"><div>Prepared by</div><div>Checked by</div><div>Authorised</div></div>
              </div>
            </div>
            <div className="modal-foot no-print">
              <button className="btn btn-outline" onClick={() => setView(null)}>Close</button>
              <button className="btn btn-primary" onClick={() => window.print()}><Printer size={16} /> Print / Save PDF</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
