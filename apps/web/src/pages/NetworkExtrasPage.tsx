import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { IdCard, Share2 } from 'lucide-react'
import {
  createCreditNote, fetchCreditNotes, fetchLetterhead, type AuthUser
} from '../api'
import NumericInput from '../components/NumericInput'
import { formatInr } from '../lib/format'
import type { Letterhead } from '../types/documents'

type Tab = 'visiting' | 'notes'

const tabRoutes: Record<Tab, string> = {
  visiting: '/visiting-card',
  notes: '/credit-notes'
}

export default function NetworkExtrasPage({ user, initialTab = 'visiting' }: { user: AuthUser; initialTab?: Tab | 'directory' | 'posts' }) {
  const navigate = useNavigate()
  const resolvedTab: Tab = initialTab === 'notes' ? 'notes' : 'visiting'
  const [tab, setTab] = useState<Tab>(resolvedTab)
  const [notes, setNotes] = useState<Record<string, unknown>[]>([])
  const [letterhead, setLetterhead] = useState<Letterhead | null>(null)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const [noteForm, setNoteForm] = useState({ noteType: 'CREDIT', partyName: '', amount: '', reason: '', reference: '' })

  const openTab = (next: Tab) => {
    setTab(next)
    navigate(tabRoutes[next], { replace: true })
  }

  const load = async () => {
    try {
      const [n, lh] = await Promise.all([fetchCreditNotes(), fetchLetterhead()])
      setNotes(n)
      setLetterhead(lh)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load data')
    }
  }

  useEffect(() => { setTab(resolvedTab) }, [resolvedTab])
  useEffect(() => { void load() }, [])

  return (
    <div className="page-stack">
      <div className="page-heading">
        <div>
          <div className="eyebrow">NETWORK</div>
          <h1>Visiting card & notes</h1>
          <p>Share your company card and issue credit / debit notes.</p>
        </div>
      </div>
      {error && <div className="api-error">{error}</div>}
      <div className="copy-tabs">
        <button type="button" className={tab === 'visiting' ? 'active' : ''} onClick={() => openTab('visiting')}>Visiting card</button>
        <button type="button" className={tab === 'notes' ? 'active' : ''} onClick={() => openTab('notes')}>Credit / Debit notes</button>
      </div>

      {tab === 'visiting' && letterhead && (
        <section className="panel">
          <div className="panel-head"><div><h2>Digital visiting card</h2><p>Share your company card with parties and brokers.</p></div>
            <div style={{ display: 'flex', gap: 8 }}>
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => {
                  const msg =
                    `*${letterhead.name}*\n${user.name} (${user.role.replaceAll('_', ' ')})\n` +
                    `Ph: ${letterhead.phone || '—'} | Email: ${letterhead.email}\n` +
                    `GSTIN: ${letterhead.gstin || '—'}\n${letterhead.address || ''}`
                  window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, '_blank', 'noopener,noreferrer')
                }}
              >
                <Share2 size={15} /> Share WhatsApp
              </button>
              <button className="btn btn-primary" onClick={() => window.print()}><IdCard size={16} /> Print / Save</button>
            </div>
          </div>
          <div className="visiting-card print-sheet" style={{ background: 'linear-gradient(135deg, var(--tw-rail) 0%, var(--tw-primary) 100%)', borderRadius: 16, maxWidth: 480, margin: '20px auto' }}>
            {letterhead.logoUrl && <img className="vc-logo" src={letterhead.logoUrl} alt="" />}
            <div className="vc-brand">{letterhead.productName}</div>
            <h2>{letterhead.name}</h2>
            <p>{user.name} · {user.role.replaceAll('_', ' ')}</p>
            <div className="vc-lines">
              <span>{letterhead.address || 'Address pending'}</span>
              <span>{letterhead.phone || '—'} · {letterhead.email}</span>
              <span>GSTIN: {letterhead.gstin || '—'}</span>
            </div>
            <div className="vc-foot">Transport documents · Fleet · Settlements</div>
          </div>
        </section>
      )}

      {tab === 'notes' && (
        <>
          <section className="panel settings-card">
            <h2>Issue credit / debit note</h2>
            <div className="form-grid">
              <label>Type<select value={noteForm.noteType} onChange={(e) => setNoteForm({ ...noteForm, noteType: e.target.value })}><option value="CREDIT">Credit note</option><option value="DEBIT">Debit note</option></select></label>
              <label>Party *<input value={noteForm.partyName} onChange={(e) => setNoteForm({ ...noteForm, partyName: e.target.value })} /></label>
              <label>Amount (₹) *<NumericInput mode="decimal" required value={noteForm.amount} onChange={(amount) => setNoteForm({ ...noteForm, amount })} placeholder="0" /></label>
              <label>Reference<input value={noteForm.reference} onChange={(e) => setNoteForm({ ...noteForm, reference: e.target.value })} /></label>
              <label className="full">Reason<input value={noteForm.reason} onChange={(e) => setNoteForm({ ...noteForm, reason: e.target.value })} /></label>
            </div>
            <button className="btn btn-primary" style={{ marginTop: 14 }} disabled={saving} onClick={() => void (async () => {
              setSaving(true); setError('')
              try { await createCreditNote({ ...noteForm, amount: Number(noteForm.amount || 0) }); await load() }
              catch (err) { setError(err instanceof Error ? err.message : 'Failed') }
              finally { setSaving(false) }
            })()}>Save note</button>
          </section>
          <section className="panel data-panel"><div className="table-wrap"><table>
            <thead><tr><th>NOTE</th><th>TYPE</th><th>PARTY</th><th>AMOUNT</th><th>REASON</th><th>DATE</th></tr></thead>
            <tbody>{notes.map((n) => <tr key={String(n.id)}><td className="id-cell">{String(n.noteNumber)}</td><td>{String(n.noteType)}</td><td>{String(n.partyName)}</td><td className="amount">{formatInr(Number(n.amount))}</td><td>{String(n.reason || '—')}</td><td>{String(n.noteDate || '—')}</td></tr>)}</tbody>
          </table></div></section>
        </>
      )}
    </div>
  )
}
