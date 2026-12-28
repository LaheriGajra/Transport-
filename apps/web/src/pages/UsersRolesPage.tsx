import { useMemo, useState } from 'react'
import { Check, Clock, Plus, Search, ShieldCheck, X } from 'lucide-react'

type RoleId = 'ADMIN' | 'OPERATIONS' | 'ACCOUNTS' | 'DISPATCH' | 'VIEWER'

type StaffRecord = {
  id: string
  name: string
  email: string
  phone: string
  role: RoleId
  branch: string
  restrictHours: boolean
  hoursWindow: string
  status: 'Active' | 'Suspended'
}

const KEY = 'transportos-demo:staff-v2'

const SEEDED: StaffRecord[] = [
  { id: 'USR-1', name: 'Demo Administrator', email: 'demo@onevision.in', phone: '9876543210', role: 'ADMIN', branch: 'Ahmedabad HO', restrictHours: false, hoursWindow: '24×7 Access', status: 'Active' },
  { id: 'USR-2', name: 'Priya Shah', email: 'accounts@onevision.in', phone: '9825011223', role: 'ACCOUNTS', branch: 'Ahmedabad HO', restrictHours: true, hoursWindow: '09:00 – 20:00', status: 'Active' },
  { id: 'USR-3', name: 'Rohan Desai', email: 'dispatch@onevision.in', phone: '9820112299', role: 'DISPATCH', branch: 'JNPT Port Desk', restrictHours: true, hoursWindow: '08:00 – 21:00', status: 'Active' },
  { id: 'USR-4', name: 'Anil Tiwari', email: 'ncr@onevision.in', phone: '9811223344', role: 'OPERATIONS', branch: 'Delhi NCR Hub', restrictHours: true, hoursWindow: '09:00 – 19:30', status: 'Active' }
]

const PERMISSIONS_MATRIX: Array<{ feature: string; roles: Record<RoleId, boolean> }> = [
  { feature: 'Create / Edit Lorry Receipt (Bilty)', roles: { ADMIN: true, OPERATIONS: true, ACCOUNTS: false, DISPATCH: true, VIEWER: false } },
  { feature: 'View Customer Freight & Profit Margin', roles: { ADMIN: true, OPERATIONS: false, ACCOUNTS: true, DISPATCH: false, VIEWER: false } },
  { feature: 'Create Loading Slips & Dispatch 3D Trucks', roles: { ADMIN: true, OPERATIONS: true, ACCOUNTS: false, DISPATCH: true, VIEWER: false } },
  { feature: 'Issue GST Invoices & Payment Receipts', roles: { ADMIN: true, OPERATIONS: false, ACCOUNTS: true, DISPATCH: false, VIEWER: false } },
  { feature: 'Approve Truck Hiring & Paid Advice Payouts', roles: { ADMIN: true, OPERATIONS: false, ACCOUNTS: true, DISPATCH: false, VIEWER: false } },
  { feature: 'Verify POD & Digital Signature', roles: { ADMIN: true, OPERATIONS: true, ACCOUNTS: true, DISPATCH: true, VIEWER: false } },
  { feature: 'Export CSV / Backup JSON Data', roles: { ADMIN: true, OPERATIONS: false, ACCOUNTS: true, DISPATCH: false, VIEWER: false } },
  { feature: 'Manage Branches, Staff & Settings', roles: { ADMIN: true, OPERATIONS: false, ACCOUNTS: false, DISPATCH: false, VIEWER: false } }
]

const load = (): StaffRecord[] => {
  try { const raw = localStorage.getItem(KEY); return raw ? JSON.parse(raw) : SEEDED } catch { return SEEDED }
}
const save = (items: StaffRecord[]) => localStorage.setItem(KEY, JSON.stringify(items))

export default function UsersRolesPage() {
  const [staff, setStaff] = useState<StaffRecord[]>(() => load())
  const [tab, setTab] = useState<'staff' | 'matrix'>('staff')
  const [query, setQuery] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [form, setForm] = useState<StaffRecord>({
    id: '', name: '', email: '', phone: '', role: 'DISPATCH', branch: 'Ahmedabad HO',
    restrictHours: true, hoursWindow: '09:00 – 20:00', status: 'Active'
  })

  const update = (next: StaffRecord[]) => { setStaff(next); save(next) }
  const filtered = useMemo(() => {
    const q = query.toLowerCase()
    return staff.filter((s) => `${s.name} ${s.email} ${s.role} ${s.branch}`.toLowerCase().includes(q))
  }, [staff, query])

  const openAdd = () => {
    setEditingId(null)
    setForm({
      id: `USR-${Date.now().toString().slice(-3)}`, name: '', email: '', phone: '', role: 'DISPATCH',
      branch: 'Ahmedabad HO', restrictHours: true, hoursWindow: '09:00 – 20:00', status: 'Active'
    })
    setModalOpen(true)
  }

  return (
    <div className="page-stack">
      <div className="page-heading">
        <div>
          <div className="eyebrow">STAFF ACCESS &amp; DATA PRIVACY (RBAC)</div>
          <h1>Users &amp; Roles</h1>
          <p>Control who can view freight rates, approve payouts, edit bilties, or log in after office hours.</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={openAdd}><Plus size={16} /> Invite Staff User</button>
      </div>

      <div className="demo-note" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <ShieldCheck size={18} />
        <span><b>Prevents internal theft &amp; leaks:</b> Dispatch clerks can make Loading Slips &amp; Driver Bilties while <b>customer freight, profit margins, and CSV export</b> stay locked to Admin &amp; Accounts. You can also lock logins to <b>office hours only</b>!</span>
      </div>

      <div className="toolbar">
        <div className="copy-tabs" style={{ margin: 0 }}>
          <button type="button" className={tab === 'staff' ? 'active' : ''} onClick={() => setTab('staff')}>Staff Directory ({staff.length})</button>
          <button type="button" className={tab === 'matrix' ? 'active' : ''} onClick={() => setTab('matrix')}>Permissions Matrix</button>
        </div>
        {tab === 'staff' && (
          <div className="search-box"><Search size={16} /><input placeholder="Search name, email, role, branch…" value={query} onChange={(e) => setQuery(e.target.value)} /></div>
        )}
      </div>

      {tab === 'staff' ? (
        <section className="panel data-panel">
          <div className="table-wrap">
            <table>
              <thead><tr><th>USER</th><th>ROLE</th><th>BRANCH</th><th>OFFICE HOURS LOCK</th><th>STATUS</th><th>ACTIONS</th></tr></thead>
              <tbody>
                {filtered.map((s) => (
                  <tr key={s.id}>
                    <td><b>{s.name}</b><small className="sub-cell">{s.email} · {s.phone || '—'}</small></td>
                    <td><span className="status in-transit">{s.role}</span></td>
                    <td>{s.branch}</td>
                    <td>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 12, color: s.restrictHours ? '#b45309' : '#059669', fontWeight: 600 }}>
                        <Clock size={12} /> {s.restrictHours ? s.hoursWindow : '24×7 Unrestricted'}
                      </span>
                    </td>
                    <td><span className={`status ${s.status === 'Active' ? 'delivered' : 'delayed'}`}>{s.status}</span></td>
                    <td>
                      <div style={{ display: 'flex', gap: 5 }}>
                        <button type="button" className="btn btn-outline btn-sm" onClick={() => { setEditingId(s.id); setForm(s); setModalOpen(true) }}>Edit</button>
                        {s.role !== 'ADMIN' && (
                          <button type="button" className="btn btn-outline btn-sm" onClick={() => update(staff.map((x) => (x.id === s.id ? { ...x, status: x.status === 'Active' ? 'Suspended' : 'Active' } : x)))}>
                            {s.status === 'Active' ? 'Suspend' : 'Restore'}
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ) : (
        <section className="panel data-panel">
          <div className="table-wrap">
            <table>
              <thead><tr><th>PERMISSION / ACTION</th><th>ADMIN</th><th>OPERATIONS</th><th>ACCOUNTS</th><th>DISPATCH</th><th>VIEWER</th></tr></thead>
              <tbody>
                {PERMISSIONS_MATRIX.map((row) => (
                  <tr key={row.feature}>
                    <td><b>{row.feature}</b></td>
                    {(['ADMIN', 'OPERATIONS', 'ACCOUNTS', 'DISPATCH', 'VIEWER'] as RoleId[]).map((role) => (
                      <td key={role}>
                        {row.roles[role]
                          ? <span style={{ color: '#059669', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 4 }}><Check size={14} /> Yes</span>
                          : <span style={{ color: '#94a3b8' }}>—</span>}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {modalOpen && (
        <div className="modal-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) setModalOpen(false) }}>
          <div className="modal">
            <div className="modal-head"><div><h2>{editingId ? `Edit ${form.name}` : 'Invite Staff User'}</h2><p>Assign role, branch, and optional office-hours access lock.</p></div><button type="button" className="icon-btn" onClick={() => setModalOpen(false)}><X /></button></div>
            <form onSubmit={(e) => { e.preventDefault(); update(editingId ? staff.map((x) => (x.id === editingId ? form : x)) : [form, ...staff]); setModalOpen(false) }}>
              <div className="form-grid">
                <label>Full Name *<input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></label>
                <label>Email *<input required type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></label>
                <label>Mobile<input maxLength={10} value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value.replace(/\D/g, '') })} /></label>
                <label>Role
                  <select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value as RoleId })}>
                    <option value="ADMIN">ADMIN (Full Control)</option>
                    <option value="ACCOUNTS">ACCOUNTS (Billing &amp; Khata)</option>
                    <option value="OPERATIONS">OPERATIONS (Trips &amp; POD)</option>
                    <option value="DISPATCH">DISPATCH (Gate &amp; Bilty)</option>
                    <option value="VIEWER">VIEWER (Read-Only)</option>
                  </select>
                </label>
                <label>Branch<input value={form.branch} onChange={(e) => setForm({ ...form, branch: e.target.value })} /></label>
                <label>Office Hours Window<input value={form.hoursWindow} onChange={(e) => setForm({ ...form, hoursWindow: e.target.value })} /></label>
                <label className="full blt-switch">
                  <input type="checkbox" checked={form.restrictHours} onChange={(e) => setForm({ ...form, restrictHours: e.target.checked })} />
                  <span>Restrict login to office hours only (prevents late-night unauthorized edits)</span>
                </label>
              </div>
              <div className="modal-foot">
                <button type="button" className="btn btn-outline" onClick={() => setModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">{editingId ? 'Save Staff User' : 'Add Staff User'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
