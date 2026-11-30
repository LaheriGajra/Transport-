import { useEffect, useState } from 'react'
import { Plus, Search } from 'lucide-react'
import { createAttendance, fetchAttendance } from '../api'
import NumericInput from '../components/NumericInput'
import { formatInr } from '../lib/format'
import type { Attendance } from '../types/documents'

export default function AttendancePage() {
  const [items, setItems] = useState<Attendance[]>([])
  const [query, setQuery] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState({
    attendanceDate: new Date().toISOString().slice(0, 10),
    driverName: '',
    vehicleNumber: '',
    status: 'Present',
    dailyRate: '1200',
    remarks: ''
  })

  const load = async () => {
    try {
      setItems(await fetchAttendance())
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load attendance')
    }
  }

  useEffect(() => { void load() }, [])

  const rows = items.filter((a) => Object.values(a).join(' ').toLowerCase().includes(query.toLowerCase()))

  const onSave = async () => {
    if (!form.driverName.trim()) {
      setError('Driver name is required')
      return
    }
    setSaving(true)
    setError('')
    try {
      const created = await createAttendance({
        ...form,
        dailyRate: Number(form.dailyRate || 0)
      })
      setItems((old) => [created, ...old])
      setForm((f) => ({ ...f, driverName: '', vehicleNumber: '', remarks: '' }))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save attendance')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="page-stack">
      <div className="page-heading">
        <div>
          <div className="eyebrow">PEOPLE OPERATIONS</div>
          <h1>Driver attendance</h1>
          <p>Mark attendance and track daily rates for driver settlements.</p>
        </div>
      </div>
      {error && <div className="api-error">{error}</div>}
      <section className="panel settings-card">
        <h2>Mark attendance</h2>
        <div className="form-grid">
          <label>Date<input type="date" value={form.attendanceDate} onChange={(e) => setForm({ ...form, attendanceDate: e.target.value })} /></label>
          <label>Driver name *<input value={form.driverName} onChange={(e) => setForm({ ...form, driverName: e.target.value })} /></label>
          <label>Vehicle<input value={form.vehicleNumber} onChange={(e) => setForm({ ...form, vehicleNumber: e.target.value })} /></label>
          <label>Status<select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
            <option>Present</option><option>Absent</option><option>Half day</option><option>Leave</option>
          </select></label>
          <label>Daily rate (₹)<NumericInput mode="decimal" value={form.dailyRate} onChange={(dailyRate) => setForm({ ...form, dailyRate })} placeholder="0" /></label>
          <label>Remarks<input value={form.remarks} onChange={(e) => setForm({ ...form, remarks: e.target.value })} /></label>
        </div>
        <button className="btn btn-primary" style={{ marginTop: 16 }} disabled={saving} onClick={() => void onSave()}>
          <Plus size={16} /> {saving ? 'Saving…' : 'Save attendance'}
        </button>
      </section>
      <div className="toolbar">
        <div className="search-box"><Search size={16} /><input placeholder="Search driver…" value={query} onChange={(e) => setQuery(e.target.value)} /></div>
        <span className="record-count">{rows.length} records</span>
      </div>
      <section className="panel data-panel">
        <div className="table-wrap">
          <table>
            <thead><tr><th>DATE</th><th>DRIVER</th><th>VEHICLE</th><th>STATUS</th><th>DAILY RATE</th><th>REMARKS</th></tr></thead>
            <tbody>
              {rows.map((a) => (
                <tr key={a.id}>
                  <td>{a.attendanceDate}</td>
                  <td><b>{a.driverName}</b><small className="sub-cell">{a.recordNumber}</small></td>
                  <td>{a.vehicleNumber || '—'}</td>
                  <td><span className={`status ${a.status.toLowerCase().replaceAll(' ', '-')}`}>{a.status}</span></td>
                  <td className="amount">{formatInr(a.dailyRate)}</td>
                  <td>{a.remarks || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {rows.length === 0 && <div className="empty-state">No attendance marked yet.</div>}
        </div>
      </section>
    </div>
  )
}
