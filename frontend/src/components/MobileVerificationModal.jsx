import { useEffect, useState } from 'react'
import { resendPhoneOtp, sendPhoneOtp, verifyPhoneOtp } from '../lib/auth'

function formatTimer(totalSeconds) {
  const mins = Math.floor(totalSeconds / 60)
  const secs = totalSeconds % 60
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
}

export default function MobileVerificationModal({
  open,
  onClose,
  token,
  initialPhone = '',
  reason = '',
  onVerified,
}) {
  const [phone, setPhone] = useState(initialPhone)
  const [otp, setOtp] = useState('')
  const [step, setStep] = useState('phone') // 'phone' | 'otp'
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  const [status, setStatus] = useState('')
  const [mockCode, setMockCode] = useState('')
  const [cooldown, setCooldown] = useState(0)
  const [expiresIn, setExpiresIn] = useState(0)

  useEffect(() => {
    if (!open) return undefined
    function handleKeyDown(event) {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [open, onClose])

  useEffect(() => {
    if (!open || (cooldown <= 0 && expiresIn <= 0)) return undefined
    const timer = window.setInterval(() => {
      setCooldown((prev) => (prev > 0 ? prev - 1 : 0))
      setExpiresIn((prev) => (prev > 0 ? prev - 1 : 0))
    }, 1000)
    return () => window.clearInterval(timer)
  }, [open, cooldown, expiresIn])

  if (!open) return null

  async function handleSendOtp(event) {
    event.preventDefault()
    if (pending) return
    setPending(true)
    setError('')
    setStatus('')
    setMockCode('')
    try {
      const data = await sendPhoneOtp(token, { phone })
      setPhone(data.phone || phone)
      setCooldown(data.cooldown ?? 60)
      setExpiresIn(data.expiresIn ?? 300)
      if (data.mockCode) setMockCode(data.mockCode)
      setStep('otp')
      setStatus(data.message || 'Verification code sent to your WhatsApp.')
    } catch (err) {
      setError(err.message || 'Could not send verification code.')
    } finally {
      setPending(false)
    }
  }

  async function handleResendOtp() {
    if (pending || cooldown > 0) return
    setPending(true)
    setError('')
    setStatus('')
    setMockCode('')
    try {
      const data = await resendPhoneOtp(token, { phone })
      setCooldown(data.cooldown ?? 60)
      setExpiresIn(data.expiresIn ?? 300)
      if (data.mockCode) setMockCode(data.mockCode)
      setStatus('A new verification code has been sent.')
    } catch (err) {
      setError(err.message || 'Could not resend verification code.')
    } finally {
      setPending(false)
    }
  }

  async function handleVerifyOtp(event) {
    event.preventDefault()
    if (pending) return
    setPending(true)
    setError('')
    setStatus('')
    try {
      const data = await verifyPhoneOtp(token, { phone, otp })
      onVerified(data.user)
      onClose()
    } catch (err) {
      setError(err.message || 'Verification failed. Please check the code.')
    } finally {
      setPending(false)
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="mobile-verify-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-4 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div className="relative w-full max-w-md rounded-3xl border border-slate-200 bg-white p-6 text-slate-900 shadow-2xl sm:p-8">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close modal"
          className="absolute top-5 right-5 flex size-8 cursor-pointer items-center justify-center rounded-full text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
        >
          ✕
        </button>

        <div className="flex items-center gap-3">
          <span className="flex size-11 items-center justify-center rounded-2xl bg-sky-50 text-sky-700">
            <svg viewBox="0 0 24 24" className="size-5 fill-none stroke-current" strokeWidth="1.9" aria-hidden="true">
              <rect x="6" y="2.5" width="12" height="19" rx="2.5" />
              <path d="M10 18h4" strokeLinecap="round" />
            </svg>
          </span>
          <div>
            <h2 id="mobile-verify-title" className="text-xl font-bold tracking-tight text-slate-900">
              Verify mobile number
            </h2>
            <p className="text-xs text-slate-500">Indian mobile numbers (+91) via WhatsApp OTP</p>
          </div>
        </div>

        {reason && (
          <div className="mt-4 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs font-medium text-amber-900">
            {reason}
          </div>
        )}

        {step === 'phone' ? (
          <form onSubmit={handleSendOtp} className="mt-5 space-y-4">
            <label className="block text-sm font-medium text-slate-700">
              Mobile number
              <div className="mt-2 flex items-center overflow-hidden rounded-xl border border-slate-300 bg-white focus-within:border-sky-600 focus-within:ring-2 focus-within:ring-sky-600/20">
                <span className="border-r border-slate-200 bg-slate-50 px-3.5 py-3 text-sm font-semibold text-slate-600">
                  +91
                </span>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="9876543210"
                  required
                  className="min-w-0 flex-1 bg-white px-3.5 py-3 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
                />
              </div>
            </label>

            {error && (
              <p role="alert" className="rounded-xl bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={pending}
              className="w-full cursor-pointer rounded-full bg-slate-900 px-5 py-3 text-sm font-semibold text-white transition hover:bg-sky-900 disabled:opacity-60"
            >
              {pending ? 'Sending OTP...' : 'Send Verification Code'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleVerifyOtp} className="mt-5 space-y-4">
            <div className="flex items-center justify-between rounded-2xl bg-slate-50 px-4 py-2.5 text-xs text-slate-600">
              <span>
                Sent to <strong className="text-slate-900">{phone}</strong>
              </span>
              <button
                type="button"
                onClick={() => {
                  setStep('phone')
                  setOtp('')
                  setError('')
                  setStatus('')
                }}
                className="cursor-pointer font-semibold text-sky-700 hover:underline"
              >
                Change
              </button>
            </div>

            <label className="block text-sm font-medium text-slate-700">
              6-digit OTP
              <input
                type="text"
                inputMode="numeric"
                pattern="[0-9]{6}"
                maxLength={6}
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder="••••••"
                required
                autoFocus
                className="mt-2 block w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-center text-lg font-semibold tracking-[0.4em] text-slate-900 placeholder:tracking-normal placeholder:text-slate-300 focus:border-sky-600 focus:ring-2 focus:ring-sky-600/20 focus:outline-none"
              />
            </label>

            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>{expiresIn > 0 ? `Expires in ${formatTimer(expiresIn)}` : 'Code expired'}</span>
              <button
                type="button"
                disabled={pending || cooldown > 0}
                onClick={handleResendOtp}
                className="cursor-pointer font-semibold text-sky-700 hover:underline disabled:cursor-not-allowed disabled:text-slate-400"
              >
                {cooldown > 0 ? `Resend in ${cooldown}s` : 'Resend OTP'}
              </button>
            </div>

            {mockCode && (
              <p className="rounded-xl border border-sky-200 bg-sky-50 px-3.5 py-2 text-xs text-sky-900">
                Development Mock OTP: <strong className="tracking-widest">{mockCode}</strong>
              </p>
            )}
            {status && !error && (
              <p role="status" className="rounded-xl bg-emerald-50 px-3.5 py-2 text-xs font-medium text-emerald-800">
                {status}
              </p>
            )}
            {error && (
              <p role="alert" className="rounded-xl bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={pending || otp.length !== 6}
              className="w-full cursor-pointer rounded-full bg-[#1d6ef5] px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:opacity-60"
            >
              {pending ? 'Verifying...' : 'Verify Mobile Number'}
            </button>
          </form>
        )}
      </div>
    </div>
  )
}
