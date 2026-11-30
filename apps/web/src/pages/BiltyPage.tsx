import { useEffect, useMemo, useState } from 'react'
import { ChevronDown, Download, FileText, Plus, Printer, Search, X } from 'lucide-react'
import { createBilty, createModuleRecord, fetchBilties, fetchLetterhead, fillBiltyFromTrip, fetchModule, lookupEwayBill } from '../api'
import ComboField, { type ComboOption } from '../components/ComboField'
import NumericInput from '../components/NumericInput'
import { exportCsv } from '../lib/exportCsv'
import { formatInr } from '../lib/format'
import { isValidIndianMobile } from '../lib/validation'
import type { Bilty, Letterhead, LrCopy } from '../types/documents'
import type { RecordItem } from '../types'

const PAYMENT_TERMS = ['To Pay', 'Paid', 'To Be Billed', 'To Be Paid', 'FOC']

function mergeOptions(...lists: ComboOption[][]) {
  return [...new Map(lists.flat().filter((o) => o.value?.trim()).map((o) => [o.value.trim(), { ...o, value: o.value.trim() }])).values()]
}

const emptyForm = {
  lrNumber: '',
  tripRef: '',
  issueDate: new Date().toISOString().slice(0, 10),
  consignor: '',
  consignee: '',
  origin: '',
  destination: '',
  truck: '',
  transporter: '',
  goodsDesc: '',
  packages: '',
  weight: '',
  freight: '',
  advance: '0',
  paidBy: 'To Pay',
  driver: '',
  driverPhone: '',
  eway: '',
  remarks: ''
}

export default function BiltyPage() {
  const [items, setItems] = useState<Bilty[]>([])
  const [trips, setTrips] = useState<RecordItem[]>([])
  const [customers, setCustomers] = useState<RecordItem[]>([])
  const [transporters, setTransporters] = useState<RecordItem[]>([])
  const [fleet, setFleet] = useState<RecordItem[]>([])
  const [letterhead, setLetterhead] = useState<Letterhead | null>(null)
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [filterOpen, setFilterOpen] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState(emptyForm)
  const [viewing, setViewing] = useState<Bilty | null>(null)
  const [copy, setCopy] = useState<LrCopy>('Default')
  const [extraParties, setExtraParties] = useState<ComboOption[]>([])
  const [extraTransporters, setExtraTransporters] = useState<ComboOption[]>([])
  const [extraTrucks, setExtraTrucks] = useState<ComboOption[]>([])
  const [extraCities, setExtraCities] = useState<ComboOption[]>([])
  const [extraTerms, setExtraTerms] = useState<ComboOption[]>([])
  const [ewayLoading, setEwayLoading] = useState(false)
  const [ewayHint, setEwayHint] = useState('Enter 12 digits, then Fetch — mock auto-fill is free. Real govt data needs a paid GSP.')

  const fetchEwayIntoForm = async () => {
    const ewb = form.eway.replace(/\D/g, '').slice(0, 12)
    if (ewb.length !== 12) {
      setError('Enter a valid 12-digit e-way bill number first')
      return
    }
    setEwayLoading(true)
    setError('')
    try {
      const result = await lookupEwayBill(ewb)
      const d = result.data
      setForm((prev) => ({
        ...prev,
        eway: d.ewbNo,
        consignor: d.consignor || prev.consignor,
        consignee: d.consignee || prev.consignee,
        origin: d.origin || prev.origin,
        destination: d.destination || prev.destination,
        goodsDesc: d.goodsDesc || prev.goodsDesc,
        packages: d.packages || prev.packages,
        weight: d.weight || prev.weight,
        truck: d.truck || prev.truck,
        transporter: d.transporter || prev.transporter
      }))
      setEwayHint(
        d.simulated
          ? `Mock fill loaded (free demo). Valid till ${d.validUpto || '—'}. Real portal data needs paid GSP keys.`
          : `Filled from ${d.source === 'company_bilty' ? 'your saved bilty' : 'e-way API'}.`
      )
    } catch (err) {
      setError(err instanceof Error ? err.message : 'E-way lookup failed')
    } finally {
      setEwayLoading(false)
    }
  }

  const load = async () => {
    setLoading(true)
    setError('')
    try {
      const [bilties, tripRows, customerRows, transporterRows, fleetRows, lh] = await Promise.all([
        fetchBilties(),
        fetchModule('trips'),
        fetchModule('customers'),
        fetchModule('transporters'),
        fetchModule('fleet'),
        fetchLetterhead()
      ])
      setItems(bilties)
      setTrips(tripRows)
      setCustomers(customerRows)
      setTransporters(transporterRows)
      setFleet(fleetRows)
      setLetterhead(lh)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load lorry receipts')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { void load() }, [])

  const statusOptions = useMemo(() => [...new Set(items.map((b) => b.status).filter(Boolean))].sort(), [items])
  const tripOptions = useMemo(
    () => trips.map((t) => ({ value: t.id, label: `${t.id} · ${t['0'] ?? ''} · ${t['1'] ?? ''}` })),
    [trips]
  )
  const partyOptions = useMemo(() => mergeOptions(
    customers.map((c) => ({ value: c['0'] ?? c.id })),
    items.flatMap((b) => [{ value: b.consignor }, { value: b.consignee }]),
    extraParties
  ), [customers, items, extraParties])
  const transporterOptions = useMemo(() => mergeOptions(
    transporters.map((t) => ({ value: t['0'] ?? t.id })),
    items.map((b) => ({ value: b.transporter ?? '' })),
    extraTransporters
  ), [transporters, items, extraTransporters])
  const truckOptions = useMemo(() => mergeOptions(
    fleet.map((v) => ({ value: v['0'] ?? v.id })),
    items.map((b) => ({ value: b.truck ?? '' })),
    extraTrucks
  ), [fleet, items, extraTrucks])
  const cityOptions = useMemo(() => {
    const values = items.flatMap((b) => [b.origin ?? '', b.destination ?? ''])
    trips.forEach((t) => {
      const route = String(t['1'] ?? '')
      route.split(/→|->|-/).forEach((part) => values.push(part.trim()))
    })
    return mergeOptions(values.map((value) => ({ value })), extraCities)
  }, [items, trips, extraCities])
  const paymentOptions = useMemo(
    () => mergeOptions(PAYMENT_TERMS.map((value) => ({ value })), extraTerms),
    [extraTerms]
  )

  const addParty = async (name: string) => {
    setExtraParties((old) => mergeOptions(old, [{ value: name }]))
    try {
      const row = await createModuleRecord('customers', [name, '', '', ''])
      setCustomers((old) => [row, ...old])
    } catch {
      /* keep local option even if API create fails */
    }
  }
  const addTransporter = async (name: string) => {
    setExtraTransporters((old) => mergeOptions(old, [{ value: name }]))
    try {
      const row = await createModuleRecord('transporters', [name, '', '', ''])
      setTransporters((old) => [row, ...old])
    } catch { /* keep local */ }
  }
  const addTruck = async (number: string) => {
    setExtraTrucks((old) => mergeOptions(old, [{ value: number }]))
    try {
      const row = await createModuleRecord('fleet', [number, 'Truck', '', ''])
      setFleet((old) => [row, ...old])
    } catch { /* keep local */ }
  }
  const rows = items.filter((b) => {
    const matchesQuery = Object.values(b).join(' ').toLowerCase().includes(query.toLowerCase())
    const matchesStatus = statusFilter === 'all' || b.status === statusFilter
    return matchesQuery && matchesStatus
  })

  const onExport = () => {
    exportCsv(`transweb-bilties-${new Date().toISOString().slice(0, 10)}.csv`,
      ['LR No.', 'Date', 'Consignor', 'Consignee', 'Origin', 'Destination', 'Truck', 'Freight', 'Status'],
      rows.map((b) => [b.lrNumber, b.issueDate ?? '', b.consignor, b.consignee, b.origin ?? '', b.destination ?? '', b.truck ?? '', b.freight, b.status])
    )
  }

  const onTripSelect = async (tripNumber: string) => {
    setForm((f) => ({ ...f, tripRef: tripNumber }))
    if (!tripNumber) return
    try {
      const filled = await fillBiltyFromTrip(tripNumber)
      setForm((f) => ({
        ...f,
        tripRef: tripNumber,
        consignor: filled.consignor ?? f.consignor,
        consignee: filled.consignee ?? f.consignee,
        origin: filled.origin ?? f.origin,
        destination: filled.destination ?? f.destination,
        truck: filled.truck ?? f.truck,
        transporter: filled.transporter ?? f.transporter,
        freight: filled.freight != null ? String(filled.freight) : f.freight,
        goodsDesc: filled.goodsDesc ?? f.goodsDesc,
        packages: filled.packages ?? f.packages,
        paidBy: filled.paidBy ?? f.paidBy
      }))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not fill from trip')
    }
  }

  const onSave = async () => {
    if (!form.consignor.trim() || !form.consignee.trim()) {
      setError('Consignor and consignee are required')
      return
    }
    if (form.driverPhone && !isValidIndianMobile(form.driverPhone)) {
      setError('Driver mobile must be a valid 10-digit number')
      return
    }
    if (form.freight && Number.isNaN(Number(form.freight))) {
      setError('Freight amount must be a number')
      return
    }
    setSaving(true)
    setError('')
    try {
      const created = await createBilty({
        ...form,
        freight: Number(form.freight || 0),
        advance: Number(form.advance || 0)
      })
      setItems((old) => [created, ...old])
      setModalOpen(false)
      setForm(emptyForm)
      setViewing(created)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save LR')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="page-stack">
      <div className="page-heading">
        <div>
          <div className="eyebrow">DOCUMENTS & DISPATCH</div>
          <h1>Lorry Receipt / Bilty</h1>
          <p>Create, print and share consignment notes with multi-copy layouts.</p>
        </div>
        <button className="btn btn-primary" onClick={() => { setForm(emptyForm); setModalOpen(true) }}>
          <Plus size={17} /> Create Bilty
        </button>
      </div>

      {error && <div className="api-error">{error}</div>}

      <div className="toolbar">
        <div className="search-box"><Search size={16} /><input placeholder="Search LR, consignor, truck…" value={query} onChange={(e) => setQuery(e.target.value)} /></div>
        <div className="filter-wrap">
          <button type="button" className={`btn btn-outline ${filterOpen || statusFilter !== 'all' ? 'active-filter' : ''}`} onClick={() => setFilterOpen((v) => !v)}>
            Filter <ChevronDown size={15} />
          </button>
          {filterOpen && (
            <div className="filter-menu">
              <div className="filter-menu-head">Filter by status</div>
              <button type="button" className={statusFilter === 'all' ? 'active' : ''} onClick={() => { setStatusFilter('all'); setFilterOpen(false) }}>All LRs</button>
              {statusOptions.map((opt) => (
                <button type="button" key={opt} className={statusFilter === opt ? 'active' : ''} onClick={() => { setStatusFilter(opt); setFilterOpen(false) }}>{opt}</button>
              ))}
            </div>
          )}
        </div>
        <button type="button" className="btn btn-outline" onClick={onExport} disabled={rows.length === 0}>
          <Download size={15} /> Export
        </button>
        <span className="record-count">{loading ? 'Loading…' : `${rows.length} of ${items.length} lorry receipts`}</span>
      </div>
      {statusFilter !== 'all' && (
        <div className="active-filters">
          <span>Status: <b>{statusFilter}</b></span>
          <button type="button" className="btn btn-outline btn-sm" onClick={() => setStatusFilter('all')}>Clear filter</button>
        </div>
      )}

      <section className="panel data-panel">
        <div className="table-wrap">
          <table>
            <thead>
              <tr><th>LR NO.</th><th>DATE</th><th>CONSIGNOR</th><th>ROUTE</th><th>TRUCK</th><th>FREIGHT</th><th>STATUS</th><th></th></tr>
            </thead>
            <tbody>
              {rows.map((b) => (
                <tr key={b.id}>
                  <td className="id-cell">{b.lrNumber}</td>
                  <td>{b.issueDate ?? '—'}</td>
                  <td><b>{b.consignor}</b><small className="sub-cell">{b.consignee}</small></td>
                  <td>{b.origin ?? '—'} → {b.destination ?? '—'}</td>
                  <td>{b.truck ?? '—'}</td>
                  <td className="amount">{formatInr(b.freight)}</td>
                  <td><span className={`status ${b.status.toLowerCase().replaceAll(' ', '-')}`}>{b.status}{b.billed ? ' · Billed' : ''}</span></td>
                  <td><button className="btn btn-outline btn-sm" onClick={() => { setViewing(b); setCopy('Default') }}>View / Print</button></td>
                </tr>
              ))}
            </tbody>
          </table>
          {!loading && rows.length === 0 && <div className="empty-state">No lorry receipts yet. Create your first Bilty.</div>}
        </div>
      </section>

      {modalOpen && (
        <div className="modal-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) setModalOpen(false) }}>
          <div className="modal modal-wide">
            <div className="modal-head">
              <div><h2>Create transport Bilty / Lorry Receipt</h2><p>Fill transit details. Freight posts to the party ledger on save.</p></div>
              <button className="icon-btn" onClick={() => setModalOpen(false)}><X /></button>
            </div>
            <div className="modal-body-pad">
              <div className="form-grid">
                <label>Trip
                  <ComboField
                    value={form.tripRef}
                    placeholder="Type trip ID or pick from list"
                    options={tripOptions}
                    allowAdd={false}
                    onChange={(value) => setForm({ ...form, tripRef: value })}
                    onPick={(value) => void onTripSelect(value)}
                  />
                </label>
                <label>LR date<input type="date" value={form.issueDate} onChange={(e) => setForm({ ...form, issueDate: e.target.value })} /></label>
                <label>Consignor / booking party *
                  <ComboField
                    value={form.consignor}
                    required
                    placeholder="Type, select, or add party"
                    options={partyOptions}
                    addLabel="Add party"
                    onChange={(value) => setForm({ ...form, consignor: value })}
                    onAdd={(value) => void addParty(value)}
                  />
                </label>
                <label>Consignee / delivery party *
                  <ComboField
                    value={form.consignee}
                    required
                    placeholder="Type, select, or add party"
                    options={partyOptions}
                    addLabel="Add party"
                    onChange={(value) => setForm({ ...form, consignee: value })}
                    onAdd={(value) => void addParty(value)}
                  />
                </label>
                <label>From
                  <ComboField
                    value={form.origin}
                    placeholder="Type, select, or add city"
                    options={cityOptions}
                    addLabel="Add city"
                    onChange={(value) => setForm({ ...form, origin: value })}
                    onAdd={(value) => setExtraCities((old) => mergeOptions(old, [{ value }]))}
                  />
                </label>
                <label>To
                  <ComboField
                    value={form.destination}
                    placeholder="Type, select, or add city"
                    options={cityOptions}
                    addLabel="Add city"
                    onChange={(value) => setForm({ ...form, destination: value })}
                    onAdd={(value) => setExtraCities((old) => mergeOptions(old, [{ value }]))}
                  />
                </label>
                <label>Truck number
                  <ComboField
                    value={form.truck}
                    placeholder="Type, select, or add truck"
                    options={truckOptions}
                    addLabel="Add truck"
                    onChange={(value) => setForm({ ...form, truck: value })}
                    onAdd={(value) => void addTruck(value)}
                  />
                </label>
                <label>Transporter
                  <ComboField
                    value={form.transporter}
                    placeholder="Type, select, or add transporter"
                    options={transporterOptions}
                    addLabel="Add transporter"
                    onChange={(value) => setForm({ ...form, transporter: value })}
                    onAdd={(value) => void addTransporter(value)}
                  />
                </label>
                <label>Driver name<input value={form.driver} onChange={(e) => setForm({ ...form, driver: e.target.value })} /></label>
                <label>Driver mobile (10 digits)<NumericInput mode="phone" value={form.driverPhone} onChange={(driverPhone) => setForm({ ...form, driverPhone })} placeholder="9876543210" /></label>
                <label>Goods description<input value={form.goodsDesc} onChange={(e) => setForm({ ...form, goodsDesc: e.target.value })} /></label>
                <label>Packages<NumericInput mode="int" value={form.packages} onChange={(packages) => setForm({ ...form, packages })} placeholder="0" /></label>
                <label>Weight / quantity<input value={form.weight} onChange={(e) => setForm({ ...form, weight: e.target.value.replace(/[^0-9.a-zA-Z /]/g, '') })} placeholder="e.g. 12 MT" /></label>
                <label className="full">E-way bill (12-digit EWB)
                  <div className="eway-row">
                    <input
                      value={form.eway}
                      onChange={(e) => setForm({ ...form, eway: e.target.value.replace(/\D/g, '').slice(0, 12) })}
                      placeholder="Enter 12-digit EWB"
                      inputMode="numeric"
                    />
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      disabled={ewayLoading || form.eway.replace(/\D/g, '').length !== 12}
                      onClick={() => void fetchEwayIntoForm()}
                    >
                      {ewayLoading ? 'Fetching…' : 'Fetch & fill'}
                    </button>
                  </div>
                  <small className="eway-hint">{ewayHint}</small>
                </label>
                <label>Freight amount (₹)<NumericInput mode="decimal" value={form.freight} onChange={(freight) => setForm({ ...form, freight })} placeholder="0" /></label>
                <label>Advance (₹)<NumericInput mode="decimal" value={form.advance} onChange={(advance) => setForm({ ...form, advance })} placeholder="0" /></label>
                <label>Freight payment terms
                  <ComboField
                    value={form.paidBy}
                    placeholder="Type, select, or add terms"
                    options={paymentOptions}
                    addLabel="Add terms"
                    onChange={(value) => setForm({ ...form, paidBy: value })}
                    onAdd={(value) => setExtraTerms((old) => mergeOptions(old, [{ value }]))}
                  />
                </label>
                <label className="full">Remarks<textarea value={form.remarks} onChange={(e) => setForm({ ...form, remarks: e.target.value })} /></label>
              </div>
            </div>
            <div className="modal-foot">
              <button type="button" className="btn btn-outline" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" disabled={saving} onClick={() => void onSave()}>
                <FileText size={16} /> {saving ? 'Saving…' : 'Save Bilty'}
              </button>
            </div>
          </div>
        </div>
      )}

      {viewing && letterhead && (
        <div className="modal-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) setViewing(null) }}>
          <div className="modal modal-wide print-modal">
            <div className="modal-head no-print">
              <div><h2>Lorry Receipt · {viewing.lrNumber}</h2><p>Choose copy type then print / save as PDF.</p></div>
              <button className="icon-btn" onClick={() => setViewing(null)}><X /></button>
            </div>
            <div className="modal-body-pad">
              <div className="copy-tabs no-print">
                {(['Default', 'Transporter', 'Consignor', 'Consignee', 'Driver'] as LrCopy[]).map((c) => (
                  <button key={c} type="button" className={copy === c ? 'active' : ''} onClick={() => setCopy(c)}>{c} copy</button>
                ))}
              </div>
              <LrPaper bilty={viewing} letterhead={letterhead} copy={copy} />
            </div>
            <div className="modal-foot no-print">
              <button type="button" className="btn btn-outline" onClick={() => setViewing(null)}>Close</button>
              <button type="button" className="btn btn-primary" onClick={() => window.print()}><Printer size={16} /> Print / Save PDF</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

function LrPaper({ bilty, letterhead, copy }: { bilty: Bilty; letterhead: Letterhead; copy: LrCopy }) {
  const hideFreight = copy === 'Driver'
  const balance = Math.max(0, Number(bilty.freight) - Number(bilty.advance))
  return (
    <div className="lrpaper print-sheet">
      <div className="lr-top">
        <div className="lr-brand-block">
          {letterhead.logoUrl && <img className="lr-logo" src={letterhead.logoUrl} alt="" />}
          <div>
            <div className="lr-company">{letterhead.name}</div>
            <div>{letterhead.address || '—'}</div>
            <div>Phone: {letterhead.phone || '—'} · GSTIN: {letterhead.gstin || '—'}</div>
          </div>
        </div>
        <div className="lr-title">
          <b>GOODS CONSIGNMENT NOTE</b>
          <strong>BILTY / LORRY RECEIPT</strong>
          <span>{copy} Copy{copy === 'Driver' ? ' · Freight hidden' : ''}</span>
        </div>
      </div>
      <div className="lr-number">
        <span><b>LR no.:</b> {bilty.lrNumber}</span>
        <span><b>Date:</b> {bilty.issueDate || '—'}</span>
        <span><b>Trip:</b> {bilty.tripRef || '—'}</span>
      </div>
      <div className="lr-parties">
        <div><b>CONSIGNOR</b><p>{bilty.consignor}</p></div>
        <div><b>CONSIGNEE</b><p>{bilty.consignee}</p></div>
      </div>
      <div className="lr-grid">
        <div><b>From</b><span>{bilty.origin || '—'}</span></div>
        <div><b>To</b><span>{bilty.destination || '—'}</span></div>
        <div><b>Truck</b><span>{bilty.truck || '—'}</span></div>
        <div><b>Transporter</b><span>{bilty.transporter || '—'}</span></div>
        <div><b>Driver</b><span>{bilty.driver || '—'}</span></div>
        <div><b>Driver phone</b><span>{bilty.driverPhone || '—'}</span></div>
        <div><b>E-way bill</b><span>{bilty.eway || '—'}</span></div>
        <div><b>Payment terms</b><span>{bilty.paidBy}</span></div>
      </div>
      <table className="lr-goods">
        <thead><tr><th>Goods</th><th>Packages</th><th>Weight</th>{!hideFreight && <th>Freight</th>}</tr></thead>
        <tbody>
          <tr>
            <td>{bilty.goodsDesc || '—'}</td>
            <td>{bilty.packages || '—'}</td>
            <td>{bilty.weight || '—'}</td>
            {!hideFreight && <td>{formatInr(bilty.freight)}</td>}
          </tr>
        </tbody>
      </table>
      {!hideFreight && (
        <div className="lr-finance">
          <div>
            <div>Remarks: {bilty.remarks || '—'}</div>
            <div>Invoice ref: {bilty.invoiceRef || '—'}</div>
          </div>
          <div className="lr-amounts">
            <span>Freight: <b>{formatInr(bilty.freight)}</b></span>
            <span>Advance: <b>{formatInr(bilty.advance)}</b></span>
            <span>Balance: <b>{formatInr(balance)}</b></span>
          </div>
        </div>
      )}
      <div className="lr-declaration">{letterhead.letterheadNote || 'Subject to company terms of carriage. Goods accepted as per declarations.'}</div>
      <div className="lr-sign"><div>Consignor</div><div>Driver</div><div>Authorised signatory</div></div>
      <div className="lr-foot">{letterhead.productName} · {letterhead.name}</div>
    </div>
  )
}
