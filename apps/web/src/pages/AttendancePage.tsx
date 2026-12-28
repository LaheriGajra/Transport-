import { useMemo, useState } from 'react'
import { CheckCircle2, Download, Plus, Search, Share2 } from 'lucide-react'
import { exportCsv } from '../lib/exportCsv'
import { formatInr } from '../lib/format'

type AttStatus = 'Present' | 'Half day' | 'Absent' | 'Leave' | 'On Trip'

type AttRow = {
  id: string
  date: string
  driverName: string
  vehicleNumber: string
  status: AttStatus
  dailyWage: number
  bhatta: number
  advance: number
  remarks: string
}

const KEY = 'transportos-demo:attendance-v2'
const dAgo = (d: number) => { const x = new Date(); x.setDate(x.getDate() - d); return x.toISOString().slice(0, 10) }

const SEEDED: AttRow[] = [
  { id: 'A1', date: dAgo(0), driverName: 'Ramesh Patel', vehicleNumber: 'GJ-01-AQ-4821', status: 'On Trip', dailyWage: 1200, bhatta: 500, advance: 500, remarks: 'Ahmedabad → Mumbai NH-48' },
  { id: 'A2', date: dAgo(0), driverName: 'Mahesh Yadav', vehicleNumber: 'GJ-05-BX-1189', status: 'Present', dailyWage: 1100, bhatta: 400, advance: 0, remarks: 'Loading at Surat' },
  { id: 'A3', date: dAgo(0), driverName: 'Vikram Singh', vehicleNumber: 'RJ-14-CD-7724', status: 'Half day', dailyWage: 600, bhatta: 200, advance: 0, remarks: 'Post-delivery rest' },
  { id: 'A4', date: dAgo(1), driverName: 'Ramesh Patel', vehicleNumber: 'GJ-01-AQ-4821', status: 'Present', dailyWage: 1200, bhatta: 500, advance: 0, remarks: 'Pre-dispatch inspection' },
  { id: 'A5', date: dAgo(1), driverName: 'Sandeep Kumar', vehicleNumber: 'DL-01-HG-9034', status: 'On Trip', dailyWage: 1300, bhatta: 550, advance: 1000, remarks: 'Delhi → Mumbai run' }
]

const load = (): AttRow[] => {
  try { const raw = localStorage.getItem(KEY); return raw ? JSON.parse(raw) : SEEDED } catch { return SEEDED }
}
const save = (items: AttRow[]) => localStorage.setItem(KEY, JSON.stringify(items))

export default function AttendancePage() {
  const [rows, setRows] = useState<AttRow[]>(() => load())
  const [tab, setTab] = useState<'daily' | 'summary'>('daily')
  const [query, setQuery] = useState('')
  const [form, setForm] = useState<Omit<AttRow, 'id'>>({
    date: dAgo(0), driverName: '', vehicleNumber: '', status: 'Present', dailyWage: 1200, bhatta: 400, advance: 0, remarks: ''
  })

  const update = (next: AttRow[]) => { setRows(next); save(next) }

  const filtered = useMemo(() => {
    const q = query.toLowerCase()
    return rows.filter((r) => `${r.driverName} ${r.vehicleNumber} ${r.status} ${r.remarks}`.toLowerCase().includes(q))
  }, [rows, query])

  const summary = useMemo(() => {
    const map = new Map<string, { driver: string; vehicle: string; days: number; wage: number; bhatta: number; advance: number }>()
    rows.forEach((r) => {
      const cur = map.get(r.driverName) ?? { driver: r.driverName, vehicle: r.vehicleNumber, days: 0, wage: 0, bhatta: 0, advance: 0 }
      const weight = r.status === 'Present' || r.status === 'On Trip' ? 1 : r.status === 'Half day' ? 0.5 : 0
      cur.days += weight
      cur.wage += r.status === 'Absent' || r.status === 'Leave' ? 0 : r.dailyWage
      cur.bhatta += r.status === 'Absent' || r.status === 'Leave' ? 0 : r.bhatta
      cur.advance += r.advance
      map.set(r.driverName, cur)
    })
    return Array.from(map.values())
  }, [rows])

  const markAllPresentToday = () => {
    const today = dAgo(0)
    const drivers = [
      ['Ramesh Patel', 'GJ-01-AQ-4821', 1200, 500],
      ['Mahesh Yadav', 'GJ-05-BX-1189', 1100, 400],
      ['Vikram Singh', 'RJ-14-CD-7724', 1100, 400],
      ['Sandeep Kumar', 'DL-01-HG-9034', 1300, 550]
    ] as const
    const existing = new Set(rows.filter((r) => r.date === today).map((r) => r.driverName))
    const adds: AttRow[] = drivers
      .filter(([name]) => !existing.has(name))
      .map(([name, veh, wage, bhatta], i) => ({
        id: `A-${Date.now()}-${i}`, date: today, driverName: name, vehicleNumber: veh, status: 'Present', dailyWage: wage, bhatta, advance: 0, remarks: 'Quick bulk check-in'
      }))
    if (adds.length) update([...adds, ...rows])
  }

  const totalNetPayable = summary.reduce((s, d) => s + Math.max(0, d.wage + d.bhatta - d.advance), 0)

  const shareSlip = (d: { driver: string; days: number; wage: number; bhatta: number; advance: number }) => {
    const net = Math.max(0, d.wage + d.bhatta - d.advance)
    const msg =
      `*DRIVER SALARY & BHATTA SLIP*\n` +
      `Driver: ${d.driver}\nWorking Days: ${d.days}\n` +
      `Wages: ${formatInr(d.wage)} | Bhatta: ${formatInr(d.bhatta)}\n` +
      `Less Advance: ${formatInr(d.advance)}\n*Net Payable: ${formatInr(net)}*`
    window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, '_blank', 'noopener,noreferrer')
  }

  return (
    <div className="page-stack">
      <div className="page-heading">
        <div>
          <div className="eyebrow">DRIVER ATTENDANCE, BHATTA &amp; PAYROLL</div>
          <h1>Driver Attendance &amp; Settlements</h1>
          <p>Mark daily attendance, track trip bhatta &amp; advances, and auto-calculate net payable salary per driver.</p>
        </div>
        <div className="heading-actions">
          <button type="button" className="btn btn-outline" onClick={markAllPresentToday}>
            <CheckCircle2 size={15} /> Mark Today’s Fleet Present
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() =>
              exportCsv(
                `driver-payroll-${dAgo(0)}.csv`,
                ['Driver', 'Vehicle', 'Days', 'Wages', 'Bhatta', 'Advance', 'Net Payable'],
                summary.map((s) => [s.driver, s.vehicle, String(s.days), String(s.wage), String(s.bhatta), String(s.advance), String(Math.max(0, s.wage + s.bhatta - s.advance))])
              )
            }
          >
            <Download size={15} /> Export Payroll CSV
          </button>
        </div>
      </div>

      <div className="stats-grid">
        <div className="stat-card"><span>Active Drivers</span><strong>{summary.length}</strong><small className="muted">On payroll</small></div>
        <div className="stat-card"><span>Present / On Trip</span><strong style={{ color: '#059669' }}>{rows.filter((r) => r.date === dAgo(0) && (r.status === 'Present' || r.status === 'On Trip')).length}</strong><small className="positive">Today</small></div>
        <div className="stat-card"><span>Total Bhatta</span><strong>{formatInr(summary.reduce((s, d) => s + d.bhatta, 0))}</strong><small className="muted">Highway food allowance</small></div>
        <div className="stat-card"><span>Net Payable</span><strong>{formatInr(totalNetPayable)}</strong><small className="muted">Wages + Bhatta − Adv</small></div>
      </div>

      <section className="panel settings-card">
        <h2 style={{ marginBottom: 12 }}>Log Attendance &amp; Bhatta</h2>
        <div className="form-grid" style={{ gridTemplateColumns: 'repeat(4, minmax(0, 1fr))' }}>
          <label>Date<input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} /></label>
          <label>Driver Name *<input value={form.driverName} placeholder="Ramesh Patel" onChange={(e) => setForm({ ...form, driverName: e.target.value })} /></label>
          <label>Vehicle<input value={form.vehicleNumber} placeholder="GJ-01-AQ-4821" onChange={(e) => setForm({ ...form, vehicleNumber: e.target.value.toUpperCase() })} /></label>
          <label>Status
            <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as AttStatus })}>
              <option>Present</option><option>On Trip</option><option>Half day</option><option>Absent</option><option>Leave</option>
            </select>
          </label>
          <label>Daily Wage (₹)<input type="number" value={form.dailyWage || ''} onChange={(e) => setForm({ ...form, dailyWage: Number(e.target.value || 0) })} /></label>
          <label>Trip Bhatta (₹)<input type="number" value={form.bhatta || ''} onChange={(e) => setForm({ ...form, bhatta: Number(e.target.value || 0) })} /></label>
          <label>Advance Paid (₹)<input type="number" value={form.advance || ''} onChange={(e) => setForm({ ...form, advance: Number(e.target.value || 0) })} /></label>
          <label>Remarks<input value={form.remarks} onChange={(e) => setForm({ ...form, remarks: e.target.value })} /></label>
        </div>
        <button
          type="button"
          className="btn btn-primary"
          style={{ marginTop: 14 }}
          onClick={() => {
            if (!form.driverName.trim()) return
            update([{ id: `A-${Date.now()}`, ...form }, ...rows])
            setForm({ ...form, driverName: '', vehicleNumber: '', advance: 0, remarks: '' })
          }}
        >
          <Plus size={15} /> Save Entry
        </button>
      </section>

      <div className="toolbar">
        <div className="copy-tabs" style={{ margin: 0 }}>
          <button type="button" className={tab === 'daily' ? 'active' : ''} onClick={() => setTab('daily')}>Daily Log ({rows.length})</button>
          <button type="button" className={tab === 'summary' ? 'active' : ''} onClick={() => setTab('summary')}>Payroll Settlement Summary ({summary.length})</button>
        </div>
        <div className="search-box"><Search size={16} /><input placeholder="Search driver or truck…" value={query} onChange={(e) => setQuery(e.target.value)} /></div>
      </div>

      <section className="panel data-panel">
        <div className="table-wrap">
          {tab === 'daily' ? (
            <table>
              <thead><tr><th>DATE</th><th>DRIVER &amp; TRUCK</th><th>STATUS</th><th>WAGE</th><th>BHATTA</th><th>ADVANCE</th><th>NET DAY</th><th>REMARKS</th></tr></thead>
              <tbody>
                {filtered.map((r) => {
                  const earn = r.status === 'Absent' || r.status === 'Leave' ? 0 : r.dailyWage + r.bhatta
                  return (
                    <tr key={r.id}>
                      <td>{r.date}</td>
                      <td><b>{r.driverName}</b><small className="sub-cell">{r.vehicleNumber || '—'}</small></td>
                      <td><span className={`status ${r.status === 'Present' || r.status === 'On Trip' ? 'delivered' : r.status === 'Half day' ? 'pending' : 'delayed'}`}>{r.status}</span></td>
                      <td>{formatInr(r.dailyWage)}</td>
                      <td>{formatInr(r.bhatta)}</td>
                      <td>{r.advance ? formatInr(r.advance) : '—'}</td>
                      <td className="amount">{formatInr(Math.max(0, earn - r.advance))}</td>
                      <td>{r.remarks || '—'}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          ) : (
            <table>
              <thead><tr><th>DRIVER</th><th>VEHICLE</th><th>DAYS</th><th>TOTAL WAGES</th><th>TOTAL BHATTA</th><th>ADVANCES</th><th>NET PAYABLE</th><th></th></tr></thead>
              <tbody>
                {summary.map((s) => (
                  <tr key={s.driver}>
                    <td><b>{s.driver}</b></td>
                    <td>{s.vehicle || '—'}</td>
                    <td><b>{s.days}</b></td>
                    <td>{formatInr(s.wage)}</td>
                    <td>{formatInr(s.bhatta)}</td>
                    <td>{formatInr(s.advance)}</td>
                    <td className="amount" style={{ color: '#059669' }}>{formatInr(Math.max(0, s.wage + s.bhatta - s.advance))}</td>
                    <td><button type="button" className="btn btn-outline btn-sm" onClick={() => shareSlip(s)}><Share2 size={13} /> Slip</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </section>
    </div>
  )
}
