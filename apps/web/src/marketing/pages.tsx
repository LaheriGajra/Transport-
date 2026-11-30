import { Link, useParams } from 'react-router-dom'
import { FileText, MapPin, ShieldCheck, Truck, Users } from 'lucide-react'
import {
  faqItems, marketingCerts, marketingFeatures, marketingPlans, marketingReviews
} from './content'
import { getProduct, products } from './products'
import HeroPreview from './HeroPreview'

const homeModules = [
  ['Lorry Receipt / Bilty', 'Print-ready multi-copy LR with party, truck and freight'],
  ['Invoice & ledger', 'Bill unbilled LRs and keep party / supplier accounts'],
  ['Loading & hiring', 'Gate slips, truck notes and transit memos in one flow'],
  ['SIM tracking', 'Consent-based vehicle location on the same desk'],
  ['Branches & roles', 'Sub-users, attendance and date-range reports'],
  ['E-way on bilty', 'Store EWB and fetch-fill when your GSP is connected']
]

export function HomePage() {
  return (
    <>
      <section className="tw-hero">
        <div className="tw-hero-atmosphere" aria-hidden>
          <span className="tw-hero-road" />
          <span className="tw-hero-road tw-hero-road-2" />
          <span className="tw-hero-orb" />
        </div>
        <div className="tw-hero-inner">
          <div className="tw-hero-copy">
            <p className="tw-brand-hero">TRANS<span>WEB</span></p>
            <h1>Bilty to billing for transporters.</h1>
            <p>One browser desk for LR, invoices, hiring notes, ledgers and tracking — built for India routes.</p>
            <div className="tw-hero-ctas">
              <Link to="/register" className="tw-btn tw-btn-primary tw-btn-lg">Start free workspace</Link>
              <Link to="/login" className="tw-btn tw-btn-light tw-btn-lg">Transporter login</Link>
            </div>
          </div>
          <HeroPreview />
        </div>
      </section>

      <section className="tw-band tw-band-tight">
        <div className="tw-wrap">
          <div className="tw-trust-inline">
            {marketingCerts.map((c) => (
              <span key={c.title}><b>{c.title}</b>{c.sub}</span>
            ))}
          </div>
        </div>
      </section>

      <section className="tw-band">
        <div className="tw-wrap">
          <div className="tw-band-head">
            <h2>How transporters use TransWeb</h2>
            <p>From first LR to party settlement — without juggling WhatsApp folders and Excel.</p>
          </div>
          <div className="tw-steps">
            <article>
              <em>01</em>
              <h3>Register your company</h3>
              <p>Create a workspace, add logo and letterhead, invite ops and accounts staff.</p>
            </article>
            <article>
              <em>02</em>
              <h3>Issue documents</h3>
              <p>Generate bilty, loading slip, hiring note, invoice and receipts in your design.</p>
            </article>
            <article>
              <em>03</em>
              <h3>Settle &amp; track</h3>
              <p>Run ledgers, reports and SIM tracking when your LBS API is connected.</p>
            </article>
          </div>
        </div>
      </section>

      <section className="tw-band tw-band-soft">
        <div className="tw-wrap">
          <div className="tw-band-head">
            <h2>Everything on your transporter desk</h2>
            <p>One login for documents, network, billing and fleet ops.</p>
          </div>
          <div className="tw-modules">
            {homeModules.map(([title, sub]) => (
              <article key={title}>
                <h3>{title}</h3>
                <p>{sub}</p>
              </article>
            ))}
          </div>
          <div className="tw-cta-row" style={{ marginTop: 28 }}>
            <Link to="/features" className="tw-btn tw-btn-ghost">See all features</Link>
            <Link to="/plans" className="tw-btn tw-btn-navy">View plans</Link>
          </div>
        </div>
      </section>

      <section className="tw-band">
        <div className="tw-wrap tw-split">
          <div className="tw-band-head">
            <h2>Built for transport offices</h2>
            <p>{products[0]?.summary}</p>
            <ul className="tw-check-list">
              {(products[0]?.highlights ?? []).map((h) => <li key={h}>{h}</li>)}
            </ul>
            <div className="tw-cta-row">
              <Link to="/register" className="tw-btn tw-btn-primary">Create company</Link>
              <Link to="/products" className="tw-btn tw-btn-ghost">Product details</Link>
            </div>
          </div>
          <aside className="tw-split-panel">
            <Truck size={40} strokeWidth={1.4} />
            <small>For transporters</small>
            <b>{products[0]?.tagline}</b>
            <p>Web workspace · print-ready docs · India routes</p>
          </aside>
        </div>
      </section>

      <section className="tw-band tw-band-soft">
        <div className="tw-wrap">
          <div className="tw-band-head">
            <h2>Trusted by transport teams</h2>
            <p>What operators say about running documents on TransWeb.</p>
          </div>
          <div className="tw-reviews">
            {marketingReviews.slice(0, 3).map((r) => (
              <blockquote key={r.name}>
                <p>“{r.text}”</p>
                <footer><b>{r.name}</b> · {r.rating}</footer>
              </blockquote>
            ))}
          </div>
        </div>
      </section>

      <section className="tw-cta">
        <div>
          <p className="tw-cta-brand">TRANS<span>WEB</span></p>
          <h2>Open your transporter desk today</h2>
          <p>Register the company, sign in, and create your first Lorry Receipt in minutes.</p>
        </div>
        <div className="tw-cta-row">
          <Link to="/plans" className="tw-btn tw-btn-light">View plans</Link>
          <Link to="/register" className="tw-btn tw-btn-primary">Get started</Link>
        </div>
      </section>
    </>
  )
}

export function FeaturesPage() {
  return (
    <div className="tw-wrap">
      <div className="tw-page-hero">
        <p className="tw-eyebrow">TransWeb</p>
        <h1>Features</h1>
        <p>Transport documents, accounts and SIM tracking in one web workspace.</p>
      </div>
      <section className="tw-band" style={{ paddingTop: 12 }}>
        <div className="tw-pillars">
          <article><FileText size={22} /><h3>Transport documents</h3><p>LR/Bilty, invoice, loading slip, quotation, POD, transit pass, credit/debit notes.</p></article>
          <article><MapPin size={22} /><h3>SIM based tracking</h3><p>Send a free consent link — the map shows the driver’s real live GPS.</p></article>
          <article><ShieldCheck size={22} /><h3>Users &amp; branches</h3><p>Sub-users with roles across multiple branches from one company login.</p></article>
        </div>
        <div className="tw-feature-list">
          {marketingFeatures.map((f) => (
            <article key={f.title}>
              <h3>{f.title}</h3>
              <p>{f.blurb}</p>
            </article>
          ))}
        </div>
      </section>
    </div>
  )
}

export function ProductsPage() {
  return (
    <div className="tw-wrap">
      <div className="tw-page-hero">
        <p className="tw-eyebrow">TransWeb</p>
        <h1>Our product</h1>
        <p>Transporter workspace for documents, billing, network and tracking on the web.</p>
      </div>
      <section className="tw-band" style={{ paddingTop: 12 }}>
        {products.map((p) => (
          <div className="tw-product" key={p.key}>
            <div>
              <h3>{p.name}</h3>
              <p>{p.summary}</p>
              <ul>
                {p.highlights.map((h) => <li key={h}>{h}</li>)}
              </ul>
              <div className="tw-cta-row">
                <Link to={p.href} className="tw-btn tw-btn-ghost">Details</Link>
                <Link to={p.portalHref} className="tw-btn tw-btn-primary">{p.cta}</Link>
              </div>
            </div>
            <aside className="tw-product-aside">
              <div>
                <small>{p.audience}</small>
                <b>{p.tagline}</b>
                <p>{p.modules.slice(0, 4).join(' · ')}</p>
              </div>
              <Truck size={36} strokeWidth={1.5} />
            </aside>
          </div>
        ))}
      </section>
    </div>
  )
}

export function ProductDetailPage() {
  const { key = '' } = useParams()
  const product = getProduct(key)
  if (!product) {
    return (
      <div className="tw-wrap">
        <div className="tw-page-hero">
          <h1>Product not found</h1>
          <p><Link to="/products">Back to products</Link></p>
        </div>
      </div>
    )
  }
  return (
    <>
      <section className="tw-hero tw-hero-compact">
        <div className="tw-hero-atmosphere" aria-hidden>
          <span className="tw-hero-road" />
          <span className="tw-hero-orb" />
        </div>
        <div className="tw-hero-inner">
          <div className="tw-hero-copy">
            <p className="tw-brand-hero">TRANS<span>WEB</span></p>
            <h1>{product.name}</h1>
            <p>{product.summary}</p>
            <div className="tw-hero-ctas">
              <Link to={product.portalHref} className="tw-btn tw-btn-primary tw-btn-lg">{product.cta}</Link>
              <Link to="/register" className="tw-btn tw-btn-light tw-btn-lg">Create company</Link>
            </div>
          </div>
          <HeroPreview />
        </div>
      </section>
      <div className="tw-wrap">
        <section className="tw-band">
          <div className="tw-band-head">
            <h2>Included modules</h2>
            <p>Everything on the transporter desk after login.</p>
          </div>
          <div className="tw-modules">
            {product.modules.map((m) => (
              <article key={m}>
                <h3>{m}</h3>
                <p>Ready in the authenticated transporter workspace.</p>
              </article>
            ))}
          </div>
        </section>
      </div>
    </>
  )
}

export function ServicesPage() {
  return (
    <div className="tw-wrap">
      <div className="tw-page-hero">
        <p className="tw-eyebrow">TransWeb</p>
        <h1>Value added services</h1>
        <p>Optional add-ons that need vendor keys or one-time setup.</p>
      </div>
      <section className="tw-band" style={{ paddingTop: 12 }}>
        <div className="tw-modules">
          <article><h3>Free live GPS</h3><p>Driver opens the link and shares phone location. Optional paid SIM LBS later.</p></article>
          <article><h3>E-way Bill API</h3><p>Fetch &amp; fill on bilty (free mock). Real NIC/GSP data needs a paid vendor key.</p></article>
          <article><h3>E-Invoice</h3><p>Tax invoice workflow in billing; e-invoice portal push when credentials are configured.</p></article>
          <article><h3>Custom letterhead</h3><p>Design LR / invoice look with logo, colours and company details.</p></article>
          <article><h3>Website for transporters</h3><p>Public company site for transporters who want marketing beyond the ops desk.</p></article>
          <article><h3>WhatsApp / SMS share</h3><p>Share documents with parties — print/PDF today; messaging gateways as add-ons.</p></article>
        </div>
        <p className="tw-note">* Advance payment and monthly usage invoices apply for metered APIs. ** One-time development / deployment fees may apply.</p>
      </section>
    </div>
  )
}

export function EnterprisePage() {
  return (
    <div className="tw-wrap">
      <div className="tw-page-hero">
        <p className="tw-eyebrow">TransWeb</p>
        <h1>Enterprise solutions</h1>
        <p>Multi-branch transporters who need roles, reports and API-ready growth.</p>
      </div>
      <section className="tw-band" style={{ paddingTop: 12 }}>
        <div className="tw-pillars">
          <article><ShieldCheck size={22} /><h3>Roles &amp; branches</h3><p>Owner, operations, accounts, dispatch and viewer access across branches.</p></article>
          <article><Truck size={22} /><h3>Full document desk</h3><p>LR through invoice, hiring, memo, receipts and ledgers in one company login.</p></article>
          <article><MapPin size={22} /><h3>Tracking ready</h3><p>Consent link + live GPS map — free, shows where the phone is.</p></article>
          <article><Users size={22} /><h3>Network growth</h3><p>Parties, visiting card and fleet contacts for day-to-day operations.</p></article>
        </div>
        <div className="tw-cta-row">
          <Link to="/register" className="tw-btn tw-btn-primary">Start enterprise workspace</Link>
          <Link to="/faq" className="tw-btn tw-btn-ghost">Read FAQ</Link>
        </div>
      </section>
    </div>
  )
}

export function PlansPage() {
  return (
    <div className="tw-wrap">
      <div className="tw-page-hero">
        <p className="tw-eyebrow">TransWeb</p>
        <h1>Plans</h1>
        <p>Pick a plan amount, sign in, pay with Razorpay, then activate in Settings.</p>
      </div>
      <section className="tw-band" style={{ paddingTop: 12 }}>
        <div className="tw-plans">
          {marketingPlans.map((p) => (
            <article key={p.id} className={p.days === 100 ? 'featured' : ''}>
              <small>{p.label}</small>
              <h3>₹{p.price.toLocaleString('en-IN')}</h3>
              <span>{p.days} days · {p.note}</span>
              <Link to={`/login?pay=${p.id}`} className="tw-btn tw-btn-primary">
                Pay ₹{p.price.toLocaleString('en-IN')}
              </Link>
            </article>
          ))}
        </div>
        <p className="tw-note">
          GST may apply. After payment, open Settings and use “I’ve paid — activate” on the same plan.
        </p>
      </section>
    </div>
  )
}

export function FaqPage() {
  return (
    <div className="tw-wrap">
      <div className="tw-page-hero">
        <p className="tw-eyebrow">TransWeb</p>
        <h1>FAQ</h1>
        <p>Quick answers for transporters evaluating TransWeb.</p>
      </div>
      <section className="tw-band" style={{ paddingTop: 12 }}>
        <div className="tw-faq">
          {faqItems.map((item) => (
            <details key={item.q}>
              <summary>{item.q}</summary>
              <p>{item.a}</p>
            </details>
          ))}
        </div>
      </section>
    </div>
  )
}
