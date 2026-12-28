import { useMemo, useState } from 'react'
import { Building2, Download, Plus, Search, ShieldCheck, X } from 'lucide-react'
import { exportCsv } from '../lib/exportCsv'

export type BranchRecord = {
  id: string
  code: string
  name: string
  city: string
  state: string
  address: string
  manager: string
  phone: string
  gstin: string
  lrPrefix: string
  staffCount: number
  isHeadOffice: boolean
  status: 'Active' | 'Inactive'
}

const KEY = 'transportos-demo:branches-v2'

const SEEDED: BranchRecord[] = [
  {
    id: 'BR-1', code: 'AMD-HO', name: 'Ahmedabad Head Office', city: 'Ahmedabad', state: 'Gujarat',
    address: 'Plot 14, Transport Nagar, Aslali, NH-48', manager: 'Demo Administrator', phone: '9876543210',
    gstin: '24AAACA1234A1Z5', lrPrefix: 'AMD/26-27/', staffCount: 6, isHeadOffice: true, status: 'Active'
  },
  {
    id: 'BR-2', code: 'MUM-02', name: 'JNPT Port Desk', city: 'Navi Mumbai', state: 'Maharashtra',
    address: 'Sector 18, Kalamboli Steel & Freight Market', manager: 'Suresh Nair', phone: '9820112299',
    gstin: '27AAACA1234A1Z9', lrPrefix: 'MUM/26-27/', staffCount: 4, isHeadOffice: false, status: 'Active'
  },
  {
    id: 'BR-3', code: 'DEL-03', name: 'Delhi NCR Hub', city: 'Gurugram', state: 'Haryana',
    address: 'Sanjay Gandhi Transport Nagar, Bypass Road', manager: 'Anil Tiwari', phone: '9811223344',
    gstin: '07AAACA1234A1Z1', lrPrefix: 'DEL/26-27/', staffCount: 3, isHeadOffice: false, status: 'Active'
  }
]

const load = (): BranchRecord[] => {
  try { const raw = localStorage.getItem(KEY); return raw ? JSON.parse(raw) : SEEDED } catch { return SEEDED }
}
const save = (items: BranchRecord[]) => localStorage.setItem(KEY, JSON.stringify(items))

export default function BranchesPage() {
  const [branches, setBranches] = useState<BranchRecord[]>(() => load())
  const [query, setQuery] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [form, setForm] = useState<BranchRecord>({
    id: '', code: '', name: '', city: '', state: '', address: '', manager: '', phone: '',
    gstin: '', lrPrefix: '', staffCount: 2, isHeadOffice: false, status: 'Active'
  })

  const update = (next: BranchRecord[]) => { setBranches(next); save(next) }
  const filtered = useMemo(() => {
    const q = query.toLowerCase()
    return branches.filter((b) => `${b.code} ${b.name} ${b.city} ${b.state} ${b.manager} ${b.lrPrefix}`.toLowerCase().includes(q))
  }, [branches, query])

  const openAdd = () => {
    setEditingId(null)
    setForm({
      id: `BR-${branches.length + 1}`, code: `BR-0${branches.length + 1}`, name: '', city: '', state: '',
      address: '', manager: '', phone: '', gstin: '', lrPrefix: `BR${branches.length + 1}/26-27/`,
      staffCount: 2, isHeadOffice: false, status: 'Active'
    })
    setModalOpen(true)
  }

  const openEdit = (b: BranchRecord) => {
    setEditingId(b.id)
    setForm(b)
    setModalOpen(true)
  }

  const toggleStatus = (id: string) => {
    update(branches.map((b) => (b.id === id ? { ...b, status: b.status === 'Active' ? 'Inactive' : 'Active' } : b)))
  }

  return (
    <div className="page-stack">
      <div className="page-heading">
        <div>
          <div className="eyebrow">MULTI-BRANCH NETWORK &amp; LR SERIES</div>
          <h1>Branches &amp; Offices</h1>
          <p>Run multiple cities under one login with separate state GSTINs, branch managers, and dedicated LR number prefixes.</p>
        </div>
        <div className="heading-actions">
          <button
            type="button"
            className="btn btn-outline"
            onClick={() => exportCsv('branches.csv', ['Code', 'Name', 'City', 'State', 'LR Prefix', 'GSTIN', 'Manager', 'Status'], filtered.map((b) => [b.code, b.name, b.city, b.state, b.lrPrefix, b.gstin, b.manager, b.status]))}
          >
            <Download size={14} /> Export CSV
          </button>
          <button type="button" className="btn btn-primary" onClick={openAdd}><Plus size={16} /> Add Branch</button>
        </div>
      </div>

      <div className="demo-note" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <ShieldCheck size={18} />
        <span><b>Why multi-branch matters:</b> Transporters operating across states need <b>separate GSTINs</b> and <b>branch LR series</b> (like <code>AMD/26-27/</code> vs <code>MUM/26-27/</code>) so numbering never clashes between cities!</span>
      </div>

      <div className="stats-grid">
        <div className="stat-card"><span>Total Branches</span><strong>{branches.length}</strong><small className="muted">All offices</small></div>
        <div className="stat-card"><span>Active</span><strong style={{ color: '#059669' }}>{branches.filter((b) => b.status === 'Active').length}</strong><small className="positive">Online &amp; dispatching</small></div>
        <div className="stat-card"><span>States Covered</span><strong>{new Set(branches.map((b) => b.state)).size}</strong><small className="muted">Multi-state GSTIN</small></div>
        <div className="stat-card"><span>Branch Staff</span><strong>{branches.reduce((s, b) => s + b.staffCount, 0)}</strong><small className="muted">Total seats</small></div>
      </div>

      <div className="toolbar">
        <div className="search-box"><Search size={16} /><input placeholder="Search branch, city, state, manager, LR prefix…" value={query} onChange={(e) => setQuery(e.target.value)} /></div>
        <span className="record-count">{filtered.length} branches</span>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(330px, 1fr))', gap: 14 }}>
        {filtered.map((b) => (
          <article key={b.id} className="panel" style={{ padding: 18, display: 'grid', gap: 10 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
              <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                <div style={{ width: 38, height: 38, borderRadius: 10, background: 'var(--tw-primary-soft)', color: 'var(--tw-primary)', display: 'grid', placeItems: 'center' }}>
                  <Building2 size={18} />
                </div>
                <div>
                  <b style={{ fontSize: 15, color: 'var(--tw-ink)' }}>{b.name}</b>
                  <small style={{ display: 'block', color: 'var(--tw-muted)' }}>{b.code} {b.isHeadOffice ? '· Head Office' : ''}</small>
                </div>
              </div>
              <span className={`status ${b.status === 'Active' ? 'delivered' : 'delayed'}`}>{b.status}</span>
            </div>

            <div style={{ fontSize: 12.5, color: 'var(--tw-ink-2)', lineHeight: 1.45 }}>
              <div>{b.address}</div>
              <div><b>{b.city}, {b.state}</b></div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, padding: '10px 12px', borderRadius: 10, background: 'var(--tw-surface-subtle)', border: '1px solid var(--tw-border)', fontSize: 11.5 }}>
              <div><small style={{ display: 'block', color: 'var(--tw-muted)' }}>LR Prefix</small><b style={{ fontFamily: 'monospace' }}>{b.lrPrefix}</b></div>
              <div><small style={{ display: 'block', color: 'var(--tw-muted)' }}>Manager</small><b>{b.manager || '—'}</b></div>
              <div><small style={{ display: 'block', color: 'var(--tw-muted)' }}>GSTIN</small><span style={{ fontFamily: 'monospace' }}>{b.gstin || '—'}</span></div>
              <div><small style={{ display: 'block', color: 'var(--tw-muted)' }}>Phone / Staff</small><b>{b.phone} ({b.staffCount})</b></div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 6 }}>
              <button type="button" className="btn btn-outline btn-sm" onClick={() => toggleStatus(b.id)}>
                {b.status === 'Active' ? 'Deactivate' : 'Activate'}
              </button>
              <button type="button" className="btn btn-primary btn-sm" onClick={() => openEdit(b)}>Edit Branch</button>
            </div>
          </article>
        ))}
      </div>

      {modalOpen && (
        <div className="modal-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) setModalOpen(false) }}>
          <div className="modal modal-wide">
            <div className="modal-head"><div><h2>{editingId ? `Edit ${form.name}` : 'Add Branch Office'}</h2><p>Configure branch identity, state GSTIN &amp; LR numbering prefix.</p></div><button type="button" className="icon-btn" onClick={() => setModalOpen(false)}><X /></button></div>
            <form onSubmit={(e) => { e.preventDefault(); update(editingId ? branches.map((b) => (b.id === editingId ? form : b)) : [form, ...branches]); setModalOpen(false) }}>
              <div className="form-grid">
                <label>Branch Name *<input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></label>
                <label>Branch Code *<input required value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })} /></label>
                <label>City *<input required value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} /></label>
                <label>State *<input required value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} /></label>
                <label className="full">Office Address<input value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} /></label>
                <label>LR Series Prefix<input value={form.lrPrefix} placeholder="AMD/26-27/" onChange={(e) => setForm({ ...form, lrPrefix: e.target.value.toUpperCase() })} /></label>
                <label>State GSTIN<input value={form.gstin} maxLength={15} onChange={(e) => setForm({ ...form, gstin: e.target.value.toUpperCase() })} /></label>
                <label>Branch Manager<input value={form.manager} onChange={(e) => setForm({ ...form, manager: e.target.value })} /></label>
                <label>Phone<input value={form.phone} maxLength={10} onChange={(e) => setForm({ ...form, phone: e.target.value.replace(/\D/g, '') })} /></label>
              </div>
              <div className="modal-foot">
                <button type="button" className="btn btn-outline" onClick={() => setModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">{editingId ? 'Save Changes' : 'Create Branch'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
