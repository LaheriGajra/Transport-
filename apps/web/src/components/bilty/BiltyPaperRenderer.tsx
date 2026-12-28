import {
  BILTY_FORMAT_META,
  calcChargesSummary,
  numberToIndianWords
} from '../../lib/biltyStore'
import type { BiltyCopyType, BiltyTemplate, FullBilty } from '../../types/bilty'
import type { Letterhead } from '../../types/documents'

export type BiltyPaperRendererProps = {
  bilty: FullBilty
  template: BiltyTemplate
  letterhead: Letterhead | null
  copy: BiltyCopyType
  compact?: boolean
}

function inr(n: number) {
  return `₹${Math.round(Number(n || 0)).toLocaleString('en-IN')}`
}

export default function BiltyPaperRenderer({
  bilty,
  template,
  letterhead,
  copy,
  compact = false
}: BiltyPaperRendererProps) {
  const hideFreight = copy === 'Driver'
  const t = template.toggles
  const accent = template.accentColor || '#b91c1c'
  const summary = calcChargesSummary(bilty.charges)
  const formatMeta = BILTY_FORMAT_META[bilty.formatType]
  const totalPkgs = bilty.items.reduce((s, it) => s + Number(it.packages || 0), 0)
  const totalActualWt = bilty.items.reduce((s, it) => s + Number(it.actualWeightKg || 0), 0)
  const totalChargedWt = bilty.items.reduce((s, it) => s + Number(it.chargedWeightKg || 0), 0)

  const companyName = letterhead?.name || 'One Vision Transport'
  const companyAddress = letterhead?.address || 'Plot 14, Transport Nagar, Aslali, Ahmedabad, Gujarat'
  const companyGstin = letterhead?.gstin || '24AAACA1234A1Z5'
  const companyPhone = letterhead?.phone || '9876543210'

  const isThermal = template.layout === 'thermal' || template.paperSize === 'thermal'

  if (isThermal) {
    return (
      <div className="blt-thermal print-sheet" style={{ '--blt-accent': accent } as React.CSSProperties}>
        <div className="blt-th-center">
          <b>{companyName.toUpperCase()}</b>
          <div>{template.tagline}</div>
          <div>Ph: {companyPhone}</div>
          <div>GSTIN: {companyGstin}</div>
          {t.showJurisdiction && <div className="blt-th-jur">{template.jurisdiction}</div>}
        </div>
        <div className="blt-th-rule" />
        <div className="blt-th-row"><span><b>LR:</b> {bilty.lrNumber}</span><span>{bilty.issueDate}</span></div>
        <div className="blt-th-row"><span><b>COPY:</b> {copy.toUpperCase()}</span><span><b>{formatMeta.short}</b></span></div>
        <div className="blt-th-rule" />
        <div><b>FROM:</b> {bilty.origin || '—'} → <b>TO:</b> {bilty.destination || '—'}</div>
        <div><b>CNOR:</b> {bilty.consignorName || '—'}</div>
        <div><b>CNEE:</b> {bilty.consigneeName || '—'}</div>
        <div><b>TRUCK:</b> {bilty.vehicleNumber || '—'}</div>
        {t.showDriverBlock && <div><b>DRIVER:</b> {bilty.driverName || '—'} ({bilty.driverPhone || '—'})</div>}
        {t.showEwayBill && bilty.ewayBillNo && <div><b>EWB:</b> {bilty.ewayBillNo}</div>}
        <div className="blt-th-rule" />
        {bilty.items.map((it) => (
          <div key={it.id} className="blt-th-row">
            <span>{it.packages} {it.packing} · {it.description || 'Goods'}</span>
            <span>{it.chargedWeightKg}kg</span>
          </div>
        ))}
        {!hideFreight && (
          <>
            <div className="blt-th-rule" />
            <div className="blt-th-row"><span>TOTAL FREIGHT</span><b>{inr(summary.netPayable)}</b></div>
            <div className="blt-th-row"><span>ADVANCE</span><span>{inr(summary.advance)}</span></div>
            <div className="blt-th-row"><span><b>BALANCE ({bilty.paymentTerms})</b></span><b>{inr(summary.balance)}</b></div>
          </>
        )}
        {t.showTerms && (
          <>
            <div className="blt-th-rule" />
            <div className="blt-th-center" style={{ fontSize: 9.5 }}>{template.terms}</div>
          </>
        )}
        <div className="blt-th-center" style={{ marginTop: 8, fontSize: 9.5 }}>
          *** {copy} Copy {hideFreight ? '· Freight Hidden' : ''} ***
        </div>
      </div>
    )
  }

  return (
    <div
      className={`blt-sheet layout-${template.layout} size-${template.paperSize}${compact ? ' is-compact' : ''} print-sheet`}
      style={{ '--blt-accent': accent } as React.CSSProperties}
    >
      {/* Subtle legal watermark */}
      {t.showWatermark && (
        <div className="blt-watermark" aria-hidden>
          {copy.toUpperCase()} COPY
        </div>
      )}

      {/* Jurisdiction Strip */}
      {t.showJurisdiction && (
        <div className="blt-jur-bar">
          <span>{template.jurisdiction}</span>
          <span>{formatMeta.label.toUpperCase()} · {copy.toUpperCase()} COPY{hideFreight ? ' (NO FREIGHT)' : ''}</span>
        </div>
      )}

      {/* Company Letterhead Header */}
      <div className="blt-header">
        <div className="blt-brand">
          {t.showLogo && letterhead?.logoUrl ? (
            <img src={letterhead.logoUrl} alt="" className="blt-logo" />
          ) : t.showLogo ? (
            <div className="blt-logo-mark">{companyName.slice(0, 2).toUpperCase()}</div>
          ) : null}
          <div>
            <div className="blt-company-name">{companyName}</div>
            <div className="blt-tagline">{template.tagline}</div>
            <div className="blt-address">{companyAddress}</div>
            <div className="blt-contact">
              <b>GSTIN:</b> {companyGstin} · <b>Ph:</b> {companyPhone} · <b>Branch:</b> {bilty.branch || 'Head Office'}
            </div>
          </div>
        </div>

        <div className="blt-doc-box">
          <div className="blt-doc-tag">CONSIGNMENT NOTE / BILTY</div>
          <div className="blt-lr-no">{bilty.lrNumber}</div>
          <div className="blt-doc-meta">
            <div><span>Date:</span> <b>{bilty.issueDate || '—'}</b></div>
            <div><span>Trip Ref:</span> <b>{bilty.tripRef || '—'}</b></div>
            <div><span>Terms:</span> <b className="blt-term-pill">{bilty.paymentTerms}</b></div>
          </div>
        </div>
      </div>

      {/* Format-specific compliance strips */}
      {bilty.formatType === 'reefer' && (
        <div className="blt-special-strip reefer">
          <span><b>COLD-CHAIN RANGE:</b> {bilty.tempMinC || '-18'}°C to {bilty.tempMaxC || '-15'}°C</span>
          <span><b>PRE-COOL CHECK:</b> {bilty.precoolTempC || '—'}°C</span>
          <span><b>SEAL NO.:</b> {bilty.sealNumber || '—'}</span>
        </div>
      )}
      {bilty.formatType === 'container' && (
        <div className="blt-special-strip container">
          <span><b>CONTAINER:</b> {bilty.containerNo || '—'} ({bilty.containerSize || '40 ft'})</span>
          <span><b>SEAL:</b> {bilty.sealNumber || '—'}</span>
          <span><b>LINE / BL:</b> {bilty.shippingLine || '—'} · {bilty.vesselBlNo || '—'}</span>
          <span><b>DIM:</b> {bilty.dimensionsLwh || '—'}</span>
        </div>
      )}

      {/* Risk & Insurance + Parties */}
      <div className="blt-party-grid">
        <div className="blt-box">
          <div className="blt-box-title">CONSIGNOR (SENDER)</div>
          <b className="blt-party-name">{bilty.consignorName || '—'}</b>
          <div className="blt-party-meta">{bilty.consignorAddress || '—'}</div>
          <div className="blt-party-meta">
            {bilty.consignorGstin && <><b>GSTIN:</b> {bilty.consignorGstin} · </>}
            {bilty.consignorPhone && <><b>Ph:</b> {bilty.consignorPhone}</>}
          </div>
        </div>
        <div className="blt-box">
          <div className="blt-box-title">CONSIGNEE (RECEIVER)</div>
          <b className="blt-party-name">{bilty.consigneeName || '—'}</b>
          <div className="blt-party-meta">{bilty.consigneeAddress || '—'}</div>
          <div className="blt-party-meta">
            {bilty.consigneeGstin && <><b>GSTIN:</b> {bilty.consigneeGstin} · </>}
            {bilty.consigneePhone && <><b>Ph:</b> {bilty.consigneePhone}</>}
          </div>
        </div>
        <div className="blt-box blt-route-meta">
          <div className="blt-box-title">DISPATCH DETAILS</div>
          <div><span>From:</span> <b>{bilty.origin || '—'}</b></div>
          <div><span>To:</span> <b>{bilty.destination || '—'}</b></div>
          <div><span>Delivery At:</span> <b>{bilty.deliveryAt || bilty.destination || '—'}</b></div>
          <div><span>Truck No.:</span> <b>{bilty.vehicleNumber || '—'}</b></div>
          <div><span>Type:</span> <b>{bilty.vehicleType || '—'}</b></div>
        </div>
      </div>

      {/* E-Way Bill & Insurance Row */}
      {(t.showEwayBill || t.showInsurance || t.showDriverBlock) && (
        <div className="blt-compliance-row">
          {t.showEwayBill && (
            <div className="blt-mini-box">
              <small>INVOICE &amp; E-WAY BILL</small>
              <div><b>Inv:</b> {bilty.invoiceNo || '—'} {bilty.invoiceValue > 0 ? `(${inr(bilty.invoiceValue)})` : ''}</div>
              <div><b>EWB:</b> {bilty.ewayBillNo || '—'} {bilty.ewayValidUpto ? `· Valid till ${bilty.ewayValidUpto}` : ''}</div>
            </div>
          )}
          {t.showDriverBlock && (
            <div className="blt-mini-box">
              <small>DRIVER / TRANSPORTER</small>
              <div><b>{bilty.driverName || '—'}</b> · {bilty.driverPhone || '—'}</div>
              <div>DL: {bilty.licenseNo || '—'} · {bilty.transporterName || companyName}</div>
            </div>
          )}
          {t.showInsurance && (
            <div className="blt-mini-box blt-risk-box">
              <small>RISK &amp; INSURANCE</small>
              <div className="blt-risk-stamp">
                {bilty.insurance.riskType === 'CARRIER_RISK' ? 'AT CARRIER’S RISK' : 'AT OWNER’S RISK'}
              </div>
              <div>
                {bilty.insurance.company
                  ? `${bilty.insurance.company} · #${bilty.insurance.policyNo}`
                  : 'Consignor has stated goods are insured / carried at own risk'}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Main Goods & Charges Split Table */}
      <div className="blt-main-split">
        <div className="blt-goods-wrap">
          <table className="blt-table">
            <thead>
              <tr>
                <th>PKGS</th>
                <th>PACKING</th>
                <th>DESCRIPTION OF GOODS</th>
                {t.showHsnColumn && <th>HSN</th>}
                <th>ACTUAL WT</th>
                <th>CHARGED WT</th>
                {!hideFreight && <th>RATE</th>}
              </tr>
            </thead>
            <tbody>
              {bilty.items.map((it) => (
                <tr key={it.id}>
                  <td className="num"><b>{it.packages || 0}</b></td>
                  <td>{it.packing || '—'}</td>
                  <td>{it.description || '—'}</td>
                  {t.showHsnColumn && <td className="num">{it.hsnCode || '—'}</td>}
                  <td className="num">{it.actualWeightKg ? `${it.actualWeightKg.toLocaleString('en-IN')} kg` : '—'}</td>
                  <td className="num"><b>{it.chargedWeightKg ? `${it.chargedWeightKg.toLocaleString('en-IN')} kg` : '—'}</b></td>
                  {!hideFreight && (
                    <td className="num">
                      {inr(it.rate)}<br /><small style={{ fontSize: 9, color: '#64748b' }}>{it.rateUnit}</small>
                    </td>
                  )}
                </tr>
              ))}
              {/* Empty visual spacer row on full sheets */}
              <tr className="blt-filler"><td colSpan={hideFreight ? (t.showHsnColumn ? 6 : 5) : (t.showHsnColumn ? 7 : 6)}>&nbsp;</td></tr>
            </tbody>
            <tfoot>
              <tr>
                <td className="num"><b>{totalPkgs}</b></td>
                <td colSpan={t.showHsnColumn ? 3 : 2}><b>TOTALS</b></td>
                <td className="num"><b>{totalActualWt.toLocaleString('en-IN')} kg</b></td>
                <td className="num"><b>{totalChargedWt.toLocaleString('en-IN')} kg</b></td>
                {!hideFreight && <td />}
              </tr>
            </tfoot>
          </table>
          {bilty.remarks && (
            <div className="blt-remarks"><b>Private Marks / Remarks:</b> {bilty.remarks}</div>
          )}
        </div>

        {/* Detailed Freight Charges Table (Hidden on Driver Copy!) */}
        {!hideFreight && (
          <div className="blt-charges-wrap">
            <div className="blt-box-title" style={{ padding: '5px 8px' }}>FREIGHT CHARGES ({bilty.paymentTerms})</div>
            <div className="blt-charge-row"><span>Basic Freight</span><b>{inr(bilty.charges.basicFreight)}</b></div>
            {t.showDetailedCharges && (
              <>
                {bilty.charges.hamali > 0 && <div className="blt-charge-row"><span>Hamali / Loading</span><span>{inr(bilty.charges.hamali)}</span></div>}
                {bilty.charges.unloading > 0 && <div className="blt-charge-row"><span>Unloading</span><span>{inr(bilty.charges.unloading)}</span></div>}
                {bilty.charges.doorPickup > 0 && <div className="blt-charge-row"><span>Door Collection</span><span>{inr(bilty.charges.doorPickup)}</span></div>}
                {bilty.charges.doorDelivery > 0 && <div className="blt-charge-row"><span>Door Delivery</span><span>{inr(bilty.charges.doorDelivery)}</span></div>}
                {bilty.charges.fov > 0 && <div className="blt-charge-row"><span>FOV / Risk Chg</span><span>{inr(bilty.charges.fov)}</span></div>}
                {bilty.charges.lrCharge > 0 && <div className="blt-charge-row"><span>LR / Bilty Chg</span><span>{inr(bilty.charges.lrCharge)}</span></div>}
                {bilty.charges.detention > 0 && <div className="blt-charge-row"><span>Detention / Halt</span><span>{inr(bilty.charges.detention)}</span></div>}
                {bilty.charges.other > 0 && <div className="blt-charge-row"><span>Other Charges</span><span>{inr(bilty.charges.other)}</span></div>}
                {bilty.charges.discount > 0 && <div className="blt-charge-row"><span>Less: Discount</span><span>− {inr(bilty.charges.discount)}</span></div>}
              </>
            )}
            <div className="blt-charge-row total"><span>TOTAL</span><b>{inr(summary.netPayable)}</b></div>
            <div className="blt-charge-row"><span>Less: Advance</span><span>{inr(summary.advance)}</span></div>
            <div className="blt-charge-row balance"><span>BALANCE</span><b>{inr(summary.balance)}</b></div>
          </div>
        )}
      </div>

      {/* Amount in Words + GST Payable By */}
      {(!hideFreight && (t.showAmountInWords || t.showGstBox)) && (
        <div className="blt-words-gst">
          {t.showAmountInWords && (
            <div><b>Amount in Words:</b> {numberToIndianWords(summary.netPayable)}</div>
          )}
          {t.showGstBox && (
            <div className="blt-gst-badge"><b>GST Payable By:</b> {bilty.gstPayableBy}</div>
          )}
        </div>
      )}

      {/* Bank + Terms + Signatures */}
      <div className="blt-footer-grid">
        <div className="blt-terms-col">
          {t.showBankDetails && template.bankName && (
            <div className="blt-bank-line">
              <b>Bank:</b> {template.bankName} · <b>A/c:</b> {template.accountNo} · <b>IFSC:</b> {template.ifsc}
              {template.upiId && <> · <b>UPI:</b> {template.upiId}</>}
            </div>
          )}
          {t.showTerms && (
            <div className="blt-terms-text">{template.terms}</div>
          )}
        </div>
        <div className="blt-sign-col">
          <div><span>Consignor Sign</span></div>
          <div><span>Driver Sign</span></div>
          <div><span>For {companyName}</span></div>
        </div>
      </div>
    </div>
  )
}
