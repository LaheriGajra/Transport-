import { useEffect, useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Eye,
  EyeOff,
  FileText,
  Globe,
  ImagePlus,
  ShieldCheck,
  Sparkles,
  Trash2,
  Truck
} from 'lucide-react'
import { login, registerCompany, type AuthUser } from '../api'
import NumericInput from '../components/NumericInput'
import { THEME_OPTIONS, getThemeForUser, setThemeForUser, type AppThemeId } from '../lib/theme'
import { validateRegistration } from '../lib/validation'
import './marketing.css'

export default function AuthPage({ onSuccess }: { onSuccess: (user: AuthUser) => void }) {
  const location = useLocation()
  const navigate = useNavigate()
  const initialTab = location.pathname.includes('register') ? 'register' : 'login'
  const [tab, setTab] = useState<'login' | 'register'>(initialTab)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPass, setShowPass] = useState(false)
  const [confirmPassword, setConfirmPassword] = useState('')
  const [companyName, setCompanyName] = useState('')
  const [adminName, setAdminName] = useState('')
  const [phone, setPhone] = useState('')
  const [logoUrl, setLogoUrl] = useState<string | null>(null)
  const [error, setError] = useState('')
  const [selectedTheme, setSelectedTheme] = useState<AppThemeId>(() => getThemeForUser())
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    setTab(location.pathname.includes('register') ? 'register' : 'login')
  }, [location.pathname])

  const pickTheme = (next: AppThemeId) => {
    setSelectedTheme(next)
    setThemeForUser(next, email || null)
  }

  const switchTab = (next: 'login' | 'register') => {
    setTab(next)
    setError('')
    setFieldErrors({})
    navigate(next === 'login' ? '/login' : '/register', { replace: true })
  }

  const fillDemo = () => {
    setEmail('demo@onevision.in')
    setPassword('Demo@123')
    setError('')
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
        const loggedIn = await login(email.trim(), password)
        setThemeForUser(selectedTheme, loggedIn.email)
        onSuccess(loggedIn)
        const plan = new URLSearchParams(location.search).get('plan')
        navigate(plan ? `/settings?pay=${encodeURIComponent(plan)}` : '/', { replace: true })
        return
      }

      const errors = validateRegistration({ companyName, adminName, email, phone, password, confirmPassword })
      if (Object.keys(errors).length) {
        setFieldErrors(errors)
        setError(Object.values(errors)[0] || 'Please fix the highlighted fields.')
        return
      }
      const registered = await registerCompany({
        companyName: companyName.trim(),
        adminName: adminName.trim(),
        email: email.trim(),
        password,
        phone,
        logoUrl
      })
      setThemeForUser(selectedTheme, registered.email)
      onSuccess(registered)
      const plan = new URLSearchParams(location.search).get('plan')
      navigate(plan ? `/settings?pay=${encodeURIComponent(plan)}` : '/', { replace: true })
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
    <div className="tw-auth-v2">
      <div className="tw-auth-v2-bg" aria-hidden>
        <span className="orb a" />
        <span className="orb b" />
        <div className="grid-pattern" />
      </div>

      <div className="tw-auth-v2-shell">
        {/* Left Luxury Brand Showcase Panel */}
        <aside className="tw-auth-v2-brand">
          <div className="tw-auth-v2-top">
            <Link to="/" className="tw-auth-v2-logo">
              <span className="mark"><Truck size={18} /></span>
              <b>Trans<span>Web</span></b>
            </Link>
            <Link to="/" className="tw-auth-v2-home">
              <ArrowLeft size={14} /> Back to Home
            </Link>
          </div>

          <div className="tw-auth-v2-hero">
            <span className="tw-auth-v2-pill"><Sparkles size={12} /> 3D TRANSPORT OPERATING SYSTEM</span>
            <h1>Run your entire transport desk from one live workspace.</h1>
            <p>
              From multi-format Bilties and Gate Slips to GST invoicing, Party Khata, Digital POD signatures, and real-time 3D India fleet tracking.
            </p>

            <div className="tw-auth-v2-features">
              <div>
                <span><FileText size={16} /></span>
                <div><b>5 Legal Bilty Formats</b><small>FTL, Part Load, Corporate GST, Reefer &amp; EXIM Container</small></div>
              </div>
              <div>
                <span><Globe size={16} /></span>
                <div><b>Live 3D Command Tower</b><small>Track India highway corridors &amp; inspect 3D trucks</small></div>
              </div>
              <div>
                <span><ShieldCheck size={16} /></span>
                <div><b>GST, TDS &amp; Trip P&amp;L</b><small>RCM 5% / FC 12%, TDS 194C, running khata &amp; backups</small></div>
              </div>
            </div>
          </div>

          <div className="tw-auth-v2-stats">
            <div><b>26</b><small>Workspace modules</small></div>
            <div><b>13</b><small>India freight hubs</small></div>
            <div><b>5</b><small>Bilty formats</small></div>
          </div>
        </aside>

        {/* Right Crisp Form Panel */}
        <section className="tw-auth-v2-formwrap">
          <form className="tw-auth-v2-form" onSubmit={(e) => void onSubmit(e)} noValidate>
            <div className="tw-auth-v2-tabs" role="tablist">
              <button type="button" className={tab === 'login' ? 'active' : ''} onClick={() => switchTab('login')}>
                Sign in
              </button>
              <button
                type="button"
                className={tab === 'register' ? 'active' : ''}
                onClick={() => { switchTab('register'); setEmail(''); setPassword(''); setConfirmPassword('') }}
              >
                Create company
              </button>
            </div>

            <div className="tw-auth-v2-head">
              <h2>{tab === 'login' ? 'Welcome back' : 'Create your workspace'}</h2>
              <p>
                {tab === 'login'
                  ? 'Sign in to continue to your live transport command desk.'
                  : 'Register your transport business in under a minute.'}
              </p>
            </div>

            {tab === 'login' ? (
              <div className="tw-auth-v2-fields">
                <label>
                  Work email
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    autoComplete="username"
                    placeholder="demo@onevision.in"
                  />
                </label>

                <label>
                  Password
                  <div className="tw-pass-wrap">
                    <input
                      type={showPass ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                      minLength={8}
                      autoComplete="current-password"
                      placeholder="Enter your password"
                    />
                    <button
                      type="button"
                      className="tw-pass-eye"
                      aria-label={showPass ? 'Hide password' : 'Show password'}
                      onClick={() => setShowPass((v) => !v)}
                    >
                      {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                </label>

                <div className="tw-auth-demo-strip">
                  <div>
                    <small>Demo credentials</small>
                    <code>demo@onevision.in · Demo@123</code>
                  </div>
                  <button type="button" className="btn-fill-demo" onClick={fillDemo}>
                    Auto-fill
                  </button>
                </div>
              </div>
            ) : (
              <div className="tw-auth-v2-grid">
                <label className="full">
                  Company / transport business name *
                  <input
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    required
                    placeholder="e.g. One Vision Transport Services"
                  />
                  {fieldErrors.companyName && <small className="field-error">{fieldErrors.companyName}</small>}
                </label>

                <label>
                  Admin full name *
                  <input
                    value={adminName}
                    onChange={(e) => setAdminName(e.target.value.replace(/[^A-Za-z .']/g, ''))}
                    required
                    placeholder="Your full name"
                  />
                  {fieldErrors.adminName && <small className="field-error">{fieldErrors.adminName}</small>}
                </label>

                <label>
                  Mobile (10 digits) *
                  <NumericInput mode="phone" value={phone} onChange={setPhone} required placeholder="9876543210" />
                  {fieldErrors.phone && <small className="field-error">{fieldErrors.phone}</small>}
                </label>

                <label className="full">
                  Work email *
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    placeholder="admin@company.com"
                    autoComplete="email"
                  />
                  {fieldErrors.email && <small className="field-error">{fieldErrors.email}</small>}
                </label>

                <label>
                  Password *
                  <div className="tw-pass-wrap">
                    <input
                      type={showPass ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                      minLength={8}
                      placeholder="Min 8 chars"
                      autoComplete="new-password"
                    />
                    <button type="button" className="tw-pass-eye" onClick={() => setShowPass((v) => !v)}>
                      {showPass ? <EyeOff size={15} /> : <Eye size={15} />}
                    </button>
                  </div>
                  {fieldErrors.password && <small className="field-error">{fieldErrors.password}</small>}
                </label>

                <label>
                  Confirm password *
                  <input
                    type={showPass ? 'text' : 'password'}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    required
                    minLength={8}
                    placeholder="Re-enter password"
                    autoComplete="new-password"
                  />
                  {fieldErrors.confirmPassword && <small className="field-error">{fieldErrors.confirmPassword}</small>}
                </label>

                <div className="tw-auth-logo-row full">
                  <div className="tw-auth-logo-box">
                    {logoUrl ? <img src={logoUrl} alt="Logo" /> : <ImagePlus size={18} />}
                  </div>
                  <div>
                    <label className="tw-auth-upload-btn">
                      {logoUrl ? 'Change company logo' : 'Upload company logo (optional)'}
                      <input type="file" accept="image/png,image/jpeg,image/webp" hidden onChange={(e) => void onLogoPick(e.target.files?.[0])} />
                    </label>
                    <small>Appears on printed Bilties, GST Invoices &amp; Visiting Card</small>
                  </div>
                  {logoUrl && (
                    <button type="button" className="tw-auth-rm-btn" onClick={() => setLogoUrl(null)} title="Remove logo">
                      <Trash2 size={14} />
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* Live Theme Selector — instantly repaints the entire page */}
            <div className="tw-auth-v2-themes">
              <div className="tw-auth-v2-themes-head">
                <span>Workspace theme</span>
                <small>Saved to your account</small>
              </div>
              <div className="tw-auth-v2-swatches">
                {THEME_OPTIONS.map((opt) => {
                  const active = selectedTheme === opt.id
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      className={`tw-auth-swatch ${active ? 'active' : ''}`}
                      onClick={() => pickTheme(opt.id)}
                    >
                      <span className="dots">
                        <i style={{ background: opt.rail }} />
                        <i style={{ background: opt.primary }} />
                        <i style={{ background: opt.accent }} />
                      </span>
                      <b>{opt.label.split(' ')[1] || opt.label}</b>
                      {active && <Check size={13} className="chk" />}
                    </button>
                  )
                })}
              </div>
            </div>

            {error && <div className="tw-auth-v2-error">{error}</div>}

            <button className="tw-auth-v2-submit" type="submit" disabled={loading}>
              <span>{loading ? 'Please wait…' : tab === 'login' ? 'Sign in to workspace' : 'Create company workspace'}</span>
              {!loading && <ArrowRight size={16} />}
            </button>

            <p className="tw-auth-v2-switch">
              {tab === 'login' ? (
                <>New transport company? <button type="button" onClick={() => switchTab('register')}>Create workspace</button></>
              ) : (
                <>Already have an account? <button type="button" onClick={() => switchTab('login')}>Sign in</button></>
              )}
            </p>
          </form>
        </section>
      </div>
    </div>
  )
}
