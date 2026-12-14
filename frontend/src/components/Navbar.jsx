import { useEffect, useRef, useState } from 'react'
import { motion, useReducedMotion } from 'motion/react'

const links = [
  ['home', 'Home'],
  ['services', 'Services'],
  ['support', 'Support'],
  ['resources', 'Blog'],
]

export default function Navbar() {
  const [active, setActive] = useState('home')
  const reduced = useReducedMotion()

  useEffect(() => {
    const sections = links.map(([id]) => document.getElementById(id))
    function update() {
      const section = sections.findLast(el => el.getBoundingClientRect().top <= window.innerHeight * 0.28)
      setActive(section?.id ?? 'home')
    }
    update()
    window.addEventListener('scroll', update, { passive: true })
    window.addEventListener('resize', update)
    return () => {
      window.removeEventListener('scroll', update)
      window.removeEventListener('resize', update)
    }
  }, [])

  return (
    <header className="fixed inset-x-0 top-3 z-50 mx-auto flex w-[94%] max-w-4xl items-center justify-between gap-1 rounded-full border border-white/60 bg-linear-to-br from-white/65 to-white/35 p-1.5 text-ink shadow-[inset_0_1px_2px_#fff9,inset_0_-1px_4px_#fff5,0_8px_30px_#0815221a] backdrop-blur-2xl backdrop-saturate-180 sm:top-5 sm:p-2 sm:pl-6">
      <a href="#home" aria-label="FIND home" className="hidden text-2xl font-black tracking-[-0.09em] [-webkit-text-stroke:1px] sm:block">FIND</a>
      <nav aria-label="Main" className="flex items-center justify-between text-[clamp(11px,3.4vw,14px)] font-medium max-sm:flex-1 sm:gap-1">
        {links.map(([id, label]) => (
          <a key={id} href={`#${id}`} aria-current={active === id ? 'location' : undefined}
            className="relative isolate rounded-full px-[1.6vw] py-3 transition-colors hover:bg-white/20 sm:px-4">
            {active === id && (
              <motion.span aria-hidden="true" layoutId="nav-highlight"
                transition={reduced ? { duration: 0 } : { type: 'spring', stiffness: 340, damping: 32 }}
                className="absolute inset-0 -z-10 rounded-full border border-white/75 bg-white/55 shadow-[inset_0_1px_4px_white,0_3px_10px_#08152220] backdrop-blur-xl" />
            )}
            {label}
          </a>
        ))}
      </nav>
      <Login />
    </header>
  )
}

function Login() {
  const dialog = useRef(null)
  const [session, setSession] = useState(null)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!session) return
    const timer = setTimeout(() => setSession(null), 3600000)
    return () => clearTimeout(timer)
  }, [session])

  async function login(event) {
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
      setSession(result)
      form.reset()
      dialog.current.close()
    } catch {
      setError('Login is unavailable. Please try again later.')
    } finally {
      setPending(false)
    }
  }

  return (
    <>
      <button type="button" className="cursor-pointer rounded-full bg-ink/90 px-3 py-3 text-xs font-medium text-white transition-colors hover:bg-ink sm:px-6 sm:text-sm"
        onClick={() => session ? setSession(null) : dialog.current.showModal()}>
        {session ? 'Logout' : 'Login'}
      </button>
      <dialog ref={dialog} aria-labelledby="login-title" data-lenis-prevent=""
        onClose={() => setError('')}
        className="m-auto w-[min(92vw,420px)] rounded-3xl border border-white/70 bg-white/95 p-7 text-ink shadow-xl backdrop:bg-ink/40 backdrop:backdrop-blur-sm">
        <form onSubmit={login} className="grid gap-5">
          <div className="flex items-center justify-between">
            <h2 id="login-title" className="text-3xl tracking-tight">Login to FIND</h2>
            <button type="button" aria-label="Close" className="cursor-pointer px-2 text-2xl" onClick={() => dialog.current.close()}>×</button>
          </div>
          <label className="grid gap-2">Email
            <input className="rounded-xl border border-ink/25 bg-white p-3" type="email" name="email" autoComplete="username" required />
          </label>
          <label className="grid gap-2">Password
            <input className="rounded-xl border border-ink/25 bg-white p-3" type="password" name="password" autoComplete="current-password" required />
          </label>
          {error && <p role="alert" className="text-sm text-red-800">{error}</p>}
          <button type="submit" disabled={pending} className="cursor-pointer rounded-full bg-ink py-3 text-white disabled:opacity-60">
            {pending ? 'Logging in…' : 'Login'}
          </button>
        </form>
      </dialog>
    </>
  )
}
