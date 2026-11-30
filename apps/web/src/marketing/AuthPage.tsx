import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import { Truck } from 'lucide-react'
import { login, registerCompany, type AuthUser } from '../api'
import NumericInput from '../components/NumericInput'
import { validateRegistration } from '../lib/validation'
import './marketing.css'

export default function AuthPage({ onSuccess }: { onSuccess: (user: AuthUser) => void }) {
  const location = useLocation()
  const navigate = useNavigate()
  const initialTab = location.pathname.includes('register') ? 'register' : 'login'
  const [tab, setTab] = useState<'login' | 'register'>(initialTab)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [companyName, setCompanyName] = useState('')
  const [adminName, setAdminName] = useState('')
  const [phone, setPhone] = useState('')
  const [logoUrl, setLogoUrl] = useState<string | null>(null)
  const [error, setError] = useState('')
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    setTab(location.pathname.includes('register') ? 'register' : 'login')
  }, [location.pathname])

  const switchTab = (next: 'login' | 'register') => {
    setTab(next)
    setError('')
    setFieldErrors({})
    navigate(next === 'login' ? '/login' : '/register', { replace: true })
  }

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    setFieldErrors({})
    try {
      if (tab === 'login') {
        if (!email.trim() || !password) {
          setError('Enter your work email and password.')
          return
        }
        onSuccess(await login(email.trim(), password))
        {
          const plan = new URLSearchParams(location.search).get('plan')
          navigate(plan ? `/settings?pay=${encodeURIComponent(plan)}` : '/', { replace: true })
        }
        return
      }

      const errors = validateRegistration({ companyName, adminName, email, phone, password, confirmPassword })
      if (Object.keys(errors).length) {
        setFieldErrors(errors)
        setError(Object.values(errors)[0] || 'Please fix the highlighted fields.')
        return
      }
      onSuccess(await registerCompany({
        companyName: companyName.trim(),
        adminName: adminName.trim(),
        email: email.trim(),
        password,
        phone,
        logoUrl
      }))
      {
        const plan = new URLSearchParams(location.search).get('plan')
        navigate(plan ? `/settings?pay=${encodeURIComponent(plan)}` : '/', { replace: true })
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed')
    } finally {
      setLoading(false)
    }
  }

  const onLogoPick = async (file?: File | null) => {
    if (!file) return
    try {
      const { fileToLogoDataUrl } = await import('../lib/image')
      setLogoUrl(await fileToLogoDataUrl(file))
      setError('')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not process logo')
    }
  }

  return (
    <div className="tw-auth">
      <div className="tw-auth-wrap">
        <section className="tw-auth-brand">
          <div>
            <div className="tw-logo" style={{ color: '#fff' }}>
              <span className="tw-logo-mark"><Truck size={16} /></span>
              <b style={{ color: '#fff' }}>TRANS<span>WEB</span></b>
            </div>
            <div className="tw-auth-kicker" style={{ marginTop: 28 }}>LR · BILLING · FLEET · NETWORK</div>
            <h1>Your transport desk, online.</h1>
            <p>Create bilty, loading slips, hiring notes and invoices from any browser — print-ready and saved to your company workspace.</p>
            <ul>
              <li>Web Lorry Receipts with multi-copy print</li>
              <li>Invoice from LRs, receipts and ledgers</li>
              <li>Fleet, parties and SIM tracking</li>
            </ul>
          </div>
          <Link to="/" className="tw-auth-back">← Back to website</Link>
        </section>

        <form className="tw-auth-panel" onSubmit={onSubmit} noValidate>
          <div className="tw-auth-tabs">
            <button type="button" className={tab === 'login' ? 'active' : ''} onClick={() => switchTab('login')}>Sign in</button>
            <button
              type="button"
              className={tab === 'register' ? 'active' : ''}
              onClick={() => { switchTab('register'); setEmail(''); setPassword(''); setConfirmPassword('') }}
            >
              Create company
            </button>
          </div>

          {tab === 'login' ? (
            <>
              <h1>Welcome back</h1>
              <p>Sign in with your company account.</p>
              <label>Work email *<input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="username" placeholder="you@company.com" /></label>
              <label>Password *<input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={8} autoComplete="current-password" /></label>
            </>
          ) : (
            <>
              <h1>Register your transport company</h1>
              <p>Create a company workspace with validated admin login.</p>
              <label>Company / transport business name *<input value={companyName} onChange={(e) => setCompanyName(e.target.value)} required placeholder="e.g. ABC Transport Services" />
                {fieldErrors.companyName && <small className="field-error">{fieldErrors.companyName}</small>}
              </label>
              <label>Admin full name *<input value={adminName} onChange={(e) => setAdminName(e.target.value.replace(/[^A-Za-z .']/g, ''))} required placeholder="Your name" />
                {fieldErrors.adminName && <small className="field-error">{fieldErrors.adminName}</small>}
              </label>
              <label>Work email *<input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required placeholder="admin@company.com" autoComplete="email" />
                {fieldErrors.email && <small className="field-error">{fieldErrors.email}</small>}
              </label>
              <label>Mobile number * (10 digits)
                <NumericInput mode="phone" value={phone} onChange={setPhone} required placeholder="9876543210" />
                {fieldErrors.phone && <small className="field-error">{fieldErrors.phone}</small>}
              </label>
              <label>Create password *<input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={8} placeholder="Min 8 chars, letters + numbers" autoComplete="new-password" />
                {fieldErrors.password && <small className="field-error">{fieldErrors.password}</small>}
              </label>
              <label>Confirm password *<input type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} required minLength={8} placeholder="Re-enter password" autoComplete="new-password" />
                {fieldErrors.confirmPassword && <small className="field-error">{fieldErrors.confirmPassword}</small>}
              </label>
              <div className="logo-uploader compact">
                <div className="logo-preview-box">
                  {logoUrl ? <img src={logoUrl} alt="Company logo preview" /> : <span>Logo</span>}
                </div>
                <div className="logo-uploader-actions">
                  <label className="btn-outline" style={{ cursor: 'pointer' }}>
                    Upload company logo
                    <input type="file" accept="image/png,image/jpeg,image/webp" hidden onChange={(e) => void onLogoPick(e.target.files?.[0])} />
                  </label>
                  {logoUrl && <button type="button" className="btn-outline" onClick={() => setLogoUrl(null)}>Remove</button>}
                  <small>Optional · shows on LR print &amp; visiting card</small>
                </div>
              </div>
            </>
          )}

          {error && <div className="login-error">{error}</div>}
          <button className="tw-auth-submit" type="submit" disabled={loading}>
            {loading ? 'Please wait…' : tab === 'login' ? 'Sign in to workspace →' : 'Create company account →'}
          </button>
          <small className="login-hint">{tab === 'login' ? 'New transporter? Switch to Create company.' : 'Already registered? Switch to Sign in.'}</small>
        </form>
      </div>
    </div>
  )
}
