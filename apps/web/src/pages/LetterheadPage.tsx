import { useEffect, useRef, useState } from 'react'
import { ImagePlus, Trash2 } from 'lucide-react'
import { fetchLetterhead, updateLetterhead, type AuthUser } from '../api'
import NumericInput from '../components/NumericInput'
import { fileToLogoDataUrl } from '../lib/image'
import { isValidGstin, isValidIndianMobile } from '../lib/validation'
import type { Letterhead } from '../types/documents'

export default function LetterheadPage({ user, onLogoChange }: { user: AuthUser; onLogoChange?: (logoUrl: string | null) => void }) {
  const [form, setForm] = useState<Partial<Letterhead>>({})
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const fileRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    void (async () => {
      try {
        setForm(await fetchLetterhead())
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load letterhead')
      }
    })()
  }, [])

  const onPickLogo = async (file?: File | null) => {
    if (!file) return
    setError('')
    try {
      const logoUrl = await fileToLogoDataUrl(file)
      setForm((old) => ({ ...old, logoUrl }))
      setMessage('Logo ready — click Save letterhead to apply it on documents.')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not process logo')
    }
  }

  const onSave = async () => {
    if (form.phone && !isValidIndianMobile(form.phone)) {
      setError('Phone must be a valid 10-digit mobile number')
      return
    }
    if (form.gstin && !isValidGstin(form.gstin)) {
      setError('Enter a valid GSTIN or leave it blank')
      return
    }
    setSaving(true)
    setError('')
    setMessage('')
    try {
      const saved = await updateLetterhead(form)
      setForm(saved)
      onLogoChange?.(saved.logoUrl ?? null)
      setMessage('Letterhead saved. Logo and company details will appear on printed LRs and receipts.')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save letterhead')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="page-stack">
      <div className="page-heading">
        <div>
          <div className="eyebrow">ADMINISTRATION</div>
          <h1>Company letterhead</h1>
          <p>Upload your transport company logo and details for Lorry Receipts, invoices and payment documents.</p>
        </div>
      </div>
      {error && <div className="api-error">{error}</div>}
      {message && <div className="demo-note"><span>{message}</span></div>}
      <div className="settings-grid">
        <section className="panel settings-card">
          <h2>Letterhead profile</h2>
          <p>Signed in as {user.name}</p>

          <div className="logo-uploader">
            <div className="logo-preview-box">
              {form.logoUrl
                ? <img src={form.logoUrl} alt="Company logo" />
                : <span>No logo</span>}
            </div>
            <div className="logo-uploader-actions">
              <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp" hidden onChange={(e) => void onPickLogo(e.target.files?.[0])} />
              <button type="button" className="btn btn-outline" onClick={() => fileRef.current?.click()}>
                <ImagePlus size={15} /> {form.logoUrl ? 'Change logo' : 'Upload logo'}
              </button>
              {form.logoUrl && (
                <button type="button" className="btn btn-outline" onClick={() => setForm({ ...form, logoUrl: null })}>
                  <Trash2 size={15} /> Remove
                </button>
              )}
              <small>PNG / JPG / WebP. Auto-resized for documents.</small>
            </div>
          </div>

          <label>Company name<input value={form.name ?? ''} onChange={(e) => setForm({ ...form, name: e.target.value })} /></label>
          <label>Phone (10 digits)<NumericInput mode="phone" value={form.phone ?? ''} onChange={(phone) => setForm({ ...form, phone })} placeholder="9876543210" /></label>
          <label>GSTIN<input value={form.gstin ?? ''} onChange={(e) => setForm({ ...form, gstin: e.target.value.toUpperCase().replace(/[^0-9A-Z]/g, '').slice(0, 15) })} maxLength={15} /></label>
          <label>Address<textarea value={form.address ?? ''} onChange={(e) => setForm({ ...form, address: e.target.value })} /></label>
          <label>Product name<input value={form.productName ?? ''} onChange={(e) => setForm({ ...form, productName: e.target.value })} /></label>
          <label>Footer / declaration note<textarea value={form.letterheadNote ?? ''} onChange={(e) => setForm({ ...form, letterheadNote: e.target.value })} /></label>
          <button className="btn btn-primary" disabled={saving} onClick={() => void onSave()}>
            {saving ? 'Saving…' : 'Save letterhead'}
          </button>
        </section>
        <section className="panel settings-card">
          <h2>Print preview</h2>
          <div className="lrpaper" style={{ padding: 16 }}>
            <div className="lr-top">
              <div className="lr-brand-block">
                {form.logoUrl && <img className="lr-logo" src={form.logoUrl} alt="" />}
                <div>
                  <div className="lr-company">{form.name || 'Company name'}</div>
                  <div>{form.address || 'Address'}</div>
                  <div>Phone: {form.phone || '—'} · GSTIN: {form.gstin || '—'}</div>
                </div>
              </div>
            </div>
            <div className="lr-declaration" style={{ marginTop: 16 }}>{form.letterheadNote || 'Declaration note appears here.'}</div>
            <div className="lr-foot">{form.productName || 'TransWeb'}</div>
          </div>
        </section>
      </div>
    </div>
  )
}
