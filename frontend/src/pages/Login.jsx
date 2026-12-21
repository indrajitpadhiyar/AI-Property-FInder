import { useEffect, useState } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import clouds from '../assets/images/HeroSectionAssets/Fluffy Panoramic Cumulus Cloud Cutout.png'
import landhubLogo from '../assets/images/HeroSectionAssets/Screenshot 2026-12-14 133528.png'
import { apiUrl, exchangeGoogleCode } from '../lib/auth'


export default function Login({ initialError = '', onSuccess }) {
  const reduced = useReducedMotion()
  const [oauthCode] = useState(() => new URLSearchParams(window.location.search).get('code') || '')
  const [oauthError] = useState(() => initialError || new URLSearchParams(window.location.search).get('error') || '')

  const [showPassword, setShowPassword] = useState(false)
  const [pending, setPending] = useState(() => Boolean(oauthCode))
  const [error, setError] = useState(() => oauthError)

  const [registering, setRegistering] = useState(false)
  const [created, setCreated] = useState(false)

  useEffect(() => {
    if (!oauthCode && !oauthError) return

    if (!oauthCode) {
      window.history.replaceState(null, '', '/login')
      return
    }

    let cancelled = false
    exchangeGoogleCode(oauthCode)
      .then((data) => {
        if (cancelled) return
        window.history.replaceState(null, '', '/login')
        onSuccess(data)
      })
      .catch((err) => {
        if (cancelled) return
        window.history.replaceState(null, '', '/login')
        setError(err.message || 'Could not complete Google sign-in.')
        setPending(false)
      })
    return () => {
      cancelled = true
    }
  }, [oauthCode, oauthError, onSuccess])

  function switchMode(signup) {
    setRegistering(signup)
    setShowPassword(false)
    setError('')
    setCreated(false)
  }

  async function handleSubmit(event) {
    event.preventDefault()
    const form = event.currentTarget
    if (pending) return
    setCreated(false)
    setPending(true)
    setError('')
    try {
      const controller = new AbortController()
      const timer = window.setTimeout(() => controller.abort(), 12000)
      const response = await fetch(apiUrl(registering ? '/api/auth/register' : '/api/auth/login'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(Object.fromEntries(new FormData(form))),
        signal: controller.signal,
      })
      window.clearTimeout(timer)
      const result = await response.json().catch(() => ({}))
      if (!response.ok || !result.user || (!registering && !result.token)) {
        setError(result.message || 'Unable to continue. Please try again.')
        return
      }
      if (registering && !result.token) {
        form.elements.namedItem('password').value = ''
        switchMode(false)
        setCreated(true)
        return
      }
      form.reset()
      onSuccess(result)
    } catch (err) {
      setError(
        err?.name === 'AbortError'
          ? 'Request timed out. Make sure the backend server is running.'
          : 'Account service is unavailable. Please try again later.'
      )
    } finally {
      setPending(false)
    }
  }

  return (
    <div className="relative isolate flex min-h-dvh w-full items-center justify-center bg-linear-to-b from-[#8bcef1] via-[#e3f2fa] to-[#f8fafc] px-4 pt-28 pb-12 text-ink">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
        <img src={clouds} alt="" className="absolute -left-[21%] -bottom-[10%] h-[61%] w-[85%] object-cover opacity-80" />
        <img src={clouds} alt="" className="absolute -right-[12%] -bottom-[8%] h-[46%] w-[75%] -scale-x-100 object-cover opacity-75" />
        <div className="absolute inset-0 bg-linear-to-t from-white via-white/10 to-transparent" />
        <div className="absolute top-[36%] left-1/2 w-[max(95vw,90svh)] -translate-x-1/2 aspect-square">
          {[0, 1, 2].map(i => (
          <div key={i} style={{ width: (100 - i * 17) + '%', top: i * 8.5 + '%' }}
            className="absolute left-1/2 aspect-square -translate-x-1/2 rounded-full border border-white/60" />
          ))}
        </div>
      </div>


      {/* Frosted glass sign-in card */}
      <motion.div
        layout={reduced ? false : "size"}
        initial={reduced ? false : { opacity: 0, y: 18, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        className="relative z-10 w-full max-w-[450px] rounded-[34px] border border-slate-400/30 bg-linear-to-br from-cyan-100/45 via-white/70 to-white/60 p-6 shadow-[inset_0_2px_5px_#ffffff80,inset_0_-2px_6px_#ffffff45,inset_0_0_18px_#ffffff38,0_10px_35px_#23669024] backdrop-blur-[9px] backdrop-saturate-125 sm:p-8"
      >
        <img src={landhubLogo} alt="LANDHUB" className="mx-auto mb-4 h-20 w-40 object-contain drop-shadow-sm" />

        <h1 className="text-center text-2xl font-bold tracking-tight text-ink">
          {registering ? 'Create your account' : 'Sign in with email'}
        </h1>
        <p className="mx-auto mt-2 max-w-[29ch] text-center text-sm leading-relaxed text-ink/75">
          {registering ? 'Join LandHub to save properties and plan tours.' : 'Access saved properties, guided tours, and your LandHub account.'}
        </p>

        <form onSubmit={handleSubmit} className="mt-6 grid grid-cols-1 gap-3">
          {created && <p role="status" className="text-center text-sm text-emerald-900">Account created. Sign in to continue.</p>}
          {registering && (
            <motion.input
              initial={reduced ? false : { opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              name="username" placeholder="Username" aria-label="Username"
              autoComplete="username" required maxLength={64}
              className="w-full rounded-xl ring-1 ring-white/25 bg-slate-400/15 px-3.5 py-3 text-sm placeholder:text-ink/75 focus:bg-white/15 focus:ring-1 focus:ring-sky-600/50 focus:outline-none"
            />
          )}
          {/* Email field */}
          <label className="relative flex items-center rounded-xl bg-slate-400/15 px-3.5 py-3 ring-1 ring-white/25 transition focus-within:bg-white/15 focus-within:ring-sky-600/50">
            <svg viewBox="0 0 24 24" className="mr-2.5 size-4 shrink-0 fill-ink/55" aria-hidden="true">
              <path d="M20 4H4a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2Zm0 4-8 5-8-5V6l8 5 8-5v2Z" />
            </svg>
            <input
              type="email"
              name="email"
              placeholder="Email" aria-label="Email" maxLength={254}
              autoComplete={registering ? 'email' : 'username'}
              required
              className="min-w-0 flex-1 bg-transparent text-sm text-ink placeholder:text-ink/75 focus:outline-none"
            />
          </label>

          {/* Password field */}
          <label className="relative flex items-center rounded-xl bg-slate-400/15 px-3.5 py-3 ring-1 ring-white/25 transition focus-within:bg-white/15 focus-within:ring-sky-600/50">
            <svg viewBox="0 0 24 24" className="mr-2.5 size-4 shrink-0 fill-ink/55" aria-hidden="true">
              <path d="M17 10h-1V7a4 4 0 0 0-8 0v3H7a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-8a2 2 0 0 0-2-2Zm-7-3a2 2 0 1 1 4 0v3h-4V7Z" />
            </svg>
            <input
              type={showPassword ? 'text' : 'password'}
              name="password"
              placeholder={registering ? 'Password (8+ characters)' : 'Password'}
              aria-label="Password"
              minLength={registering ? 8 : undefined}
              maxLength={256}
              autoComplete={registering ? 'new-password' : 'current-password'}
              required
              className="min-w-0 flex-1 bg-transparent text-sm text-ink placeholder:text-ink/75 focus:outline-none"
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              className="ml-2 cursor-pointer text-ink/75 transition hover:text-ink"
            >
              <svg viewBox="0 0 24 24" className="size-4 fill-none stroke-current" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z" />
                <circle cx="12" cy="12" r="3" />
                {!showPassword && <line x1="3" y1="3" x2="21" y2="21" />}
              </svg>
            </button>
          </label>

          <div className={registering ? 'hidden' : 'flex justify-end'}>
            <button
              type="button"
              onClick={() => setError('Password reset is coming soon.')}
              className="cursor-pointer text-xs font-medium text-ink/75 transition hover:text-ink"
            >
              Forgot password?
            </button>
          </div>

          {error && (
            <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-xs font-medium text-red-800">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={pending}
            className="group relative isolate mt-1 min-h-12 w-full cursor-pointer overflow-hidden rounded-full border border-white/90 bg-linear-to-b from-sky-200/35 via-sky-400/15 to-sky-300/30 px-4 py-3 text-sm font-semibold text-ink shadow-[inset_0_2px_3px_#fff,inset_0_-3px_6px_#398ab433,inset_0_0_9px_#ffffffa6,0_0_0_1px_#418cbb38,0_5px_14px_#2177a529] backdrop-blur-xl backdrop-saturate-180 motion-safe:transition-all motion-safe:duration-300 hover:bg-sky-200/35 motion-safe:hover:-translate-y-0.5 motion-safe:active:scale-[.98] disabled:opacity-70"
          >
            <span aria-hidden="true" className="absolute inset-x-1 top-0.5 -z-10 h-1/2 rounded-[inherit] bg-linear-to-b from-white/75 to-white/0" />
            <span aria-hidden="true" className="absolute inset-y-0 -left-1/2 -z-10 w-1/3 -skew-x-20 bg-linear-to-r from-transparent via-white/65 to-transparent motion-safe:transition-transform motion-safe:duration-700 motion-safe:group-hover:translate-x-[500%]" />
            {registering
              ? (pending ? 'Creating account...' : 'Create account')
              : (pending ? 'Signing in...' : 'Get Started')}
          </button>
        </form>

        {/* Divider */}
        <div className="my-5 flex items-center gap-3 text-xs text-ink/75">
          <span className="h-px flex-1 border-b border-dotted border-slate-400/30" />
          <span>or</span>
          <span className="h-px flex-1 border-b border-dotted border-slate-400/30" />
        </div>

        <button
          type="button"
          disabled={pending}
          onClick={() => {
            setError('')
            setPending(true)
            window.location.href = apiUrl('/api/auth/google')
          }}
          className="flex min-h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-full border border-slate-300/60 bg-white/50 px-2 text-sm font-medium shadow-xs motion-safe:transition-all hover:bg-white/15 hover:shadow-sm motion-safe:active:scale-[.98] disabled:opacity-70"
        >
            <svg viewBox="0 0 24 24" className="size-5 shrink-0 rounded-full bg-white p-0.5" aria-hidden="true">
              <path fill="#EA4335" d="M12 10.2v3.9h5.4c-.2 1.2-.9 2.3-2 3l3.2 2.5c1.9-1.7 3-4.3 3-7.4 0-.7-.1-1.4-.2-2H12Z" />
              <path fill="#34A853" d="M12 22c2.7 0 5-.9 6.6-2.4l-3.2-2.5c-.9.6-2 .9-3.4.9-2.6 0-4.8-1.8-5.6-4.2l-3.3 2.5C4.8 19.8 8.1 22 12 22Z" />
              <path fill="#FBBC05" d="M6.4 13.8c-.2-.6-.3-1.2-.3-1.8s.1-1.2.3-1.8L3.1 7.7C2.4 9 2 10.5 2 12s.4 3 1.1 4.3l3.3-2.5Z" />
              <path fill="#4285F4" d="M12 6c1.5 0 2.8.5 3.8 1.5l2.8-2.8C17 3.1 14.7 2 12 2 8.1 2 4.8 4.2 3.1 7.7l3.3 2.5C7.2 7.8 9.4 6 12 6Z" />
            </svg>
          Continue with Google
        </button>

        <p className="mt-5 text-center text-sm text-ink/75">
          {registering ? 'Already have an account?' : 'New to LandHub?'}{' '}
          <button type="button" disabled={pending} onClick={() => switchMode(!registering)}
            className="cursor-pointer font-semibold text-ink underline underline-offset-4 transition-colors hover:text-ink/80">
            {registering ? 'Sign in' : 'Create account'}
          </button>
        </p>
      </motion.div>
    </div>
  ) 
}