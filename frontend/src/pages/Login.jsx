import { useState } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import clouds from '../assets/images/HeroSectionAssets/Fluffy Panoramic Cumulus Cloud Cutout.png'
import landhubLogo from '../assets/images/HeroSectionAssets/Screenshot 2026-12-14 133528.png'

/**
 * Sky-and-clouds frosted glass login page matching the website's HeroSection theme.
 */
export default function Login({ onSuccess, onBack }) {
  const reduced = useReducedMotion()
  const [showPassword, setShowPassword] = useState(false)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit(event) {
    event.preventDefault()
    const form = event.currentTarget
    setPending(true)
    setError('')
    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(Object.fromEntries(new FormData(form))),
      })
      const result = await response.json()
      if (!response.ok || !result.token || !result.user) {
        setError(result.message || 'Unable to log in. Please try again.')
        return
      }
      form.reset()
      onSuccess(result)
    } catch {
      setError('Login is unavailable. Please try again later.')
    } finally {
      setPending(false)
    }
  }

  return (
    <div className="relative flex min-h-dvh w-full items-center justify-center overflow-hidden bg-[radial-gradient(ellipse_at_5%_105%,#ffd8b9,transparent_50%),linear-gradient(165deg,#35b9fa,#91d3ff_52%,#f2f7ff)] px-4 py-16 text-ink">
      {/* Soft clouds & subtle orbital rings behind the card */}
      <img
        src={clouds}
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-16 -left-24 w-[min(90vw,920px)] max-w-none opacity-85"
      />
      <img
        src={clouds}
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 -bottom-12 w-[min(90vw,920px)] max-w-none -scale-x-100 opacity-80"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 left-1/2 size-[min(92vw,760px)] -translate-1/2 rounded-full border border-white/40"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 left-1/2 size-[min(120vw,1060px)] -translate-1/2 rounded-full border border-white/25"
      />

      {/* Top-left brand / back button */}
      <button
        type="button"
        onClick={onBack}
        aria-label="Back to home"
        className="fixed top-5 left-6 z-20 inline-flex cursor-pointer items-center gap-2.5 rounded-full border border-white/65 bg-white/60 px-4 py-2 text-sm font-medium text-ink shadow-sm backdrop-blur-xl transition hover:bg-white/85"
      >
        <span aria-hidden="true">←</span>
        <img src={landhubLogo} alt="LANDHUB" className="h-5 w-auto" />
      </button>

      {/* Frosted glass sign-in card */}
      <motion.div
        initial={reduced ? false : { opacity: 0, y: 18, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        className="relative z-10 w-full max-w-[410px] rounded-[28px] border border-white/80 bg-linear-to-b from-[#dcf2ff]/88 via-white/94 to-white/96 p-7 shadow-[0_24px_60px_rgba(8,21,34,0.14)] backdrop-blur-2xl sm:p-8"
      >
        {/* Top icon badge */}
        <div className="mx-auto mb-5 flex size-12 items-center justify-center rounded-2xl border border-white/90 bg-white/85 shadow-[0_6px_18px_rgba(8,21,34,0.08)]">
          <svg viewBox="0 0 24 24" className="size-5 stroke-ink" fill="none" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4" />
            <polyline points="10 17 15 12 10 7" />
            <line x1="15" y1="12" x2="3" y2="12" />
          </svg>
        </div>

        <h1 className="text-center text-2xl font-bold tracking-tight text-ink">
          Sign in with email
        </h1>
        <p className="mx-auto mt-2 max-w-[29ch] text-center text-sm leading-relaxed text-ink/65">
          Access saved properties, guided tours, and your Landhub account.
        </p>

        <form onSubmit={handleSubmit} className="mt-6 grid gap-3">
          {/* Email field */}
          <label className="relative flex items-center rounded-xl bg-ink/[0.045] px-3.5 py-3 ring-1 ring-transparent transition focus-within:bg-white focus-within:ring-ink/20">
            <svg viewBox="0 0 24 24" className="mr-2.5 size-4 shrink-0 fill-ink/45" aria-hidden="true">
              <path d="M20 4H4a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2Zm0 4-8 5-8-5V6l8 5 8-5v2Z" />
            </svg>
            <input
              type="email"
              name="email"
              placeholder="Email"
              autoComplete="username"
              required
              className="w-full bg-transparent text-sm text-ink placeholder:text-ink/45 focus:outline-none"
            />
          </label>

          {/* Password field */}
          <label className="relative flex items-center rounded-xl bg-ink/[0.045] px-3.5 py-3 ring-1 ring-transparent transition focus-within:bg-white focus-within:ring-ink/20">
            <svg viewBox="0 0 24 24" className="mr-2.5 size-4 shrink-0 fill-ink/45" aria-hidden="true">
              <path d="M17 10h-1V7a4 4 0 0 0-8 0v3H7a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-8a2 2 0 0 0-2-2Zm-7-3a2 2 0 1 1 4 0v3h-4V7Z" />
            </svg>
            <input
              type={showPassword ? 'text' : 'password'}
              name="password"
              placeholder="Password"
              autoComplete="current-password"
              required
              className="w-full bg-transparent text-sm text-ink placeholder:text-ink/45 focus:outline-none"
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              className="ml-2 cursor-pointer text-ink/45 transition hover:text-ink"
            >
              <svg viewBox="0 0 24 24" className="size-4 fill-none stroke-current" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z" />
                <circle cx="12" cy="12" r="3" />
                {!showPassword && <line x1="3" y1="3" x2="21" y2="21" />}
              </svg>
            </button>
          </label>

          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => setError('Password reset is coming soon.')}
              className="cursor-pointer text-xs font-medium text-ink/70 transition hover:text-ink"
            >
              Forgot password?
            </button>
          </div>

          {error && (
            <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={pending}
            className="mt-1 cursor-pointer rounded-xl bg-linear-to-b from-[#172b42] to-ink py-3 text-sm font-medium text-white shadow-[0_8px_20px_rgba(8,21,34,0.22)] transition hover:brightness-110 disabled:opacity-60"
          >
            {pending ? 'Signing in…' : 'Get Started'}
          </button>
        </form>

        {/* Divider */}
        <div className="my-5 flex items-center gap-3 text-xs text-ink/45">
          <span className="h-px flex-1 border-b border-dotted border-ink/20" />
          <span>Or sign in with</span>
          <span className="h-px flex-1 border-b border-dotted border-ink/20" />
        </div>

        {/* Social sign-in buttons */}
        <div className="grid grid-cols-3 gap-2.5">
          <button
            type="button"
            aria-label="Sign in with Google"
            onClick={() => setError('Google sign-in is not configured yet.')}
            className="flex h-11 cursor-pointer items-center justify-center rounded-xl border border-ink/8 bg-white shadow-xs transition hover:bg-ink/[0.03]"
          >
            <svg viewBox="0 0 24 24" className="size-4" aria-hidden="true">
              <path fill="#EA4335" d="M12 10.2v3.9h5.4c-.2 1.2-.9 2.3-2 3l3.2 2.5c1.9-1.7 3-4.3 3-7.4 0-.7-.1-1.4-.2-2H12Z" />
              <path fill="#34A853" d="M12 22c2.7 0 5-.9 6.6-2.4l-3.2-2.5c-.9.6-2 .9-3.4.9-2.6 0-4.8-1.8-5.6-4.2l-3.3 2.5C4.8 19.8 8.1 22 12 22Z" />
              <path fill="#FBBC05" d="M6.4 13.8c-.2-.6-.3-1.2-.3-1.8s.1-1.2.3-1.8L3.1 7.7C2.4 9 2 10.5 2 12s.4 3 1.1 4.3l3.3-2.5Z" />
              <path fill="#4285F4" d="M12 6c1.5 0 2.8.5 3.8 1.5l2.8-2.8C17 3.1 14.7 2 12 2 8.1 2 4.8 4.2 3.1 7.7l3.3 2.5C7.2 7.8 9.4 6 12 6Z" />
            </svg>
          </button>
        </div>
      </motion.div>
    </div>
  )
}
