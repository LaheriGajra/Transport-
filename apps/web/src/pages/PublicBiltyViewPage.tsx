import { useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, Printer, Share2 } from 'lucide-react'
import BiltyPaperRenderer from '../components/bilty/BiltyPaperRenderer'
import { BILTY_FORMAT_META, calcChargesSummary, loadFullBilties, loadTemplates } from '../lib/biltyStore'
import type { BiltyCopyType } from '../types/bilty'

export default function PublicBiltyViewPage() {
  const { lrNumber } = useParams()
  const decoded = decodeURIComponent(lrNumber || '')
  const [copy, setCopy] = useState<BiltyCopyType>('Consignee')

  const templates = useMemo(() => loadTemplates(), [])
  const bilties = useMemo(() => loadFullBilties(), [])
  const bilty = useMemo(
    () =>
      bilties.find((b) => b.lrNumber.toLowerCase() === decoded.toLowerCase() || b.id === decoded) ??
      null,
    [bilties, decoded]
  )

  const template = useMemo(
    () => templates.find((t) => t.id === bilty?.templateId) ?? templates[0],
    [templates, bilty]
  )

  if (!bilty) {
    return (
      <div className="tw-boot-screen" style={{ padding: 24 }}>
        <div className="tw-boot-card" style={{ maxWidth: 420, textAlign: 'center' }}>
          <b>Bilty Not Found</b>
          <small>No consignment found for reference “{decoded || '—'}”.</small>
          <Link to="/bilty" className="btn btn-primary" style={{ marginTop: 12 }}>
            <ArrowLeft size={14} /> Open Bilty Studio
          </Link>
        </div>
      </div>
    )
  }

  const shareWhatsapp = () => {
    const s = calcChargesSummary(bilty.charges)
    const msg =
      `*${BILTY_FORMAT_META[bilty.formatType].label.toUpperCase()}*\n` +
      `LR No: *${bilty.lrNumber}* (${bilty.issueDate})\n` +
      `Route: ${bilty.origin} → ${bilty.destination}\n` +
      `Truck: ${bilty.vehicleNumber} · Status: ${bilty.status}\n` +
      `Total Freight: ₹${s.netPayable.toLocaleString('en-IN')}\n` +
      `View Online: ${window.location.href}`
    window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, '_blank', 'noopener,noreferrer')
  }

  return (
    <div style={{ minHeight: '100vh', background: 'var(--tw-bg, #f6f7f4)', padding: '24px 16px 48px' }}>
      <div style={{ maxWidth: 1020, margin: '0 auto', display: 'grid', gap: 16 }}>
        <div
          className="no-print"
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
            background: '#fff',
            border: '1px solid #e2e8f0',
            borderRadius: 12,
            padding: '12px 16px'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <Link to="/bilty" className="btn btn-outline btn-sm">
              <ArrowLeft size={14} /> Back
            </Link>
            <div>
              <b style={{ fontSize: 15, color: '#0f172a', display: 'block' }}>{bilty.lrNumber}</b>
              <small style={{ fontSize: 12, color: '#64748b' }}>
                {BILTY_FORMAT_META[bilty.formatType].label} · {bilty.origin} → {bilty.destination}
              </small>
            </div>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            <div className="copy-tabs" style={{ margin: 0 }}>
              {(['Consignor', 'Consignee', 'Transporter', 'Driver', 'Office'] as BiltyCopyType[]).map((c) => (
                <button key={c} type="button" className={copy === c ? 'active' : ''} onClick={() => setCopy(c)}>
                  {c}
                </button>
              ))}
            </div>
            <button type="button" className="btn btn-outline btn-sm" onClick={shareWhatsapp}>
              <Share2 size={14} /> WhatsApp
            </button>
            <button type="button" className="btn btn-primary btn-sm" onClick={() => window.print()}>
              <Printer size={14} /> Print / PDF
            </button>
          </div>
        </div>

        <BiltyPaperRenderer
          bilty={bilty}
          template={template}
          letterhead={null}
          copy={copy}
        />
      </div>
    </div>
  )
}
