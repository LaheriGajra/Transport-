import { useEffect, useRef, useState } from 'react'
import { useParams } from 'react-router-dom'
import { Check, MapPin, Navigation, ShieldCheck, Truck } from 'lucide-react'
import { approveTrackingConsent, fetchTrackingConsent, postTrackingPing, type TrackingConsentInfo } from '../api'

const UPDATE_MS = 60_000

export default function DriverTrackConsentPage() {
  const { token = '' } = useParams()
  const [info, setInfo] = useState<TrackingConsentInfo | null>(null)
  const [shareToken, setShareToken] = useState('')
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(true)
  const [approving, setApproving] = useState(false)
  const [sharing, setSharing] = useState(false)
  const [lastSentAt, setLastSentAt] = useState<string | null>(null)
  const intervalRef = useRef<number | null>(null)

  useEffect(() => {
    const load = async () => {
      setLoading(true)
      setError('')
      try {
        const data = await fetchTrackingConsent(token)
        setInfo(data)
        if (data.consentStatus === 'APPROVED') {
          const approved = await approveTrackingConsent(token)
          setShareToken(approved.data.shareToken)
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Invalid consent link')
      } finally {
        setLoading(false)
      }
    }
    if (token) void load()
    else {
      setError('Missing consent token')
      setLoading(false)
    }
    return () => {
      if (intervalRef.current != null) window.clearInterval(intervalRef.current)
    }
  }, [token])

  const sendPing = (deviceToken: string) => new Promise<void>((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error('This phone browser does not support GPS'))
      return
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        void postTrackingPing({
          deviceToken,
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
          speedKmph: pos.coords.speed != null && pos.coords.speed >= 0
            ? Number((pos.coords.speed * 3.6).toFixed(1))
            : null,
          heading: pos.coords.heading != null && pos.coords.heading >= 0 ? pos.coords.heading : null,
          accuracyM: pos.coords.accuracy,
          locationLabel: `Live GPS · ${pos.coords.latitude.toFixed(5)}, ${pos.coords.longitude.toFixed(5)}`
        })
          .then(() => {
            setLastSentAt(new Date().toLocaleTimeString('en-IN'))
            setError('')
            resolve()
          })
          .catch((err) => reject(err instanceof Error ? err : new Error('Ping failed')))
      },
      (err) => reject(new Error(err.message || 'Location permission denied')),
      { enableHighAccuracy: true, maximumAge: 10_000, timeout: 25_000 }
    )
  })

  const stopShare = () => {
    if (intervalRef.current != null) window.clearInterval(intervalRef.current)
    intervalRef.current = null
    setSharing(false)
    setMessage('Location sharing stopped.')
  }

  const startShare = (deviceToken?: string) => {
    const tok = deviceToken || shareToken
    setError('')
    if (!tok) {
      setError('Approve consent before sharing location')
      return
    }
    if (intervalRef.current != null) window.clearInterval(intervalRef.current)
    setSharing(true)
    setMessage('Live GPS on — updates every 1 minute. Keep this page open and phone unlocked/on.')
    void sendPing(tok).catch((err) => setError(err instanceof Error ? err.message : 'Ping failed'))
    intervalRef.current = window.setInterval(() => {
      void sendPing(tok).catch((err) => setError(err instanceof Error ? err.message : 'Ping failed'))
    }, UPDATE_MS)
  }

  const onApprove = async () => {
    setApproving(true)
    setError('')
    setMessage('')
    try {
      const result = await approveTrackingConsent(token)
      setShareToken(result.data.shareToken)
      setInfo((old) => old ? { ...old, consentStatus: 'APPROVED', status: result.data.status } : old)
      setMessage(result.message || 'Consent approved')
      startShare(result.data.shareToken)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not approve consent')
    } finally {
      setApproving(false)
    }
  }

  const approved = info?.consentStatus === 'APPROVED' || Boolean(shareToken)

  return (
    <div className="driver-track-shell">
      <div className="driver-track-card">
        <div className="brand login-brand" style={{ marginBottom: 18 }}>
          <div className="brand-mark"><Truck size={20} /></div>
          <div><b>Trans<span>Web</span></b><small>LIVE GPS · EVERY 1 MIN</small></div>
        </div>

        {loading && <p>Loading consent request…</p>}
        {error && <div className="login-error">{error}</div>}
        {message && <div className="demo-note" style={{ marginBottom: 14 }}><MapPin size={15} /><span>{message}</span></div>}

        {!loading && info && (
          <>
            <div className="auth-kicker">REAL PHONE LOCATION</div>
            <h1>Share live GPS for {info.vehicleNumber}</h1>
            <p>
              <b>{info.companyName}</b> needs your phone’s real location
              {info.driverName ? ` (${info.driverName})` : ''}.
              Updates go to the office map every <b>1 minute</b>.
            </p>

            <ul className="driver-track-steps">
              <li><ShieldCheck size={15} /> Tap allow tracking once</li>
              <li><Check size={15} /> Phone GPS sends your real position</li>
              <li><Navigation size={15} /> Office map updates every 1 minute</li>
            </ul>

            {!approved ? (
              <button type="button" className="btn btn-primary" style={{ width: '100%' }} disabled={approving} onClick={() => void onApprove()}>
                {approving ? 'Starting…' : 'Allow & start live GPS'}
              </button>
            ) : (
              <div className="heading-actions" style={{ flexDirection: 'column', alignItems: 'stretch', gap: 10 }}>
                {!sharing
                  ? <button type="button" className="btn btn-primary" onClick={() => startShare()}><Navigation size={15} /> Start sharing (1 min)</button>
                  : <button type="button" className="btn btn-outline" onClick={stopShare}>Stop sharing</button>}
                {lastSentAt && <small className="login-hint">Last GPS sent at {lastSentAt}</small>}
                <small className="login-hint">Keep this tab open. Phone must stay on with mobile data / Wi‑Fi.</small>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}
