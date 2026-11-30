import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet } from 'react-router-dom'
import { Menu, Truck, X } from 'lucide-react'
import './marketing.css'

const nav = [
  { to: '/features', label: 'Features' },
  { to: '/products', label: 'Product' },
  { to: '/services', label: 'Services' },
  { to: '/plans', label: 'Plans' },
  { to: '/faq', label: 'FAQ' }
]

export default function MarketingLayout() {
  const [open, setOpen] = useState(false)
  const close = () => setOpen(false)

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close()
    }
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = ''
      window.removeEventListener('keydown', onKey)
    }
  }, [open])

  return (
    <div className="tw-mkt">
      <header className={`tw-top${open ? ' is-open' : ''}`}>
        <Link to="/" className="tw-logo" onClick={close}>
          <span className="tw-logo-mark"><Truck size={16} /></span>
          <b>TRANS<span>WEB</span></b>
        </Link>

        <nav className="tw-nav" aria-label="Primary">
          {nav.map((item) => (
            <NavLink key={item.to} to={item.to} className={({ isActive }) => (isActive ? 'active' : undefined)}>
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="tw-top-actions">
          <Link to="/login" className="tw-btn tw-btn-ghost">Sign in</Link>
          <Link to="/register" className="tw-btn tw-btn-primary tw-btn-desktop">Create company</Link>
          <button
            type="button"
            className="tw-menu-btn"
            aria-expanded={open}
            aria-controls="tw-mobile-nav"
            aria-label={open ? 'Close menu' : 'Open menu'}
            onClick={() => setOpen((v) => !v)}
          >
            {open ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>
      </header>

      {open && (
        <>
          <button type="button" className="tw-nav-backdrop" aria-label="Close menu" onClick={close} />
          <div id="tw-mobile-nav" className="tw-nav-mobile" role="dialog" aria-modal="true" aria-label="Menu">
            <div className="tw-nav-mobile-head">
              <b>Menu</b>
              <button type="button" className="tw-nav-close" aria-label="Close menu" onClick={close}>
                <X size={18} />
              </button>
            </div>
            {nav.map((item) => (
              <NavLink key={item.to} to={item.to} onClick={close} className={({ isActive }) => (isActive ? 'active' : undefined)}>
                {item.label}
              </NavLink>
            ))}
            <div className="tw-nav-mobile-actions">
              <Link to="/login" className="tw-btn tw-btn-ghost" onClick={close}>Sign in</Link>
              <Link to="/register" className="tw-btn tw-btn-primary" onClick={close}>Create company</Link>
            </div>
          </div>
        </>
      )}

      <main className="tw-main">
        <Outlet />
      </main>

      <footer className="tw-foot">
        <div className="tw-foot-grid">
          <div>
            <b>TransWeb</b>
            <p>Digital bilty, invoices, hiring notes, ledgers and SIM tracking — one web desk built for transporters across India.</p>
          </div>
          <div>
            <b>Explore</b>
            <Link to="/features">Features</Link>
            <Link to="/products">Product</Link>
            <Link to="/services">Services</Link>
            <Link to="/enterprise">Enterprise</Link>
            <Link to="/faq">FAQ</Link>
          </div>
          <div>
            <b>Account</b>
            <Link to="/login">Transporter login</Link>
            <Link to="/register">Create company</Link>
            <Link to="/plans">Plans</Link>
          </div>
        </div>
        <div className="tw-foot-copy">© {new Date().getFullYear()} TransWeb — Built for transporters in India</div>
      </footer>
    </div>
  )
}
