import { useEffect, useState } from 'react'
import { Download } from 'lucide-react'
import { fetchReportSummary } from '../api'
import { downloadCsv, formatInr } from '../lib/format'
import type { ReportSummary } from '../types/documents'

export default function ReportsPage() {
  const [data, setData] = useState<ReportSummary | null>(null)
  const [error, setError] = useState('')
  const [tab, setTab] = useState<'lr' | 'invoice' | 'loading' | 'gst'>('lr')

  useEffect(() => {
    void (async () => {
      try {
        setData(await fetchReportSummary())
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load reports')
      }
    })()
  }, [])

  const exportCurrent = () => {
    if (!data) return
    if (tab === 'lr') {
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
        ['Payouts', String(data.stats.paidTotal)]
      ])
    }
  }

  if (!data && !error) return <div className="page-stack"><div className="panel loading-panel">Loading reports…</div></div>

  return (
    <div className="page-stack">
      <div className="page-heading">
        <div>
          <div className="eyebrow">REPORTS & ANALYTICS</div>
          <h1>Operational reports</h1>
          <p>Download LR, invoice, loading slip and GST summary exports.</p>
        </div>
        <button className="btn btn-primary" onClick={exportCurrent}><Download size={16} /> Export CSV</button>
      </div>
      {error && <div className="api-error">{error}</div>}
      {data && (
        <>
          <div className="stats-grid">
            <div className="stat-card"><span>Lorry receipts</span><strong>{data.stats.lrCount}</strong><small className="muted">{formatInr(data.stats.freightTotal)}</small></div>
            <div className="stat-card"><span>Invoices</span><strong>{data.stats.invoiceCount}</strong><small className="positive">{formatInr(data.stats.invoiceTotal)}</small></div>
            <div className="stat-card"><span>Tax total</span><strong>{formatInr(data.stats.taxTotal)}</strong><small className="muted">GST summary</small></div>
            <div className="stat-card"><span>Loading slips</span><strong>{data.stats.loadingCount}</strong><small className="muted">Gate entries</small></div>
          </div>
          <div className="copy-tabs">
            <button type="button" className={tab === 'lr' ? 'active' : ''} onClick={() => setTab('lr')}>LR register</button>
            <button type="button" className={tab === 'invoice' ? 'active' : ''} onClick={() => setTab('invoice')}>Invoices</button>
            <button type="button" className={tab === 'loading' ? 'active' : ''} onClick={() => setTab('loading')}>Loading slips</button>
            <button type="button" className={tab === 'gst' ? 'active' : ''} onClick={() => setTab('gst')}>GST summary</button>
          </div>
          <section className="panel data-panel">
            <div className="table-wrap">
              {tab === 'lr' && (
                <table>
                  <thead><tr><th>LR</th><th>DATE</th><th>CONSIGNOR</th><th>ROUTE</th><th>TRUCK</th><th>FREIGHT</th><th>STATUS</th></tr></thead>
                  <tbody>{data.bilties.map((b) => <tr key={b.lrNumber}><td className="id-cell">{b.lrNumber}</td><td>{b.date}</td><td>{b.consignor}</td><td>{b.route}</td><td>{b.truck}</td><td className="amount">{formatInr(b.freight)}</td><td>{b.status}{b.billed ? ' · Billed' : ''}</td></tr>)}</tbody>
                </table>
              )}
              {tab === 'invoice' && (
                <table>
                  <thead><tr><th>INVOICE</th><th>DATE</th><th>CUSTOMER</th><th>TOTAL</th><th>TAX</th><th>RECEIVED</th><th>STATUS</th></tr></thead>
                  <tbody>{data.invoices.map((i) => <tr key={i.invoiceNumber}><td className="id-cell">{i.invoiceNumber}</td><td>{i.date}</td><td>{i.customer}</td><td className="amount">{formatInr(i.total)}</td><td>{formatInr(i.tax)}</td><td>{formatInr(i.received)}</td><td>{i.status}</td></tr>)}</tbody>
                </table>
              )}
              {tab === 'loading' && (
                <table>
                  <thead><tr><th>SLIP</th><th>DATE</th><th>PARTY</th><th>VEHICLE</th><th>STATUS</th></tr></thead>
                  <tbody>{data.loadingSlips.map((l) => <tr key={l.slipNumber}><td className="id-cell">{l.slipNumber}</td><td>{l.date}</td><td>{l.party}</td><td>{l.vehicle}</td><td>{l.status}</td></tr>)}</tbody>
                </table>
              )}
              {tab === 'gst' && (
                <div className="settings-card" style={{ border: 0, boxShadow: 'none' }}>
                  <div className="statline"><span>Invoice total</span><b>{formatInr(data.stats.invoiceTotal)}</b></div>
                  <div className="statline"><span>Tax total</span><b>{formatInr(data.stats.taxTotal)}</b></div>
                  <div className="statline"><span>LR freight total</span><b>{formatInr(data.stats.freightTotal)}</b></div>
                  <div className="statline"><span>Collections</span><b>{formatInr(data.stats.receivedTotal)}</b></div>
                  <div className="statline"><span>Transporter payouts</span><b>{formatInr(data.stats.paidTotal)}</b></div>
                  <div className="statline"><span>Expenses</span><b>{formatInr(data.stats.expenseTotal)}</b></div>
                </div>
              )}
            </div>
          </section>
        </>
      )}
    </div>
  )
}
