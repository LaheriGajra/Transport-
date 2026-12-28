import { useEffect, useMemo, useState } from 'react'
import { Download, Plus, Printer, Search, Share2, X } from 'lucide-react'
import { createModuleRecord, fetchLetterhead, fetchModule } from '../api'
import { exportCsv } from '../lib/exportCsv'
import { formatInr } from '../lib/format'
import type { Letterhead } from '../types/documents'
import type { RecordItem } from '../types'

function parseAmt(v: string | undefined): number {
  return Number(String(v || '0').replace(/[^\d.]/g, '')) || 0
}

export default function LedgersPage() {
  const [rows, setRows] = useState<RecordItem[]>([])
  const [letterhead, setLetterhead] = useState<Letterhead | null>(null)
  const [partyFilter, setPartyFilter] = useState('ALL')
  const [query, setQuery] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [form, setForm] = useState({ date: new Date().toISOString().slice(0, 10), party: '', reference: '', debit: '', credit: '' })

  const load = async () => {
    try {
      const [ldg, lh] = await Promise.all([fetchModule('ledgers'), fetchLetterhead()])
      setRows(ldg)
      setLetterhead(lh)
    } catch { /* ignore */ }
  }

  useEffect(() => { void load() }, [])

  const parties = useMemo(() => {
    return [...new Set(rows.map((r) => r['1']).filter(Boolean))].sort()
  }, [rows])

  const filtered = useMemo(() => {
    const q = query.toLowerCase()
    return rows.filter((r) => {
      if (partyFilter !== 'ALL' && r['1'] !== partyFilter) return false
      return Object.values(r).join(' ').toLowerCase().includes(q)
    })
  }, [rows, partyFilter, query])

  const totals = useMemo(() => {
    const debit = filtered.reduce((s, r) => s + parseAmt(r['3']), 0)
    const credit = filtered.reduce((s, r) => s + parseAmt(r['4']), 0)
    const closing = debit - credit
    return { debit, credit, closing }
  }, [filtered])

  const saveEntry = async (e: React.FormEvent) => {
    e.preventDefault()
    const dr = Number(form.debit || 0)
    const cr = Number(form.credit || 0)
    const bal = dr - cr
    await createModuleRecord('ledgers', [
      form.date,
      form.party,
      form.reference || 'JV',
      dr ? `₹${dr.toLocaleString('en-IN')}` : '₹0',
      cr ? `₹${cr.toLocaleString('en-IN')}` : '₹0',
      bal === 0 ? 'Settled' : bal > 0 ? `₹${bal.toLocaleString('en-IN')} Dr` : `₹${Math.abs(bal).toLocaleString('en-IN')} Cr`
    ])
    setModalOpen(false)
    setForm({ date: new Date().toISOString().slice(0, 10), party: '', reference: '', debit: '', credit: '' })
    await load()
  }

  const shareStatement = () => {
    const name = partyFilter === 'ALL' ? 'All Parties' : partyFilter
    const balLabel = totals.closing === 0 ? 'Settled (₹0)' : totals.closing > 0 ? `${formatInr(totals.closing)} Dr (Receivable)` : `${formatInr(Math.abs(totals.closing))} Cr (Payable)`
    const msg =
      `*ACCOUNT STATEMENT (KHATA)*\n${letterhead?.name || 'One Vision Transport'}\n` +
      `Party: *${name}*\nTotal Debit: ${formatInr(totals.debit)}\nTotal Credit: ${formatInr(totals.credit)}\n` +
      `*Closing Balance: ${balLabel}*`
    window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, '_blank', 'noopener,noreferrer')
  }

  return (
    <div className="page-stack">
      <div className="page-heading no-print">
        <div>
          <div className="eyebrow">PARTY-WISE KHATA &amp; ACCOUNT STATEMENTS</div>
          <h1>Ledgers (Khata)</h1>
          <p>Auto-posted from GST Invoices, Payment Receipts &amp; Paid Advice. Filter any party to share instant balance statements.</p>
        </div>
        <div className="heading-actions">
          <button type="button" className="btn btn-outline" onClick={shareStatement}><Share2 size={14} /> WhatsApp Statement</button>
          <button type="button" className="btn btn-outline" onClick={() => window.print()}><Printer size={14} /> Print Statement</button>
          <button
            type="button"
            className="btn btn-outline"
            onClick={() => exportCsv('party-ledger.csv', ['Date', 'Party', 'Reference', 'Debit', 'Credit', 'Note'], filtered.map((r) => [r['0'] || '', r['1'] || '', r['2'] || '', r['3'] || '', r['4'] || '', r['5'] || '']))}
          >
            <Download size={14} /> Export
          </button>
          <button type="button" className="btn btn-primary" onClick={() => setModalOpen(true)}><Plus size={15} /> Add Entry</button>
        </div>
      </div>

      <div className="stats-grid">
        <div className="stat-card"><span>Statement Party</span><strong style={{ fontSize: 18 }}>{partyFilter === 'ALL' ? 'All Parties' : partyFilter}</strong><small className="muted">{filtered.length} entries</small></div>
        <div className="stat-card"><span>Total Debit (Dr)</span><strong>{formatInr(totals.debit)}</strong><small className="muted">Billed / Paid out</small></div>
        <div className="stat-card"><span>Total Credit (Cr)</span><strong style={{ color: '#059669' }}>{formatInr(totals.credit)}</strong><small className="positive">Received / Payable</small></div>
        <div className="stat-card">
          <span>Closing Balance</span>
          <strong style={{ color: totals.closing > 0 ? '#d97706' : totals.closing < 0 ? '#0284c7' : '#059669' }}>
            {totals.closing === 0 ? '₹0' : formatInr(Math.abs(totals.closing))}
          </strong>
          <small className="muted">{totals.closing === 0 ? 'Account settled' : totals.closing > 0 ? 'Dr (Receivable)' : 'Cr (Payable)'}</small>
        </div>
      </div>

      <div className="toolbar no-print">
        <select value={partyFilter} onChange={(e) => setPartyFilter(e.target.value)} style={{ height: 38, borderRadius: 8, border: '1px solid var(--tw-border-strong)', padding: '0 10px', background: '#fff', fontSize: 13, fontWeight: 600 }}>
          <option value="ALL">All Parties ({parties.length})</option>
          {parties.map((p) => <option key={p} value={p}>{p}</option>)}
        </select>
        <div className="search-box"><Search size={16} /><input placeholder="Search reference, party, date…" value={query} onChange={(e) => setQuery(e.target.value)} /></div>
        <span className="record-count">{filtered.length} entries</span>
      </div>

      <section className="panel data-panel print-sheet">
        <div className="table-wrap">
          <table>
            <thead><tr><th>DATE</th><th>PARTY</th><th>REFERENCE</th><th>DEBIT (DR)</th><th>CREDIT (CR)</th><th>BALANCE / STATUS</th></tr></thead>
            <tbody>
              {filtered.map((r) => (
                <tr key={r.id}>
                  <td>{r['0'] || '—'}</td>
                  <td><b>{r['1'] || '—'}</b><small className="sub-cell">{r.id}</small></td>
                  <td className="id-cell">{r['2'] || '—'}</td>
                  <td className="amount">{r['3'] || '₹0'}</td>
                  <td className="amount" style={{ color: '#059669' }}>{r['4'] || '₹0'}</td>
                  <td><span className={`status ${String(r['5']).toLowerCase().includes('settled') || String(r['5']).toLowerCase().includes('paid') ? 'delivered' : 'pending'}`}>{r['5'] || '—'}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
          {!filtered.length && <div className="empty-state">No ledger entries yet.</div>}
        </div>
      </section>

      {modalOpen && (
        <div className="modal-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) setModalOpen(false) }}>
          <div className="modal">
            <div className="modal-head"><div><h2>Add Ledger / Opening Balance Entry</h2><p>Record manual journal adjustment or opening balance.</p></div><button type="button" className="icon-btn" onClick={() => setModalOpen(false)}><X /></button></div>
            <form onSubmit={(e) => void saveEntry(e)}>
              <div className="form-grid">
                <label>Date<input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} /></label>
                <label>Party Name *<input required list="ldg-parties" value={form.party} onChange={(e) => setForm({ ...form, party: e.target.value })} /><datalist id="ldg-parties">{parties.map((p) => <option key={p} value={p} />)}</datalist></label>
                <label>Reference / Voucher<input value={form.reference} placeholder="INV / RC / OB" onChange={(e) => setForm({ ...form, reference: e.target.value })} /></label>
                <label>Debit Amount (Dr ₹)<input type="number" value={form.debit} onChange={(e) => setForm({ ...form, debit: e.target.value })} /></label>
                <label>Credit Amount (Cr ₹)<input type="number" value={form.credit} onChange={(e) => setForm({ ...form, credit: e.target.value })} /></label>
              </div>
              <div className="modal-foot">
                <button type="button" className="btn btn-outline" onClick={() => setModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Post Entry</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
