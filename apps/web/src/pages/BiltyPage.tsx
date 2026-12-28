import { useEffect, useMemo, useState } from 'react'
import {
  Copy,
  Download,
  ExternalLink,
  Eye,
  FileText,
  Palette,
  Plus,
  Printer,
  Search,
  Share2,
  Sparkles,
  Trash2,
  X
} from 'lucide-react'
import { createBilty, fetchLetterhead, fetchModule, lookupEwayBill } from '../api'
import BiltyDesigner from '../components/bilty/BiltyDesigner'
import BiltyPaperRenderer from '../components/bilty/BiltyPaperRenderer'
import {
  BILTY_FORMAT_META,
  calcChargesSummary,
  calcLineItemAmount,
  createEmptyBilty,
  loadFullBilties,
  loadTemplates,
  numberToIndianWords,
  saveFullBilties,
  saveTemplates
} from '../lib/biltyStore'
import { exportCsv } from '../lib/exportCsv'
import { formatInr } from '../lib/format'
import type {
  BiltyCopyType,
  BiltyFormatType,
  BiltyLineItem,
  BiltyTemplate,
  FullBilty,
  GstPayableBy,
  PaymentTermType,
  RateUnit
} from '../types/bilty'
import type { Letterhead } from '../types/documents'
import type { RecordItem } from '../types'

type WorkbenchTab = 'register' | 'create' | 'designer'

export default function BiltyPage() {
  const [tab, setTab] = useState<WorkbenchTab>('register')
  const [templates, setTemplates] = useState<BiltyTemplate[]>(() => loadTemplates())
  const [bilties, setBilties] = useState<FullBilty[]>(() => loadFullBilties())
  const [customers, setCustomers] = useState<RecordItem[]>([])
  const [fleet, setFleet] = useState<RecordItem[]>([])
  const [letterhead, setLetterhead] = useState<Letterhead | null>(null)

  const [formatFilter, setFormatFilter] = useState<'all' | BiltyFormatType>('all')
  const [query, setQuery] = useState('')
  const [draft, setDraft] = useState<FullBilty>(() => createEmptyBilty(loadTemplates()[0]))
  const [editingId, setEditingId] = useState<string | null>(null)
  const [previewCopy, setPreviewCopy] = useState<BiltyCopyType>('Consignor')
  const [viewing, setViewing] = useState<FullBilty | null>(null)
  const [viewCopy, setViewCopy] = useState<BiltyCopyType>('Consignor')
  const [viewTemplateId, setViewTemplateId] = useState<string>('')
  const [ewayBusy, setEwayBusy] = useState(false)
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    void (async () => {
      try {
        const [lh, cust, flt] = await Promise.all([
          fetchLetterhead(),
          fetchModule('customers'),
          fetchModule('fleet')
        ])
        setLetterhead(lh)
        setCustomers(cust)
        setFleet(flt)
      } catch {
        /* local defaults already active */
      }
    })()
  }, [])

  const updateTemplates = (next: BiltyTemplate[]) => {
    setTemplates(next)
    saveTemplates(next)
  }

  const updateBilties = (next: FullBilty[]) => {
    setBilties(next)
    saveFullBilties(next)
  }

  const activeTemplate = useMemo(
    () => templates.find((t) => t.id === draft.templateId) ?? templates[0],
    [templates, draft.templateId]
  )

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return bilties.filter((b) => {
      if (formatFilter !== 'all' && b.formatType !== formatFilter) return false
      if (!q) return true
      return `${b.lrNumber} ${b.consignorName} ${b.consigneeName} ${b.origin} ${b.destination} ${b.vehicleNumber} ${b.ewayBillNo}`
        .toLowerCase()
        .includes(q)
    })
  }, [bilties, formatFilter, query])

  const startNewWithTemplate = (tplId?: string) => {
    const tpl = templates.find((t) => t.id === tplId) ?? templates.find((t) => t.isDefault) ?? templates[0]
    setEditingId(null)
    setDraft(createEmptyBilty(tpl))
    setError('')
    setNotice('')
    setTab('create')
  }

  const selectTemplateInDraft = (tpl: BiltyTemplate) => {
    setDraft((old) => ({
      ...old,
      templateId: tpl.id,
      formatType: tpl.formatType,
      lrNumber: editingId ? old.lrNumber : `${tpl.prefix}${tpl.nextNumber}`,
      vehicleType:
        tpl.formatType === 'reefer'
          ? '20 ft Cold-Chain Reefer'
          : tpl.formatType === 'container'
            ? '40 ft Container Trailer'
            : old.vehicleType
    }))
  }

  const updateItem = (id: string, patch: Partial<BiltyLineItem>) => {
    setDraft((old) => {
      const nextItems = old.items.map((it) => {
        if (it.id !== id) return it
        const merged = { ...it, ...patch }
        return { ...merged, amount: calcLineItemAmount(merged) }
      })
      const itemsTotal = nextItems.reduce((s, it) => s + Number(it.amount || 0), 0)
      return {
        ...old,
        items: nextItems,
        charges: { ...old.charges, basicFreight: itemsTotal }
      }
    })
  }

  const addItemRow = () => {
    setDraft((old) => ({
      ...old,
      items: [
        ...old.items,
        {
          id: `it-${Date.now()}`,
          description: '',
          hsnCode: '',
          packing: 'Cartons',
          packages: 0,
          actualWeightKg: 0,
          chargedWeightKg: 0,
          rate: 0,
          rateUnit: old.formatType === 'partload' ? 'Per Kg' : 'Fixed',
          amount: 0
        }
      ]
    }))
  }

  const removeItemRow = (id: string) => {
    setDraft((old) => {
      if (old.items.length <= 1) return old
      const nextItems = old.items.filter((it) => it.id !== id)
      const itemsTotal = nextItems.reduce((s, it) => s + Number(it.amount || 0), 0)
      return { ...old, items: nextItems, charges: { ...old.charges, basicFreight: itemsTotal } }
    })
  }

  const fetchEway = async () => {
    const clean = draft.ewayBillNo.replace(/\D/g, '').slice(0, 12)
    if (clean.length !== 12) {
      setError('Enter a 12-digit E-Way Bill number first.')
      return
    }
    setEwayBusy(true)
    setError('')
    try {
      const res = await lookupEwayBill(clean)
      const d = res.data
      setDraft((old) => ({
        ...old,
        ewayBillNo: d.ewbNo,
        ewayValidUpto: d.validUpto || old.ewayValidUpto,
        consignorName: old.consignorName || d.consignor,
        consigneeName: old.consigneeName || d.consignee,
        origin: old.origin || d.origin,
        destination: old.destination || d.destination,
        vehicleNumber: old.vehicleNumber || d.truck,
        transporterName: old.transporterName || d.transporter,
        items: old.items.map((it, idx) =>
          idx === 0 && !it.description
            ? { ...it, description: d.goodsDesc, packages: Number(d.packages || 0) }
            : it
        )
      }))
      setNotice('E-Way Bill auto-filled (demo mode). Connect GSP API key for live govt data.')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'E-Way lookup failed')
    } finally {
      setEwayBusy(false)
    }
  }

  const saveDraft = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!draft.consignorName.trim() || !draft.consigneeName.trim()) {
      setError('Consignor (Sender) and Consignee (Receiver) names are required.')
      return
    }
    setError('')
    const summary = calcChargesSummary(draft.charges)

    if (editingId) {
      updateBilties(bilties.map((b) => (b.id === editingId ? draft : b)))
      setNotice(`Updated Bilty ${draft.lrNumber}.`)
    } else {
      updateBilties([draft, ...bilties])
      // Auto-increment LR series number for that exact template book!
      updateTemplates(
        templates.map((t) => (t.id === activeTemplate.id ? { ...t, nextNumber: t.nextNumber + 1 } : t))
      )
      // Sync into legacy billing/reports store so Invoices & Trip P&L stay linked!
      try {
        await createBilty({
          lrNumber: draft.lrNumber,
          tripRef: draft.tripRef || null,
          issueDate: draft.issueDate,
          consignor: draft.consignorName,
          consignee: draft.consigneeName,
          origin: draft.origin,
          destination: draft.destination,
          truck: draft.vehicleNumber,
          transporter: draft.transporterName,
          goodsDesc: draft.items.map((i) => i.description).filter(Boolean).join(', '),
          packages: String(draft.items.reduce((s, i) => s + Number(i.packages || 0), 0)),
          weight: `${draft.items.reduce((s, i) => s + Number(i.chargedWeightKg || 0), 0)} kg`,
          freight: summary.netPayable,
          advance: summary.advance,
          balance: summary.balance,
          paidBy: draft.paymentTerms,
          driver: draft.driverName,
          driverPhone: draft.driverPhone,
          eway: draft.ewayBillNo,
          remarks: draft.remarks,
          status: draft.status
        })
      } catch {
        /* ignore */
      }
      setNotice(`Saved Bilty ${draft.lrNumber} & synced to Billing / Reports!`)
    }

    setViewing(draft)
    setViewCopy('Consignor')
    setEditingId(null)
    setTab('register')
  }

  const editBilty = (b: FullBilty) => {
    setEditingId(b.id)
    setDraft(b)
    setTab('create')
  }

  const duplicateBilty = (b: FullBilty) => {
    const tpl = templates.find((t) => t.id === b.templateId) ?? templates[0]
    setEditingId(null)
    setDraft({
      ...b,
      id: `FB-${Date.now()}`,
      lrNumber: `${tpl.prefix}${tpl.nextNumber}`,
      issueDate: new Date().toISOString().slice(0, 10),
      billed: false,
      invoiceRef: null,
      status: 'Loaded'
    })
    setTab('create')
  }

  const exportAllCsv = () => {
    exportCsv(
      `transweb-bilties-${new Date().toISOString().slice(0, 10)}.csv`,
      ['LR No', 'Format', 'Date', 'Consignor', 'Consignee', 'From', 'To', 'Truck', 'Freight', 'Advance', 'Balance', 'Terms', 'Status'],
      filtered.map((b) => {
        const s = calcChargesSummary(b.charges)
        return [
          b.lrNumber, BILTY_FORMAT_META[b.formatType].short, b.issueDate,
          b.consignorName, b.consigneeName, b.origin, b.destination, b.vehicleNumber,
          String(s.netPayable), String(s.advance), String(s.balance), b.paymentTerms, b.status
        ]
      })
    )
  }

  const summary = calcChargesSummary(draft.charges)

  const shareWhatsapp = (b: FullBilty) => {
    const s = calcChargesSummary(b.charges)
    const msg =
      `*${BILTY_FORMAT_META[b.formatType].label.toUpperCase()}*\n` +
      `LR No: *${b.lrNumber}* (${b.issueDate})\n` +
      `From: ${b.origin} → To: ${b.destination}\n` +
      `Consignor: ${b.consignorName}\nConsignee: ${b.consigneeName}\n` +
      `Truck: ${b.vehicleNumber} · Driver: ${b.driverName} (${b.driverPhone})\n` +
      `EWB: ${b.ewayBillNo || '—'}\n` +
      `Total Freight: ₹${s.netPayable.toLocaleString('en-IN')} (${b.paymentTerms})\n` +
      `Balance: ₹${s.balance.toLocaleString('en-IN')} · Status: ${b.status}`
    window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, '_blank', 'noopener,noreferrer')
  }

  return (
    <div className="page-stack">
      {/* Header */}
      <div className="page-heading">
        <div>
          <div className="eyebrow">MULTI-FORMAT BILTY ENGINE · {templates.length} TEMPLATES</div>
          <h1>Lorry Receipt / Bilty Studio</h1>
          <p>Create FTL, Part-Load, Corporate GST, Cold-Chain Reefer &amp; EXIM Container bilties — and design your own layout live.</p>
        </div>
        <div className="heading-actions">
          <button type="button" className="btn btn-outline" onClick={() => setTab('designer')}>
            <Palette size={16} /> Template Designer
          </button>
          <button type="button" className="btn btn-primary" onClick={() => startNewWithTemplate()}>
            <Plus size={16} /> Create New Bilty
          </button>
        </div>
      </div>

      {/* Main Workbench Tabs */}
      <div className="blt-top-tabs no-print">
        <button type="button" className={tab === 'register' ? 'active' : ''} onClick={() => setTab('register')}>
          <FileText size={15} /> All Bilties ({bilties.length})
        </button>
        <button type="button" className={tab === 'create' ? 'active' : ''} onClick={() => setTab('create')}>
          <Plus size={15} /> {editingId ? `Editing ${draft.lrNumber}` : 'Create Bilty'}
        </button>
        <button type="button" className={tab === 'designer' ? 'active' : ''} onClick={() => setTab('designer')}>
          <Palette size={15} /> Bilty Template Designer
        </button>
      </div>

      {error && <div className="api-error">{error}</div>}
      {notice && !error && <div className="demo-note"><Sparkles size={15} /><span>{notice}</span></div>}

      {/* ===================== TAB 1: REGISTER ===================== */}
      {tab === 'register' && (
        <>
          {/* Quick visual format cards */}
          <div className="blt-format-strip">
            <button
              type="button"
              className={`blt-format-card ${formatFilter === 'all' ? 'active' : ''}`}
              onClick={() => setFormatFilter('all')}
            >
              <b>All Formats</b>
              <span>{bilties.length} bilties</span>
            </button>
            {(Object.entries(BILTY_FORMAT_META) as Array<[BiltyFormatType, typeof BILTY_FORMAT_META.ftl]>).map(([id, m]) => (
              <button
                type="button"
                key={id}
                className={`blt-format-card ${formatFilter === id ? 'active' : ''}`}
                onClick={() => setFormatFilter(id)}
              >
                <i style={{ background: m.color }} />
                <div>
                  <b>{m.short}</b>
                  <span>{bilties.filter((b) => b.formatType === id).length} LRs</span>
                </div>
              </button>
            ))}
          </div>

          <div className="toolbar">
            <div className="search-box">
              <Search size={16} />
              <input
                placeholder="Search LR no., consignor, consignee, route, truck, EWB…"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </div>
            <button type="button" className="btn btn-outline" onClick={exportAllCsv} disabled={!filtered.length}>
              <Download size={15} /> Export CSV
            </button>
            <span className="record-count">{filtered.length} of {bilties.length} bilties</span>
          </div>

          <section className="panel data-panel">
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>LR NO.</th>
                    <th>FORMAT</th>
                    <th>CONSIGNOR → CONSIGNEE</th>
                    <th>ROUTE &amp; TRUCK</th>
                    <th>NET FREIGHT</th>
                    <th>TERMS / BALANCE</th>
                    <th>STATUS</th>
                    <th>ACTIONS</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((b) => {
                    const s = calcChargesSummary(b.charges)
                    const fm = BILTY_FORMAT_META[b.formatType]
                    return (
                      <tr key={b.id}>
                        <td>
                          <button
                            type="button"
                            onClick={() => { setViewing(b); setViewCopy('Consignor'); setViewTemplateId(b.templateId) }}
                            style={{ border: 0, background: 'transparent', padding: 0, textAlign: 'left', cursor: 'pointer' }}
                            title="Click to view Bilty"
                          >
                            <span className="id-cell" style={{ textDecoration: 'underline', textUnderlineOffset: 2 }}>{b.lrNumber}</span>
                            <small className="sub-cell">{b.issueDate}</small>
                          </button>
                        </td>
                        <td>
                          <span className="blt-type-pill" style={{ background: `${fm.color}18`, color: fm.color, borderColor: `${fm.color}44` }}>
                            {fm.short}
                          </span>
                        </td>
                        <td>
                          <b>{b.consignorName}</b>
                          <small className="sub-cell">→ {b.consigneeName}</small>
                        </td>
                        <td>
                          {b.origin} → {b.destination}
                          <small className="sub-cell">{b.vehicleNumber || '—'}</small>
                        </td>
                        <td className="amount">{formatInr(s.netPayable)}</td>
                        <td>
                          <b style={{ fontSize: 12 }}>{b.paymentTerms}</b>
                          <small className="sub-cell">Bal: {formatInr(s.balance)}</small>
                        </td>
                        <td>
                          <span className={`status ${b.billed ? 'delivered' : b.status.toLowerCase().replaceAll(' ', '-')}`}>
                            {b.billed ? 'Billed' : b.status}
                          </span>
                        </td>
                        <td>
                          <div style={{ display: 'flex', gap: 5 }}>
                            <button
                              type="button"
                              className="btn btn-primary btn-sm"
                              onClick={() => { setViewing(b); setViewCopy('Consignor'); setViewTemplateId(b.templateId) }}
                            >
                              <Eye size={13} /> View
                            </button>
                            <button type="button" className="btn btn-outline btn-sm" onClick={() => editBilty(b)}>
                              Edit
                            </button>
                            <button type="button" className="btn btn-outline btn-sm" onClick={() => duplicateBilty(b)} title="Duplicate">
                              <Copy size={13} />
                            </button>
                            <button type="button" className="btn btn-outline btn-sm" onClick={() => shareWhatsapp(b)} title="Share WhatsApp">
                              <Share2 size={13} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
              {!filtered.length && <div className="empty-state">No bilties match this filter. Click Create New Bilty to issue one.</div>}
            </div>
          </section>
        </>
      )}

      {/* ===================== TAB 2: MULTI-FORMAT BUILDER ===================== */}
      {tab === 'create' && (
        <form onSubmit={(e) => void saveDraft(e)} className="blt-builder-grid">
          <div className="blt-builder-form">
            {/* Step 1: Template & Format */}
            <section className="panel blt-card">
              <h3>1. Choose Bilty Format &amp; Book Template</h3>
              <div className="blt-tpl-picker">
                {templates.map((tpl) => {
                  const fm = BILTY_FORMAT_META[tpl.formatType]
                  return (
                    <button
                      type="button"
                      key={tpl.id}
                      className={`blt-pick-card ${draft.templateId === tpl.id ? 'active' : ''}`}
                      onClick={() => selectTemplateInDraft(tpl)}
                    >
                      <span className="blt-pick-dot" style={{ background: tpl.accentColor }} />
                      <div>
                        <b>{tpl.name}</b>
                        <small>{fm.short} · {tpl.prefix}{tpl.nextNumber}</small>
                      </div>
                    </button>
                  )
                })}
              </div>
              <div className="form-grid" style={{ marginTop: 14 }}>
                <label>LR / Bilty Number *
                  <input required value={draft.lrNumber} onChange={(e) => setDraft({ ...draft, lrNumber: e.target.value })} />
                </label>
                <label>Issue Date
                  <input type="date" value={draft.issueDate} onChange={(e) => setDraft({ ...draft, issueDate: e.target.value })} />
                </label>
                <label>Trip Reference
                  <input value={draft.tripRef} placeholder="e.g. TRP-1049" onChange={(e) => setDraft({ ...draft, tripRef: e.target.value })} />
                </label>
                <label>Status
                  <select value={draft.status} onChange={(e) => setDraft({ ...draft, status: e.target.value as FullBilty['status'] })}>
                    <option>Draft</option>
                    <option>Loaded</option>
                    <option>In Transit</option>
                    <option>Delivered</option>
                  </select>
                </label>
              </div>
            </section>

            {/* Step 2: Consignor, Consignee & E-Way Bill */}
            <section className="panel blt-card">
              <h3>2. Parties, Route &amp; E-Way Bill</h3>
              <div className="form-grid">
                <label>E-Way Bill No. (12 digits)
                  <div style={{ display: 'flex', gap: 6, marginTop: 6 }}>
                    <input
                      style={{ marginTop: 0 }}
                      value={draft.ewayBillNo}
                      placeholder="241234567890"
                      maxLength={12}
                      onChange={(e) => setDraft({ ...draft, ewayBillNo: e.target.value.replace(/\D/g, '').slice(0, 12) })}
                    />
                    <button type="button" className="btn btn-outline" disabled={ewayBusy} onClick={() => void fetchEway()}>
                      {ewayBusy ? '…' : 'Fetch'}
                    </button>
                  </div>
                </label>
                <label>EWB Valid Upto
                  <input type="date" value={draft.ewayValidUpto} onChange={(e) => setDraft({ ...draft, ewayValidUpto: e.target.value })} />
                </label>

                <label>Consignor (Sender) *
                  <input
                    required
                    list="blt-cust-list"
                    value={draft.consignorName}
                    onChange={(e) => setDraft({ ...draft, consignorName: e.target.value })}
                    placeholder="Sender company name"
                  />
                  <datalist id="blt-cust-list">{customers.map((c) => <option key={c.id} value={c['0']} />)}</datalist>
                </label>
                <label>Consignee (Receiver) *
                  <input
                    required
                    list="blt-cust-list"
                    value={draft.consigneeName}
                    onChange={(e) => setDraft({ ...draft, consigneeName: e.target.value })}
                    placeholder="Receiver company name"
                  />
                </label>

                <label>Consignor GSTIN
                  <input value={draft.consignorGstin} maxLength={15} onChange={(e) => setDraft({ ...draft, consignorGstin: e.target.value.toUpperCase() })} />
                </label>
                <label>Consignee GSTIN
                  <input value={draft.consigneeGstin} maxLength={15} onChange={(e) => setDraft({ ...draft, consigneeGstin: e.target.value.toUpperCase() })} />
                </label>

                <label>Consignor Address
                  <input value={draft.consignorAddress} onChange={(e) => setDraft({ ...draft, consignorAddress: e.target.value })} />
                </label>
                <label>Consignee Address
                  <input value={draft.consigneeAddress} onChange={(e) => setDraft({ ...draft, consigneeAddress: e.target.value })} />
                </label>

                <label>From City *
                  <input required value={draft.origin} placeholder="Ahmedabad" onChange={(e) => setDraft({ ...draft, origin: e.target.value })} />
                </label>
                <label>To City *
                  <input required value={draft.destination} placeholder="Mumbai" onChange={(e) => setDraft({ ...draft, destination: e.target.value })} />
                </label>

                <label>Party Invoice No.
                  <input value={draft.invoiceNo} onChange={(e) => setDraft({ ...draft, invoiceNo: e.target.value })} />
                </label>
                <label>Goods Value (₹)
                  <input type="number" value={draft.invoiceValue || ''} onChange={(e) => setDraft({ ...draft, invoiceValue: Number(e.target.value || 0) })} />
                </label>
              </div>
            </section>

            {/* Step 3: Vehicle + Dynamic Format-Specific Fields */}
            <section className="panel blt-card">
              <h3>3. Vehicle, Driver &amp; {BILTY_FORMAT_META[draft.formatType].short} Specs</h3>
              <div className="form-grid">
                <label>Vehicle Number *
                  <input
                    required
                    list="blt-flt-list"
                    value={draft.vehicleNumber}
                    placeholder="GJ-01-AQ-4821"
                    onChange={(e) => setDraft({ ...draft, vehicleNumber: e.target.value.toUpperCase() })}
                  />
                  <datalist id="blt-flt-list">{fleet.map((f) => <option key={f.id} value={f['0']} />)}</datalist>
                </label>
                <label>Vehicle Type
                  <input value={draft.vehicleType} onChange={(e) => setDraft({ ...draft, vehicleType: e.target.value })} />
                </label>
                <label>Driver Name
                  <input value={draft.driverName} onChange={(e) => setDraft({ ...draft, driverName: e.target.value })} />
                </label>
                <label>Driver Mobile
                  <input value={draft.driverPhone} maxLength={10} onChange={(e) => setDraft({ ...draft, driverPhone: e.target.value.replace(/\D/g, '') })} />
                </label>

                {/* Cold-Chain Reefer dynamic fields */}
                {draft.formatType === 'reefer' && (
                  <>
                    <label>Target Temp Min (°C)
                      <input value={draft.tempMinC || ''} placeholder="-18" onChange={(e) => setDraft({ ...draft, tempMinC: e.target.value })} />
                    </label>
                    <label>Target Temp Max (°C)
                      <input value={draft.tempMaxC || ''} placeholder="-15" onChange={(e) => setDraft({ ...draft, tempMaxC: e.target.value })} />
                    </label>
                    <label>Pre-cool Reading (°C)
                      <input value={draft.precoolTempC || ''} placeholder="-18.4" onChange={(e) => setDraft({ ...draft, precoolTempC: e.target.value })} />
                    </label>
                    <label>Container Seal Number
                      <input value={draft.sealNumber || ''} placeholder="SL-RF-99210" onChange={(e) => setDraft({ ...draft, sealNumber: e.target.value })} />
                    </label>
                  </>
                )}

                {/* EXIM Container / ODC dynamic fields */}
                {draft.formatType === 'container' && (
                  <>
                    <label>Container Number
                      <input value={draft.containerNo || ''} placeholder="MSKU 884210 9" onChange={(e) => setDraft({ ...draft, containerNo: e.target.value.toUpperCase() })} />
                    </label>
                    <label>Container Size
                      <select value={draft.containerSize || '40 ft High Cube'} onChange={(e) => setDraft({ ...draft, containerSize: e.target.value })}>
                        <option>20 ft Standard</option>
                        <option>40 ft Standard</option>
                        <option>40 ft High Cube</option>
                        <option>ODC Open Trailer</option>
                      </select>
                    </label>
                    <label>Shipping Line
                      <input value={draft.shippingLine || ''} placeholder="Maersk Line" onChange={(e) => setDraft({ ...draft, shippingLine: e.target.value })} />
                    </label>
                    <label>Vessel / BL No.
                      <input value={draft.vesselBlNo || ''} placeholder="MAEU-26128810" onChange={(e) => setDraft({ ...draft, vesselBlNo: e.target.value })} />
                    </label>
                    <label>Seal Number
                      <input value={draft.sealNumber || ''} onChange={(e) => setDraft({ ...draft, sealNumber: e.target.value })} />
                    </label>
                    <label>Dimensions (L × W × H)
                      <input value={draft.dimensionsLwh || ''} placeholder="40 × 8 × 9.6 ft" onChange={(e) => setDraft({ ...draft, dimensionsLwh: e.target.value })} />
                    </label>
                  </>
                )}
              </div>
            </section>

            {/* Step 4: Multi-Item Goods & Weight Table */}
            <section className="panel blt-card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                <h3 style={{ margin: 0 }}>4. Goods, Packing &amp; Weight Calculation</h3>
                <button type="button" className="btn btn-outline btn-sm" onClick={addItemRow}>
                  <Plus size={13} /> Add Item Row
                </button>
              </div>
              <div className="blt-items-wrap">
                {draft.items.map((it) => (
                  <div key={it.id} className="blt-item-row">
                    <input
                      placeholder="Description of goods"
                      value={it.description}
                      onChange={(e) => updateItem(it.id, { description: e.target.value })}
                    />
                    <input
                      placeholder="HSN"
                      value={it.hsnCode}
                      onChange={(e) => updateItem(it.id, { hsnCode: e.target.value })}
                    />
                    <input
                      type="number"
                      placeholder="Pkgs"
                      value={it.packages || ''}
                      onChange={(e) => updateItem(it.id, { packages: Number(e.target.value || 0) })}
                    />
                    <input
                      type="number"
                      placeholder="Act kg"
                      value={it.actualWeightKg || ''}
                      onChange={(e) => updateItem(it.id, { actualWeightKg: Number(e.target.value || 0) })}
                    />
                    <input
                      type="number"
                      placeholder="Chg kg"
                      value={it.chargedWeightKg || ''}
                      onChange={(e) => updateItem(it.id, { chargedWeightKg: Number(e.target.value || 0) })}
                    />
                    <input
                      type="number"
                      placeholder="Rate"
                      value={it.rate || ''}
                      onChange={(e) => updateItem(it.id, { rate: Number(e.target.value || 0) })}
                    />
                    <select
                      value={it.rateUnit}
                      onChange={(e) => updateItem(it.id, { rateUnit: e.target.value as RateUnit })}
                    >
                      <option>Fixed</option>
                      <option>Per Kg</option>
                      <option>Per MT</option>
                      <option>Per Quintal</option>
                      <option>Per Pkg</option>
                    </select>
                    <b className="blt-item-amt">{formatInr(it.amount)}</b>
                    <button type="button" className="icon-btn" onClick={() => removeItemRow(it.id)} title="Remove row">
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))}
              </div>
            </section>

            {/* Step 5: Complete Charges, Insurance & GST */}
            <section className="panel blt-card">
              <h3>5. Freight Breakdown, Insurance Risk &amp; GST</h3>
              <div className="form-grid">
                {([
                  ['basicFreight', 'Basic Freight (₹)'],
                  ['hamali', 'Hamali / Loading (₹)'],
                  ['unloading', 'Unloading (₹)'],
                  ['doorPickup', 'Door Collection (₹)'],
                  ['doorDelivery', 'Door Delivery (₹)'],
                  ['fov', 'FOV / Risk Charge (₹)'],
                  ['lrCharge', 'LR / Bilty Charge (₹)'],
                  ['detention', 'Detention / Halting (₹)'],
                  ['advance', 'Advance Paid (₹)'],
                  ['discount', 'Discount (₹)']
                ] as const).map(([key, label]) => (
                  <label key={key}>
                    {label}
                    <input
                      type="number"
                      value={draft.charges[key] || ''}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          charges: { ...draft.charges, [key]: Number(e.target.value || 0) }
                        })
                      }
                    />
                  </label>
                ))}
                <label>Payment Terms
                  <select value={draft.paymentTerms} onChange={(e) => setDraft({ ...draft, paymentTerms: e.target.value as PaymentTermType })}>
                    <option>To Be Billed</option>
                    <option>To Pay</option>
                    <option>Paid</option>
                    <option>FOC</option>
                  </select>
                </label>
                <label>GST Payable By
                  <select value={draft.gstPayableBy} onChange={(e) => setDraft({ ...draft, gstPayableBy: e.target.value as GstPayableBy })}>
                    <option>GTA (RCM 5%)</option>
                    <option>GTA (Forward 12%)</option>
                    <option>Consignor</option>
                    <option>Consignee</option>
                    <option>Exempt</option>
                  </select>
                </label>
                <label>Risk / Insurance Type
                  <select
                    value={draft.insurance.riskType}
                    onChange={(e) => setDraft({ ...draft, insurance: { ...draft.insurance, riskType: e.target.value as 'OWNER_RISK' | 'CARRIER_RISK' } })}
                  >
                    <option value="OWNER_RISK">At Owner’s Risk</option>
                    <option value="CARRIER_RISK">At Carrier’s Risk</option>
                  </select>
                </label>
                <label>Insurance Company / Policy No.
                  <input
                    value={draft.insurance.company}
                    placeholder="Optional policy details"
                    onChange={(e) => setDraft({ ...draft, insurance: { ...draft.insurance, company: e.target.value } })}
                  />
                </label>
                <label className="full">Private Marks / Special Remarks
                  <input value={draft.remarks} placeholder="Handle with care, keep dry, etc." onChange={(e) => setDraft({ ...draft, remarks: e.target.value })} />
                </label>
              </div>

              <div className="blt-summary-strip">
                <div>
                  <small>Total Payable ({draft.paymentTerms})</small>
                  <b>{formatInr(summary.netPayable)}</b>
                  <span>{numberToIndianWords(summary.netPayable)}</span>
                </div>
                <div>
                  <small>Balance After Advance</small>
                  <b style={{ color: '#2563eb' }}>{formatInr(summary.balance)}</b>
                </div>
                <button type="submit" className="btn btn-primary">
                  <FileText size={16} /> {editingId ? 'Update Bilty' : 'Save & Preview Bilty'}
                </button>
              </div>
            </section>
          </div>

          {/* Right Live Paper Preview */}
          <aside className="blt-live-side">
            <div className="blt-live-sticky">
              <div className="blt-preview-bar" style={{ marginBottom: 10 }}>
                <b style={{ fontSize: 12, color: '#0f172a' }}>Live Preview</b>
                <div className="copy-tabs" style={{ margin: 0 }}>
                  {(['Consignor', 'Driver'] as BiltyCopyType[]).map((c) => (
                    <button key={c} type="button" className={previewCopy === c ? 'active' : ''} onClick={() => setPreviewCopy(c)}>
                      {c}
                    </button>
                  ))}
                </div>
              </div>
              <div className="blt-live-scale-box">
                <BiltyPaperRenderer
                  bilty={draft}
                  template={activeTemplate}
                  letterhead={letterhead}
                  copy={previewCopy}
                  compact
                />
              </div>
            </div>
          </aside>
        </form>
      )}

      {/* ===================== TAB 3: TEMPLATE DESIGNER ===================== */}
      {tab === 'designer' && (
        <BiltyDesigner
          templates={templates}
          sampleBilty={bilties[0] ?? draft}
          letterhead={letterhead}
          onChangeTemplates={updateTemplates}
          onUseTemplate={(id) => startNewWithTemplate(id)}
        />
      )}

      {/* ===================== PRINT / VIEW MODAL ===================== */}
      {viewing && (
        <div className="modal-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) setViewing(null) }}>
          <div className="modal modal-wide print-modal" style={{ width: 'min(1040px, 96vw)' }}>
            <div className="modal-head no-print">
              <div>
                <h2>{viewing.lrNumber} · {BILTY_FORMAT_META[viewing.formatType].label}</h2>
                <p>Switch copies below — Driver copy automatically hides freight amounts.</p>
              </div>
              <button type="button" className="icon-btn" onClick={() => setViewing(null)}><X /></button>
            </div>
            <div className="modal-body-pad">
              <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 10, marginBottom: 12 }} className="no-print">
                <div className="copy-tabs" style={{ margin: 0 }}>
                  {(['Consignor', 'Consignee', 'Transporter', 'Driver', 'Office'] as BiltyCopyType[]).map((c) => (
                    <button key={c} type="button" className={viewCopy === c ? 'active' : ''} onClick={() => setViewCopy(c)}>
                      {c} Copy
                    </button>
                  ))}
                </div>
                <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontSize: 12, fontWeight: 600, color: '#475569' }}>
                  Layout:
                  <select
                    value={viewTemplateId || viewing.templateId}
                    onChange={(e) => setViewTemplateId(e.target.value)}
                    style={{ height: 34, borderRadius: 8, border: '1px solid #cbd5e1', padding: '0 8px', background: '#fff', fontSize: 12 }}
                  >
                    {templates.map((tpl) => (
                      <option key={tpl.id} value={tpl.id}>{tpl.name}</option>
                    ))}
                  </select>
                </label>
              </div>
              <BiltyPaperRenderer
                bilty={viewing}
                template={templates.find((t) => t.id === (viewTemplateId || viewing.templateId)) ?? templates[0]}
                letterhead={letterhead}
                copy={viewCopy}
              />
            </div>
            <div className="modal-foot no-print" style={{ flexWrap: 'wrap' }}>
              <button type="button" className="btn btn-outline" onClick={() => setViewing(null)}>Close</button>
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => {
                  const id = viewing.id
                  setViewing(null)
                  editBilty(bilties.find((x) => x.id === id) ?? viewing)
                }}
              >
                Edit Bilty
              </button>
              <a
                className="btn btn-outline"
                href={`/view-bilty/${encodeURIComponent(viewing.lrNumber)}`}
                target="_blank"
                rel="noreferrer"
              >
                <ExternalLink size={14} /> Open Full Page
              </a>
              <button type="button" className="btn btn-outline" onClick={() => shareWhatsapp(viewing)}>
                <Share2 size={15} /> Share WhatsApp
              </button>
              <button type="button" className="btn btn-primary" onClick={() => window.print()}>
                <Printer size={15} /> Print / Save PDF
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
