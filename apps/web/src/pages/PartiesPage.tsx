import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Activity,
  Building2,
  Download,
  Phone,
  Plus,
  Search,
  Share2,
  ShieldCheck,
  Truck,
  Users,
  X
} from 'lucide-react'
import { exportCsv } from '../lib/exportCsv'
import { formatInr } from '../lib/format'
import { isValidGstin, isValidIndianMobile } from '../lib/validation'

type PartyKind = 'customer' | 'transporter'

export type NetworkParty = {
  id: string
  kind: PartyKind
  name: string
  city: string
  state: string
  address: string
  gstin: string
  pan: string
  contactPerson: string
  phone: string
  email: string
  creditLimit: number
  creditDays: number
  bankDetails: string
  routes: string
  fleetSize: number
  balance: number
}

const KEY = 'transportos-demo:parties-v2'

const SEEDED: NetworkParty[] = [
  {
    id: 'CUS-101', kind: 'customer', name: 'Arctic Foods Pvt Ltd', city: 'Ahmedabad', state: 'Gujarat',
    address: 'Plot 12, Sanand GIDC Phase II', gstin: '24AAACA1234A1Z5', pan: 'AAACA1234A',
    contactPerson: 'Rajesh Patel', phone: '9876543210', email: 'logistics@arcticfoods.in',
    creditLimit: 500000, creditDays: 15, bankDetails: '', routes: 'Ahmedabad → Mumbai / Delhi', fleetSize: 0, balance: 101500
  },
  {
    id: 'CUS-102', kind: 'customer', name: 'Nexus Industries', city: 'Surat', state: 'Gujarat',
    address: 'Ring Road Textile Market, Gate 4', gstin: '24AAACN5678B1Z2', pan: 'AAACN5678B',
    contactPerson: 'Meena Shah', phone: '9898112233', email: 'dispatch@nexusind.in',
    creditLimit: 300000, creditDays: 30, bankDetails: '', routes: 'Surat → Pune / Mumbai', fleetSize: 0, balance: 36200
  },
  {
    id: 'CUS-103', kind: 'customer', name: 'Metro Retail India', city: 'Rajkot', state: 'Gujarat',
    address: 'Metoda GIDC Industrial Park', gstin: '24AAACM9012C1Z9', pan: 'AAACM9012C',
    contactPerson: 'Nikhil Joshi', phone: '9414223344', email: 'supply@metroretail.in',
    creditLimit: 400000, creditDays: 15, bankDetails: '', routes: 'Rajkot → Jaipur', fleetSize: 0, balance: 0
  },
  {
    id: 'CUS-104', kind: 'customer', name: 'Bharat Electronics', city: 'Delhi NCR', state: 'Delhi',
    address: 'Okhla Industrial Estate Phase III', gstin: '07AAACB3344D1Z1', pan: 'AAACB3344D',
    contactPerson: 'Amit Verma', phone: '9811556677', email: 'freight@bharatelec.in',
    creditLimit: 800000, creditDays: 30, bankDetails: '', routes: 'Delhi → Mumbai / Bengaluru', fleetSize: 0, balance: 89400
  },
  {
    id: 'TR-301', kind: 'transporter', name: 'Swift Roadlines', city: 'Rajkot', state: 'Gujarat',
    address: 'Gondal Road Transport Hub', gstin: '24AAECS4821K1Z4', pan: 'AAECS4821K',
    contactPerson: 'Harish Mehta', phone: '9898989898', email: 'swift@roadlines.in',
    creditLimit: 0, creditDays: 7, bankDetails: 'SBI A/c 30981122004 · SBIN0001234', routes: 'Gujarat ↔ Maharashtra', fleetSize: 18, balance: 20000
  },
  {
    id: 'TR-302', kind: 'transporter', name: 'Deccan Fleet Movers', city: 'Pune', state: 'Maharashtra',
    address: 'Chakan Logistics Hub', gstin: '27AAECD9910M1Z7', pan: 'AAECD9910M',
    contactPerson: 'Prakash Kulkarni', phone: '9765432109', email: 'ops@deccanfleet.in',
    creditLimit: 0, creditDays: 7, bankDetails: 'HDFC A/c 50200991122 · HDFC0000412', routes: 'Pune ↔ Hyderabad / Bengaluru', fleetSize: 24, balance: 18500
  },
  {
    id: 'TR-303', kind: 'transporter', name: 'NorthStar Carriers', city: 'Jaipur', state: 'Rajasthan',
    address: 'VKI Transport Nagar Block C', gstin: '08AAACN4455R1Z2', pan: 'AAACN4455R',
    contactPerson: 'Mahendra Choudhary', phone: '9414001122', email: 'desk@northstar.in',
    creditLimit: 0, creditDays: 10, bankDetails: 'ICICI A/c 004505009988 · ICIC0000045', routes: 'Rajasthan ↔ Gujarat / Delhi', fleetSize: 12, balance: 0
  }
]

const load = (): NetworkParty[] => {
  try { const raw = localStorage.getItem(KEY); return raw ? JSON.parse(raw) : SEEDED } catch { return SEEDED }
}
const save = (items: NetworkParty[]) => localStorage.setItem(KEY, JSON.stringify(items))

export default function PartiesPage() {
  const navigate = useNavigate()
  const [parties, setParties] = useState<NetworkParty[]>(() => load())
  const [tab, setTab] = useState<'all' | 'customer' | 'transporter'>('all')
  const [query, setQuery] = useState('')
  const [modalKind, setModalKind] = useState<PartyKind | null>(null)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [error, setError] = useState('')
  const [form, setForm] = useState<NetworkParty>({
    id: '', kind: 'customer', name: '', city: '', state: '', address: '', gstin: '', pan: '',
    contactPerson: '', phone: '', email: '', creditLimit: 250000, creditDays: 15, bankDetails: '',
    routes: '', fleetSize: 0, balance: 0
  })

  const update = (next: NetworkParty[]) => { setParties(next); save(next) }

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return parties.filter((p) => {
      if (tab !== 'all' && p.kind !== tab) return false
      if (!q) return true
      return `${p.id} ${p.name} ${p.city} ${p.gstin} ${p.pan} ${p.contactPerson} ${p.phone} ${p.routes}`.toLowerCase().includes(q)
    })
  }, [parties, tab, query])

  const customers = parties.filter((p) => p.kind === 'customer')
  const transporters = parties.filter((p) => p.kind === 'transporter')
  const totalReceivable = customers.reduce((s, c) => s + c.balance, 0)
  const totalPayable = transporters.reduce((s, t) => s + t.balance, 0)

  const openAdd = (kind: PartyKind) => {
    setEditingId(null)
    setError('')
    setModalKind(kind)
    setForm({
      id: `${kind === 'customer' ? 'CUS' : 'TR'}-${Date.now().toString().slice(-3)}`,
      kind, name: '', city: '', state: '', address: '', gstin: '', pan: '',
      contactPerson: '', phone: '', email: '', creditLimit: kind === 'customer' ? 250000 : 0,
      creditDays: kind === 'customer' ? 15 : 7, bankDetails: '', routes: '', fleetSize: kind === 'transporter' ? 5 : 0, balance: 0
    })
  }

  const openEdit = (p: NetworkParty) => {
    setEditingId(p.id)
    setError('')
    setModalKind(p.kind)
    setForm(p)
  }

  const saveForm = (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.name.trim()) { setError('Business name is required'); return }
    if (form.phone && !isValidIndianMobile(form.phone)) { setError('Enter valid 10-digit mobile number'); return }
    if (form.gstin && !isValidGstin(form.gstin)) { setError('Enter valid 15-character GSTIN or leave blank'); return }
    if (editingId) {
      update(parties.map((p) => (p.id === editingId ? form : p)))
    } else {
      update([form, ...parties])
    }
    setModalKind(null)
  }

  const exportList = () => {
    exportCsv(
      `transweb-parties-${new Date().toISOString().slice(0, 10)}.csv`,
      ['ID', 'Type', 'Name', 'City', 'GSTIN', 'PAN', 'Contact', 'Phone', 'Credit Limit', 'Balance'],
      filtered.map((p) => [p.id, p.kind, p.name, p.city, p.gstin, p.pan, p.contactPerson, p.phone, String(p.creditLimit), String(p.balance)])
    )
  }

  const shareContact = (p: NetworkParty) => {
    const msg = `*${p.name}* (${p.kind === 'customer' ? 'Customer' : 'Transporter Partner'})\nCity: ${p.city}, ${p.state}\nGSTIN: ${p.gstin || '—'} | PAN: ${p.pan || '—'}\nContact: ${p.contactPerson} (+91 ${p.phone})\n${p.bankDetails ? `Bank: ${p.bankDetails}` : ''}`
    window.open(`https://wa.me/91${p.phone}?text=${encodeURIComponent(msg)}`, '_blank', 'noopener,noreferrer')
  }

  return (
    <div className="page-stack">
      <div className="page-heading">
        <div>
          <div className="eyebrow">BUSINESS DIRECTORY &amp; CREDIT CONTROL</div>
          <h1>Parties &amp; Transporters</h1>
          <p>Manage consignor/importer credit limits, GSTIN/PAN for TDS u/s 194C, supplier bank accounts &amp; preferred routes.</p>
        </div>
        <div className="heading-actions">
          <button type="button" className="btn btn-outline" onClick={() => openAdd('transporter')}><Plus size={15} /> Add Transporter</button>
          <button type="button" className="btn btn-primary" onClick={() => openAdd('customer')}><Plus size={15} /> Add Customer</button>
        </div>
      </div>

      <div className="demo-note" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <ShieldCheck size={18} />
        <span><b>Why complete party profiles save money:</b> Storing <b>Credit Limits</b> flags overdue customers before dispatching another truck; storing <b>Supplier PAN &amp; Bank Details</b> automates TDS u/s 194C and NEFT payouts on Hiring Notes!</span>
      </div>

      <div className="stats-grid">
        <div className="stat-card"><span>Customers</span><strong>{customers.length}</strong><small className="muted">Billing parties</small></div>
        <div className="stat-card"><span>Transporters</span><strong>{transporters.length}</strong><small className="muted">Fleet partners</small></div>
        <div className="stat-card"><span>Receivables (Dr)</span><strong style={{ color: '#059669' }}>{formatInr(totalReceivable)}</strong><small className="positive">Due from customers</small></div>
        <div className="stat-card"><span>Payables (Cr)</span><strong style={{ color: '#d97706' }}>{formatInr(totalPayable)}</strong><small className="muted">Due to suppliers</small></div>
      </div>

      <div className="toolbar">
        <div className="copy-tabs" style={{ margin: 0 }}>
          <button type="button" className={tab === 'all' ? 'active' : ''} onClick={() => setTab('all')}>All ({parties.length})</button>
          <button type="button" className={tab === 'customer' ? 'active' : ''} onClick={() => setTab('customer')}><Users size={13} /> Customers ({customers.length})</button>
          <button type="button" className={tab === 'transporter' ? 'active' : ''} onClick={() => setTab('transporter')}><Truck size={13} /> Transporters ({transporters.length})</button>
        </div>
        <div className="search-box"><Search size={16} /><input placeholder="Search name, GSTIN, PAN, city, route…" value={query} onChange={(e) => setQuery(e.target.value)} /></div>
        <button type="button" className="btn btn-outline" onClick={exportList}><Download size={14} /> Export</button>
      </div>

      <section className="panel data-panel">
        <div className="table-wrap">
          <table>
            <thead><tr><th>PARTY</th><th>TYPE</th><th>CITY &amp; ROUTES</th><th>GSTIN / PAN</th><th>CONTACT</th><th>TERMS / BANK</th><th>BALANCE</th><th>ACTIONS</th></tr></thead>
            <tbody>
              {filtered.map((p) => {
                const overLimit = p.kind === 'customer' && p.creditLimit > 0 && p.balance >= p.creditLimit * 0.8
                return (
                  <tr key={p.id}>
                    <td>
                      <button type="button" style={{ border: 0, background: 'transparent', padding: 0, cursor: 'pointer', textAlign: 'left' }} onClick={() => openEdit(p)}>
                        <b style={{ textDecoration: 'underline', textUnderlineOffset: 2 }}>{p.name}</b>
                        <small className="sub-cell">{p.id}</small>
                      </button>
                    </td>
                    <td><span className={`status ${p.kind === 'customer' ? 'delivered' : 'in-transit'}`}>{p.kind === 'customer' ? 'Customer' : 'Supplier'}</span></td>
                    <td><b>{p.city}</b><small className="sub-cell">{p.routes || p.state || '—'}</small></td>
                    <td><span style={{ fontFamily: 'monospace', fontSize: 11.5 }}>{p.gstin || '—'}</span><small className="sub-cell">PAN: {p.pan || '—'}</small></td>
                    <td><b>{p.contactPerson || '—'}</b><small className="sub-cell">+91 {p.phone || '—'}</small></td>
                    <td>
                      {p.kind === 'customer'
                        ? <><span>Limit: {formatInr(p.creditLimit)}</span><small className="sub-cell">{p.creditDays} days credit</small></>
                        : <><span>{p.fleetSize} trucks</span><small className="sub-cell">{p.bankDetails ? 'Bank saved' : 'No bank'}</small></>}
                    </td>
                    <td className="amount" style={{ color: overLimit ? '#dc2626' : p.balance > 0 ? '#0f172a' : '#059669' }}>
                      {formatInr(p.balance)}
                      {overLimit && <small className="sub-cell" style={{ color: '#dc2626' }}>Near credit limit</small>}
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: 5 }}>
                        <a href={`tel:+91${p.phone}`} className="btn btn-outline btn-sm" title="Call"><Phone size={13} /></a>
                        <button type="button" className="btn btn-outline btn-sm" onClick={() => shareContact(p)} title="WhatsApp"><Share2 size={13} /></button>
                        <button type="button" className="btn btn-outline btn-sm" onClick={() => navigate('/ledgers')} title="View Ledger"><Activity size={13} /></button>
                        <button type="button" className="btn btn-primary btn-sm" onClick={() => openEdit(p)}>Edit</button>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
          {!filtered.length && <div className="empty-state">No parties match your search.</div>}
        </div>
      </section>

      {modalKind && (
        <div className="modal-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) setModalKind(null) }}>
          <div className="modal modal-wide">
            <div className="modal-head">
              <div>
                <h2>{editingId ? `Edit ${form.name}` : modalKind === 'customer' ? 'Add Customer / Importer' : 'Add Transporter Partner'}</h2>
                <p><Building2 size={12} style={{ verticalAlign: 'middle' }} /> Complete tax, credit &amp; bank details keep billing &amp; TDS accurate.</p>
              </div>
              <button type="button" className="icon-btn" onClick={() => setModalKind(null)}><X /></button>
            </div>
            <form onSubmit={saveForm}>
              <div className="form-grid">
                <label>Business Name *<input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></label>
                <label>Contact Person<input value={form.contactPerson} onChange={(e) => setForm({ ...form, contactPerson: e.target.value })} /></label>
                <label>Mobile (10 digits)<input maxLength={10} value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value.replace(/\D/g, '') })} /></label>
                <label>Email<input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></label>
                <label>City<input value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} /></label>
                <label>State<input value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} /></label>
                <label className="full">Office / Warehouse Address<input value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} /></label>
                <label>GSTIN (15 chars)<input maxLength={15} value={form.gstin} onChange={(e) => setForm({ ...form, gstin: e.target.value.toUpperCase().replace(/[^0-9A-Z]/g, '') })} /></label>
                <label>PAN (10 chars — for TDS)<input maxLength={10} value={form.pan} onChange={(e) => setForm({ ...form, pan: e.target.value.toUpperCase() })} /></label>
                {modalKind === 'customer' ? (
                  <>
                    <label>Credit Limit (₹)<input type="number" value={form.creditLimit || ''} onChange={(e) => setForm({ ...form, creditLimit: Number(e.target.value || 0) })} /></label>
                    <label>Payment Terms (Days)<input type="number" value={form.creditDays || ''} onChange={(e) => setForm({ ...form, creditDays: Number(e.target.value || 0) })} /></label>
                  </>
                ) : (
                  <>
                    <label>Fleet Size (No. of Trucks)<input type="number" value={form.fleetSize || ''} onChange={(e) => setForm({ ...form, fleetSize: Number(e.target.value || 0) })} /></label>
                    <label>Bank Account &amp; IFSC<input value={form.bankDetails} placeholder="Bank A/c · IFSC" onChange={(e) => setForm({ ...form, bankDetails: e.target.value })} /></label>
                  </>
                )}
                <label>Primary Routes<input value={form.routes} placeholder="Ahmedabad ↔ Mumbai" onChange={(e) => setForm({ ...form, routes: e.target.value })} /></label>
                <label>Current Balance (₹)<input type="number" value={form.balance || ''} onChange={(e) => setForm({ ...form, balance: Number(e.target.value || 0) })} /></label>
              </div>
              {error && <div className="login-error" style={{ marginTop: 12 }}>{error}</div>}
              <div className="modal-foot">
                <button type="button" className="btn btn-outline" onClick={() => setModalKind(null)}>Cancel</button>
                <button type="submit" className="btn btn-primary">{editingId ? 'Update Party' : 'Save Party'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
