import { useEffect, useRef, useState } from 'react'
import {
  Check, ClipboardList, CreditCard, FileText, MapPin, Package, Search, Share2, Wallet
} from 'lucide-react'

type Tilt = { x: number; y: number }

/** Hard CSS-3D stage: real device boxes with thickness + mouse tilt. */
export default function Hero3D() {
  const stageRef = useRef<HTMLDivElement>(null)
  const [tilt, setTilt] = useState<Tilt>({ x: 0, y: 0 })
  const [hover, setHover] = useState(false)
  useEffect(() => {
    const el = stageRef.current
    if (!el) return

    const onMove = (e: PointerEvent) => {
      const r = el.getBoundingClientRect()
      const nx = ((e.clientX - r.left) / r.width) * 2 - 1
      const ny = ((e.clientY - r.top) / r.height) * 2 - 1
      setHover(true)
      setTilt({
        x: Math.max(-1, Math.min(1, nx)),
        y: Math.max(-1, Math.min(1, ny))
      })
    }
    const onLeave = () => {
      setHover(false)
      setTilt({ x: 0, y: 0 })
    }

    el.addEventListener('pointermove', onMove)
    el.addEventListener('pointerleave', onLeave)
    return () => {
      el.removeEventListener('pointermove', onMove)
      el.removeEventListener('pointerleave', onLeave)
    }
  }, [])

  const rx = 32 - tilt.y * 26
  const ry = -56 + tilt.x * 40

  return (
    <div
      ref={stageRef}
      className={`hero3d${hover ? ' is-hover' : ''}`}
      aria-hidden
    >
      <div className="hero3d-glow" />
      <div className="hero3d-grid" />

      <div
        className="hero3d-world"
        style={hover ? { transform: `rotateX(${rx}deg) rotateY(${ry}deg)` } : undefined}
      >
        <div className="hero3d-platform">
          <div className="hero3d-platform-face" />
          <div className="hero3d-platform-edge" />
        </div>

        {/* Tablet — thick 3D box */}
        <div className="h3d-tablet">
          <div className="h3d-face h3d-front">
            <div className="hero3d-desk">
              <div className="hero3d-desk-top">
                <b>Trans<span>Web</span></b>
                <small>FY 2026-27</small>
              </div>
              <div className="hero3d-promo">Your Document in your Design</div>
              <div className="hero3d-quick">
                <span className="red"><Share2 size={14} /><i>LIVE</i>Live Bid</span>
                <span className="green"><Search size={14} /><i>FREE</i>Directory</span>
                <span className="blue"><Package size={14} />View Market</span>
              </div>
              <div className="hero3d-list">
                <b>FOR CUSTOMER</b>
                <div><ClipboardList size={12} /> Quotation</div>
                <div><FileText size={12} /> Lorry Receipt / Bilty</div>
                <div><CreditCard size={12} /> Invoice</div>
                <div><Package size={12} /> Loading Slip</div>
                <div><Check size={12} /> Delivery Slip</div>
                <div><Wallet size={12} /> Payment Receipt</div>
              </div>
            </div>
          </div>
          <div className="h3d-face h3d-back" />
          <div className="h3d-face h3d-right" />
          <div className="h3d-face h3d-left" />
          <div className="h3d-face h3d-top" />
          <div className="h3d-face h3d-bottom" />
        </div>

        {/* Phone — thick 3D box */}
        <div className="h3d-phone">
          <div className="h3d-face h3d-front">
            <div className="hero3d-phone-notch" />
            <div className="hero3d-phone-screen">
              <div className="hero3d-appbar">
                <span className="hero3d-burger" />
                <div>
                  <b>Trans<span>Web</span></b>
                  <small>FY 2026-27</small>
                </div>
                <span className="hero3d-avatar">TW</span>
              </div>
              <div className="hero3d-phone-promo">
                <b>Your Document in your Design</b>
                <small>Customize LR &amp; invoice</small>
              </div>
              <div className="hero3d-circles">
                <div className="c red"><Share2 size={16} /><em>LIVE</em><span>Live Bid</span></div>
                <div className="c green"><Search size={16} /><em>FREE</em><span>Directory</span></div>
                <div className="c blue"><Package size={16} /><span>View Market</span></div>
              </div>
              <div className="hero3d-phone-list">
                <small>FOR CUSTOMER</small>
                <div><ClipboardList size={14} /><span>QUOTATION</span></div>
                <div><FileText size={14} /><span>LORRY RECEIPT / BILTY</span></div>
                <div><CreditCard size={14} /><span>INVOICE</span></div>
                <div><Package size={14} /><span>LOADING SLIP</span></div>
                <div><Check size={14} /><span>DELIVERY SLIP</span></div>
              </div>
            </div>
          </div>
          <div className="h3d-face h3d-back" />
          <div className="h3d-face h3d-right" />
          <div className="h3d-face h3d-left" />
          <div className="h3d-face h3d-top" />
          <div className="h3d-face h3d-bottom" />
        </div>

        {/* Floating SIM card */}
        <div className="h3d-card h3d-card-map">
          <div className="h3d-card-face">
            <small>Track Your Goods</small>
            <div className="hero3d-map-pin"><MapPin size={16} /></div>
            <b>SIM Tracking</b>
            <span>MH 12 AB 4521 · Live</span>
          </div>
          <div className="h3d-card-side" />
        </div>

        {/* Floating LR doc */}
        <div className="h3d-card h3d-card-doc">
          <div className="h3d-card-face">
            <em>LR / BILTY</em>
            <b>TW-LR-10482</b>
            <span>Pune → Mumbai</span>
            <span className="ok">Printed · Shared</span>
          </div>
          <div className="h3d-card-side" />
        </div>
      </div>
    </div>
  )
}
