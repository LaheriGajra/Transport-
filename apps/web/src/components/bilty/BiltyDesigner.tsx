import { useState } from 'react'
import { Check, Copy, Palette, Plus, Printer, RotateCcw, Trash2 } from 'lucide-react'
import { BILTY_FORMAT_META, DEFAULT_TEMPLATES } from '../../lib/biltyStore'
import type {
  BiltyCopyType,
  BiltyFormatType,
  BiltyLayoutStyle,
  BiltyPaperSize,
  BiltyTemplate,
  BiltyTemplateToggles,
  FullBilty
} from '../../types/bilty'
import type { Letterhead } from '../../types/documents'
import BiltyPaperRenderer from './BiltyPaperRenderer'

const LAYOUTS: Array<{ id: BiltyLayoutStyle; label: string }> = [
  { id: 'classic', label: 'Classic Boxed' },
  { id: 'modern', label: 'Modern Corp' },
  { id: 'traditional', label: 'Legal GST' },
  { id: 'emerald', label: 'EXIM Emerald' },
  { id: 'minimal', label: 'Minimal Mono' },
  { id: 'thermal', label: '80mm Thermal' }
]

const SWATCHES = ['#b91c1c', '#2563eb', '#0284c7', '#4338ca', '#059669', '#d97706', '#0f172a']

const TOGGLE_LABELS: Array<[keyof BiltyTemplateToggles, string]> = [
  ['showLogo', 'Company Logo'],
  ['showJurisdiction', 'Jurisdiction Header'],
  ['showEwayBill', 'E-Way Bill & Invoice'],
  ['showDriverBlock', 'Driver & DL Details'],
  ['showInsurance', 'Insurance / Risk Stamp'],
  ['showHsnColumn', 'HSN Code Column'],
  ['showDetailedCharges', 'Itemized Freight Charges'],
  ['showGstBox', 'GST Payable By Box'],
  ['showAmountInWords', 'Amount in Words (INR)'],
  ['showBankDetails', 'Bank & UPI Details'],
  ['showTerms', 'Terms & Conditions'],
  ['showWatermark', 'Copy Watermark']
]

export default function BiltyDesigner({
  templates,
  sampleBilty,
  letterhead,
  onChangeTemplates,
  onUseTemplate
}: {
  templates: BiltyTemplate[]
  sampleBilty: FullBilty
  letterhead: Letterhead | null
  onChangeTemplates: (next: BiltyTemplate[]) => void
  onUseTemplate: (tplId: string) => void
}) {
  const [selectedId, setSelectedId] = useState<string>(templates[0]?.id ?? '')
  const [previewCopy, setPreviewCopy] = useState<BiltyCopyType>('Consignor')

  const active = templates.find((t) => t.id === selectedId) ?? templates[0]
  if (!active) return null

  const updateActive = (patch: Partial<BiltyTemplate>) => {
    onChangeTemplates(templates.map((t) => (t.id === active.id ? { ...t, ...patch } : t)))
  }

  const toggleField = (key: keyof BiltyTemplateToggles) => {
    updateActive({ toggles: { ...active.toggles, [key]: !active.toggles[key] } })
  }

  const addCustomTemplate = () => {
    const id = `tpl-custom-${Date.now()}`
    const created: BiltyTemplate = {
      ...active,
      id,
      name: `${active.name} (Copy)`,
      prefix: 'MY/LR/',
      nextNumber: 1001,
      isDefault: false
    }
    onChangeTemplates([...templates, created])
    setSelectedId(id)
  }

  const deleteTemplate = () => {
    if (templates.length <= 1) return
    const next = templates.filter((t) => t.id !== active.id)
    onChangeTemplates(next)
    setSelectedId(next[0].id)
  }

  const setDefault = () => {
    onChangeTemplates(templates.map((t) => ({ ...t, isDefault: t.id === active.id })))
  }

  // Feed format-matched preview bilty
  const previewBilty: FullBilty = {
    ...sampleBilty,
    formatType: active.formatType,
    lrNumber: `${active.prefix}${active.nextNumber}`,
    tempMinC: active.formatType === 'reefer' ? '-18' : sampleBilty.tempMinC,
    tempMaxC: active.formatType === 'reefer' ? '-15' : sampleBilty.tempMaxC,
    sealNumber: sampleBilty.sealNumber || 'SL-99210',
    containerNo: sampleBilty.containerNo || 'MSKU 884210 9',
    containerSize: sampleBilty.containerSize || '40 ft High Cube',
    shippingLine: sampleBilty.shippingLine || 'Maersk Line'
  }

  return (
    <div className="blt-designer">
      {/* Left Studio Controls */}
      <aside className="blt-designer-side">
        <div className="blt-studio-bar">
          <b><Palette size={15} /> Saved Templates ({templates.length})</b>
          <div style={{ display: 'flex', gap: 6 }}>
            <button type="button" className="btn btn-outline btn-sm" onClick={addCustomTemplate} title="Duplicate as new template">
              <Copy size={13} /> Duplicate
            </button>
            <button type="button" className="btn btn-outline btn-sm" onClick={() => {
              onChangeTemplates(DEFAULT_TEMPLATES)
              setSelectedId(DEFAULT_TEMPLATES[0].id)
            }} title="Reset presets">
              <RotateCcw size={13} />
            </button>
          </div>
        </div>

        <div className="blt-tpl-list">
          {templates.map((tpl) => (
            <button
              type="button"
              key={tpl.id}
              className={`blt-tpl-chip ${tpl.id === active.id ? 'active' : ''}`}
              onClick={() => setSelectedId(tpl.id)}
            >
              <i style={{ background: tpl.accentColor }} />
              <div>
                <b>{tpl.name}</b>
                <small>{BILTY_FORMAT_META[tpl.formatType].short} · {tpl.prefix}{tpl.nextNumber}</small>
              </div>
              {tpl.isDefault && <em>DEFAULT</em>}
            </button>
          ))}
        </div>

        <div className="blt-designer-fields">
          <div className="blt-field-group">
            <label>Template Name
              <input value={active.name} onChange={(e) => updateActive({ name: e.target.value })} />
            </label>
            <label>Bilty Format Type
              <select
                value={active.formatType}
                onChange={(e) => updateActive({ formatType: e.target.value as BiltyFormatType })}
              >
                {Object.entries(BILTY_FORMAT_META).map(([k, m]) => (
                  <option key={k} value={k}>{m.label}</option>
                ))}
              </select>
            </label>
          </div>

          <div className="blt-field-group two">
            <label>LR Series Prefix
              <input value={active.prefix} onChange={(e) => updateActive({ prefix: e.target.value.toUpperCase() })} />
            </label>
            <label>Next Number
              <input
                type="number"
                value={active.nextNumber}
                onChange={(e) => updateActive({ nextNumber: Math.max(1, Number(e.target.value || 1)) })}
              />
            </label>
          </div>

          <div className="blt-field-group">
            <label>Visual Layout Style</label>
            <div className="blt-pill-grid">
              {LAYOUTS.map((l) => (
                <button
                  type="button"
                  key={l.id}
                  className={active.layout === l.id ? 'active' : ''}
                  onClick={() => updateActive({ layout: l.id })}
                >
                  {l.label}
                </button>
              ))}
            </div>
          </div>

          <div className="blt-field-group">
            <label>Paper Size</label>
            <div className="blt-pill-grid">
              {([['a4', 'A4 Full'], ['a4-2up', 'A4 2-Per-Page'], ['a5', 'A5 Half'], ['thermal', '80mm Thermal']] as Array<[BiltyPaperSize, string]>).map(([id, lbl]) => (
                <button
                  type="button"
                  key={id}
                  className={active.paperSize === id ? 'active' : ''}
                  onClick={() => updateActive({ paperSize: id })}
                >
                  {lbl}
                </button>
              ))}
            </div>
          </div>

          <div className="blt-field-group">
            <label>Accent Brand Color</label>
            <div className="fleet3d-swatches">
              {SWATCHES.map((c) => (
                <button
                  type="button"
                  key={c}
                  className={active.accentColor === c ? 'active' : ''}
                  style={{ background: c }}
                  onClick={() => updateActive({ accentColor: c })}
                />
              ))}
            </div>
          </div>

          <div className="blt-field-group">
            <label>Show / Hide Sections Live</label>
            <div className="blt-toggle-grid">
              {TOGGLE_LABELS.map(([key, label]) => (
                <label key={key} className="blt-switch">
                  <input
                    type="checkbox"
                    checked={active.toggles[key]}
                    onChange={() => toggleField(key)}
                  />
                  <span>{label}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="blt-field-group">
            <label>Header Tagline
              <input value={active.tagline} onChange={(e) => updateActive({ tagline: e.target.value })} />
            </label>
            <label>Jurisdiction Banner
              <input value={active.jurisdiction} onChange={(e) => updateActive({ jurisdiction: e.target.value.toUpperCase() })} />
            </label>
            <label>Bank Name &amp; Branch
              <input value={active.bankName} onChange={(e) => updateActive({ bankName: e.target.value })} />
            </label>
            <div className="blt-field-group two" style={{ marginTop: 4 }}>
              <label>Account No.
                <input value={active.accountNo} onChange={(e) => updateActive({ accountNo: e.target.value })} />
              </label>
              <label>IFSC
                <input value={active.ifsc} onChange={(e) => updateActive({ ifsc: e.target.value.toUpperCase() })} />
              </label>
            </div>
            <label>UPI ID (for payment footer)
              <input value={active.upiId} onChange={(e) => updateActive({ upiId: e.target.value })} />
            </label>
            <label>Terms &amp; Conditions
              <textarea rows={3} value={active.terms} onChange={(e) => updateActive({ terms: e.target.value })} />
            </label>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, paddingTop: 4 }}>
            <button type="button" className="btn btn-primary" onClick={() => onUseTemplate(active.id)}>
              <Plus size={14} /> Use for New Bilty
            </button>
            {!active.isDefault && (
              <button type="button" className="btn btn-outline" onClick={setDefault}>
                <Check size={14} /> Set Default
              </button>
            )}
            {templates.length > 1 && (
              <button type="button" className="btn btn-outline" onClick={deleteTemplate} style={{ color: '#dc2626' }}>
                <Trash2 size={14} /> Delete
              </button>
            )}
          </div>
        </div>
      </aside>

      {/* Right Instant Live Paper Preview */}
      <div className="blt-designer-preview">
        <div className="blt-preview-bar no-print">
          <div className="copy-tabs" style={{ margin: 0 }}>
            {(['Consignor', 'Consignee', 'Transporter', 'Driver', 'Office'] as BiltyCopyType[]).map((c) => (
              <button key={c} type="button" className={previewCopy === c ? 'active' : ''} onClick={() => setPreviewCopy(c)}>
                {c}
              </button>
            ))}
          </div>
          <button type="button" className="btn btn-primary btn-sm" onClick={() => window.print()}>
            <Printer size={14} /> Test Print
          </button>
        </div>

        <div className="blt-paper-canvas">
          <BiltyPaperRenderer
            bilty={previewBilty}
            template={active}
            letterhead={letterhead}
            copy={previewCopy}
          />
          {active.paperSize === 'a4-2up' && (
            <div style={{ marginTop: 14, borderTop: '2px dashed #94a3b8', paddingTop: 14 }}>
              <BiltyPaperRenderer
                bilty={previewBilty}
                template={active}
                letterhead={letterhead}
                copy="Driver"
              />
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
