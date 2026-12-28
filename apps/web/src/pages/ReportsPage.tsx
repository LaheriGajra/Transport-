import { useEffect, useMemo, useState } from 'react'
import { Download, TrendingUp } from 'lucide-react'
import { fetchOpsDocs, fetchReportSummary } from '../api'
import { downloadCsv, formatInr } from '../lib/format'
import type { ReportSummary } from '../types/documents'

export default function ReportsPage() {
  const [data, setData] = useState<ReportSummary | null>(null)
  const [hiringDocs, setHiringDocs] = useState<Record<string, unknown>[]>([])
  const [expenseDocs, setExpenseDocs] = useState<Record<string, unknown>[]>([])
  const [error, setError] = useState('')
  const [tab, setTab] = useState<'pnl' | 'lr' | 'invoice' | 'loading' | 'gst'>('pnl')

  useEffect(() => {
    void (async () => {
      try {
        const [summary, hiring, expenses] = await Promise.all([
          fetchReportSummary(),
          fetchOpsDocs('hiring'),
          fetchOpsDocs('expense')
        ])
        setData(summary)
        setHiringDocs(hiring)
        setExpenseDocs(expenses)
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load reports')
      }
    })()
  }, [])

  const hiringTotal = useMemo(
    () => hiringDocs.reduce((s, h) => s + Number(h.freightAmount || 0), 0),
    [hiringDocs]
  )
  const expenseTotal = useMemo(
    () => expenseDocs.reduce((s, e) => s + Number(e.amount || 0), 0),
    [expenseDocs]
  )
  const netProfit = useMemo(() => {
    if (!data) return 0
    return data.stats.freightTotal - hiringTotal - expenseTotal
  }, [data, hiringTotal, expenseTotal])
  const marginPct = useMemo(() => {
    if (!data || data.stats.freightTotal <= 0) return 0
    return Math.round((netProfit / data.stats.freightTotal) * 100)
  }, [data, netProfit])

  const exportCurrent = () => {
    if (!data) return
    if (tab === 'pnl') {
      downloadCsv('trip-profit-loss.csv', [
        ['Metric', 'Amount (INR)'],
        ['Total LR Freight Revenue', String(data.stats.freightTotal)],
        ['Truck Hiring Cost', String(hiringTotal)],
        ['Trip Expenses (Diesel/Toll/Bhatta)', String(expenseTotal)],
        ['Net Operating Profit', String(netProfit)],
        ['Profit Margin (%)', `${marginPct}%`]
      ])
    } else if (tab === 'lr') {
      downloadCsv('lr-register.csv', [
        ['LR Number', 'Date', 'Consignor', 'Route', 'Truck', 'Freight', 'Status', 'Billed'],
        ...data.bilties.map((b) => [b.lrNumber, b.date ?? '', b.consignor, b.route, b.truck ?? '', String(b.freight), b.status, b.billed ? 'Yes' : 'No'])
      ])
    } else if (tab === 'invoice') {
      downloadCsv('invoice-register.csv', [
        ['Invoice', 'Date', 'Customer', 'Total', 'Tax', 'Received', 'Status'],
        ...data.invoices.map((i) => [i.invoiceNumber, i.date, i.customer, String(i.total), String(i.tax), String(i.received), i.status])
      ])
    } else if (tab === 'loading') {
      downloadCsv('loading-slips.csv', [
        ['Slip', 'Date', 'Party', 'Vehicle', 'Status'],
        ...data.loadingSlips.map((l) => [l.slipNumber, l.date ?? '', l.party ?? '', l.vehicle, l.status])
      ])
    } else {
      downloadCsv('gst-summary.csv', [
        ['Metric', 'Value'],
        ['Invoice count', String(data.stats.invoiceCount)],
        ['Invoice total', String(data.stats.invoiceTotal)],
        ['Tax total', String(data.stats.taxTotal)],
        ['Freight total (LR)', String(data.stats.freightTotal)],
        ['Collections', String(data.stats.receivedTotal)],
        ['Payouts', String(data.stats.paidTotal)],
        ['Expenses', String(data.stats.expenseTotal)]
      ])
    }
  }

  if (!data && !error) return <div className="page-stack"><div className="panel loading-panel">Loading reports…</div></div>

  return (
    <div className="page-stack">
      <div className="page-heading">
        <div>
          <div className="eyebrow">REPORTS, GST & PROFITABILITY</div>
          <h1>Operational Reports & Trip P&amp;L</h1>
          <p>Live profit calculation, GST registers, unbilled freight, and one-click CSV exports.</p>
        </div>
        <div className="heading-actions">
          <button
            type="button"
            className="btn btn-outline"
            onClick={() => {
              if (!data) return
              downloadCsv('tally-prime-vouchers.csv', [
                ['Voucher Date', 'Voucher Type', 'Voucher No', 'Party Ledger', 'Dr Ledger', 'Cr Ledger', 'Amount', 'Tax', 'Narration'],
                ...data.invoices.map((i) => [i.date, 'Sales (GTA)', i.invoiceNumber, i.customer, i.customer, 'Freight Revenue', String(i.total), String(i.tax), `GST Freight Invoice ${i.invoiceNumber}`]),
                ...expenseDocs.map((e) => [String(e.expenseDate || ''), 'Payment / Expense', String(e.voucherNumber || e.id), String(e.payee || ''), String(e.category || 'Trip Expense'), String(e.paymentMode || 'Cash'), String(e.amount || 0), '0', String(e.remarks || '')])
              ])
            }}
          >
            <Download size={15} /> Tally / CA Export
          </button>
          <button className="btn btn-primary" onClick={exportCurrent}><Download size={16} /> Export CSV</button>
        </div>
      </div>
      {error && <div className="api-error">{error}</div>}
      {data && (
        <>
          <div className="stats-grid">
            <div className="stat-card"><span>Gross LR Freight</span><strong>{formatInr(data.stats.freightTotal)}</strong><small className="muted">{data.stats.lrCount} lorry receipts</small></div>
            <div className="stat-card"><span>Total Trip Costs</span><strong>{formatInr(hiringTotal + expenseTotal)}</strong><small className="muted">Hiring + diesel/toll/bhatta</small></div>
            <div className="stat-card"><span>Net Profit</span><strong style={{ color: netProfit >= 0 ? '#059669' : '#dc2626' }}>{formatInr(netProfit)}</strong><small className="positive"><TrendingUp size={12} style={{ verticalAlign: 'middle' }} /> {marginPct}% net margin</small></div>
            <div className="stat-card"><span>Collections</span><strong>{formatInr(data.stats.receivedTotal)}</strong><small className="muted">GST tax: {formatInr(data.stats.taxTotal)}</small></div>
          </div>
          <div className="copy-tabs">
            <button type="button" className={tab === 'pnl' ? 'active' : ''} onClick={() => setTab('pnl')}>Profit &amp; Loss</button>
            <button type="button" className={tab === 'lr' ? 'active' : ''} onClick={() => setTab('lr')}>LR register</button>
            <button type="button" className={tab === 'invoice' ? 'active' : ''} onClick={() => setTab('invoice')}>Invoices</button>
            <button type="button" className={tab === 'loading' ? 'active' : ''} onClick={() => setTab('loading')}>Loading slips</button>
            <button type="button" className={tab === 'gst' ? 'active' : ''} onClick={() => setTab('gst')}>GST summary</button>
          </div>
          <section className="panel data-panel">
            <div className="table-wrap">
              {tab === 'pnl' && (
                <div className="settings-card" style={{ border: 0, boxShadow: 'none' }}>
                  <h2 style={{ marginBottom: 14 }}>Real-Time Business Profit &amp; Loss Breakdown</h2>
                  <div className="statline"><span>Gross Freight Revenue (All LRs)</span><b className="amount">{formatInr(data.stats.freightTotal)}</b></div>
                  <div className="statline"><span>Less: Third-Party Truck Hiring Notes ({hiringDocs.length})</span><b style={{ color: '#dc2626' }}>− {formatInr(hiringTotal)}</b></div>
                  <div className="statline"><span>Less: Trip &amp; Highway Expenses ({expenseDocs.length} vouchers)</span><b style={{ color: '#dc2626' }}>− {formatInr(expenseTotal)}</b></div>
                  <div className="statline" style={{ borderTop: '2px solid #e2e8f0', paddingTop: 14, marginTop: 8 }}>
                    <span style={{ fontWeight: 700, color: '#0f172a' }}>Net Operating Profit ({marginPct}% Margin)</span>
                    <b style={{ fontSize: 18, color: netProfit >= 0 ? '#059669' : '#dc2626' }}>{formatInr(netProfit)}</b>
                  </div>
                  <div className="demo-note" style={{ marginTop: 18 }}>
                    <span><b>Why this matters:</b> Most transport apps only show total billed freight. Tracking Hiring Notes + Diesel/Toll/Bhatta against LR Freight reveals which routes actually make money.</span>
                  </div>
                </div>
              )}
              {tab === 'lr' && (
                <table>
                  <thead><tr><th>LR</th><th>DATE</th><th>CONSIGNOR</th><th>ROUTE</th><th>TRUCK</th><th>FREIGHT</th><th>STATUS</th></tr></thead>
                  <tbody>{data.bilties.map((b) => <tr key={b.lrNumber}><td className="id-cell">{b.lrNumber}</td><td>{b.date}</td><td>{b.consignor}</td><td>{b.route}</td><td>{b.truck}</td><td className="amount">{formatInr(b.freight)}</td><td><span className={`status ${b.billed ? 'delivered' : b.status.toLowerCase().replaceAll(' ', '-')}`}>{b.status}{b.billed ? ' · Billed' : ' · Unbilled'}</span></td></tr>)}</tbody>
                </table>
              )}
              {tab === 'invoice' && (
                <table>
                  <thead><tr><th>INVOICE</th><th>DATE</th><th>CUSTOMER</th><th>TOTAL</th><th>TAX</th><th>RECEIVED</th><th>STATUS</th></tr></thead>
                  <tbody>{data.invoices.map((i) => <tr key={i.invoiceNumber}><td className="id-cell">{i.invoiceNumber}</td><td>{i.date}</td><td>{i.customer}</td><td className="amount">{formatInr(i.total)}</td><td>{formatInr(i.tax)}</td><td>{formatInr(i.received)}</td><td><span className={`status ${i.status.toLowerCase().replaceAll(' ', '-')}`}>{i.status}</span></td></tr>)}</tbody>
                </table>
              )}
              {tab === 'loading' && (
                <table>
                  <thead><tr><th>SLIP</th><th>DATE</th><th>PARTY</th><th>VEHICLE</th><th>STATUS</th></tr></thead>
                  <tbody>{data.loadingSlips.map((l) => <tr key={l.slipNumber}><td className="id-cell">{l.slipNumber}</td><td>{l.date}</td><td>{l.party}</td><td>{l.vehicle}</td><td><span className={`status ${l.status.toLowerCase()}`}>{l.status}</span></td></tr>)}</tbody>
                </table>
              )}
              {tab === 'gst' && (
                <div className="settings-card" style={{ border: 0, boxShadow: 'none' }}>
                  <div className="statline"><span>Total Invoices Issued</span><b>{data.stats.invoiceCount}</b></div>
                  <div className="statline"><span>Invoice Gross Total</span><b>{formatInr(data.stats.invoiceTotal)}</b></div>
                  <div className="statline"><span>GST Charged (Forward Charge Tax)</span><b>{formatInr(data.stats.taxTotal)}</b></div>
                  <div className="statline"><span>LR Freight Total (All Consignments)</span><b>{formatInr(data.stats.freightTotal)}</b></div>
                  <div className="statline"><span>Customer Collections Received</span><b>{formatInr(data.stats.receivedTotal)}</b></div>
                  <div className="statline"><span>Transporter Payouts Made</span><b>{formatInr(data.stats.paidTotal)}</b></div>
                  <div className="statline"><span>Trip Expenses Recorded</span><b>{formatInr(data.stats.expenseTotal)}</b></div>
                </div>
              )}
            </div>
          </section>
        </>
      )}
    </div>
  )
}
