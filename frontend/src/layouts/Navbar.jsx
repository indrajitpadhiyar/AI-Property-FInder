import { useEffect, useRef, useState } from 'react'
import { LayoutGroup, motion, useReducedMotion } from 'motion/react'

const links = [
  ['home', 'Home'],
  ['services', 'Services'],
  ['support', 'Support'],
  ['properties', 'Properties'],
]

export default function Navbar({ path, search = '', session, savedCount = 0, onLogout }) {
  const isSavedView = path === '/account' && new URLSearchParams(search).get('tab') === 'saved'
  const [sectionId, setActive] = useState(() => {
    const hash = window.location.hash.slice(1)
    return links.some(([id]) => id === hash) ? hash : 'home'
  })
  const [menuOpen, setMenuOpen] = useState(false)
  const [avatarFailed, setAvatarFailed] = useState(false)
  const menuRef = useRef(null)
  const active = path === '/' ? sectionId : path.startsWith('/support') ? 'support' : path.startsWith('/properties') ? 'properties' : null
  const reduced = useReducedMotion()

  useEffect(() => {
    if (path !== '/') return
    const sections = links.map(([id]) => document.getElementById(id)).filter(Boolean)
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
  }, [path])

  useEffect(() => {
    if (!menuOpen) return
    function handleOutside(event) {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setMenuOpen(false)
      }
    }
    function handleEscape(event) {
      if (event.key === 'Escape') setMenuOpen(false)
    }
    document.addEventListener('mousedown', handleOutside)
    document.addEventListener('keydown', handleEscape)
    return () => {
      document.removeEventListener('mousedown', handleOutside)
      document.removeEventListener('keydown', handleEscape)
    }
  }, [menuOpen])

  return (
    <header className={`fixed inset-x-0 top-3 z-50 mx-auto flex w-[94%] max-w-4xl items-center justify-between gap-1 rounded-full border p-1.5 text-ink sm:top-5 sm:p-2 sm:pl-6 ${
      path === '/account'
        ? 'border-white/90 bg-linear-to-br from-white/65 via-sky-100/30 to-white/40 shadow-[inset_0_2px_2px_#fff,inset_0_-2px_5px_#85b6e536,0_0_0_1px_#648ab51f,0_8px_28px_#1439601a] backdrop-blur-2xl backdrop-saturate-180'
        : 'border-white/60 bg-linear-to-br from-white/65 to-white/35 shadow-[inset_0_1px_2px_#fff9,inset_0_-1px_4px_#fff5,0_8px_30px_#0815221a] backdrop-blur-2xl backdrop-saturate-180'
    }`}>
      <a href="/#home" aria-label="LANDHUB home" className="hidden text-2xl font-black tracking-[-0.09em] [-webkit-text-stroke:1px] sm:block">
        LANDHUB
      </a>
      <LayoutGroup id="navbar-pill">
        <nav aria-label="Main" className="flex items-center justify-between text-[clamp(11px,3.4vw,14px)] font-medium max-sm:flex-1 sm:gap-1">
          {links.map(([id, label]) => (
            <a key={id} href={id === 'support' ? '/support' : id === 'properties' ? '/properties' : `/#${id}`} aria-current={active === id ? 'location' : undefined}
              className="relative isolate rounded-full px-[1.6vw] py-3 transition-colors hover:bg-white/20 sm:px-4">
              {active === id && (
                <motion.span aria-hidden="true" layoutId="nav-highlight"
                  transition={reduced ? { duration: 0 } : { type: 'tween', duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                  className="absolute inset-0 -z-10 rounded-full border border-white/75 bg-white/55 shadow-[inset_0_1px_4px_white,0_3px_10px_#08152220] backdrop-blur-xl" />
              )}
              {label}
            </a>
          ))}
        </nav>
      </LayoutGroup>
      {session ? (
        <div className="flex items-center gap-2">
          <a
            href="/account?tab=saved"
            aria-label="Saved properties"
            title="Saved properties"
            aria-current={isSavedView ? 'page' : undefined}
            className={`relative flex size-10 shrink-0 items-center justify-center rounded-full border transition ${
              isSavedView
                ? 'border-ink bg-ink text-white shadow-md'
                : 'border-white/80 bg-white/75 text-ink shadow-xs hover:bg-white'
            }`}
          >
            <svg
              viewBox="0 0 24 24"
              className="size-4.5 fill-none stroke-current"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M12 20.5s-7.5-4.7-9.5-9A5.4 5.4 0 0 1 12 6.2a5.4 5.4 0 0 1 9.5 5.3c-2 4.3-9.5 9-9.5 9Z" />
            </svg>
            {savedCount > 0 && (
              <span className="absolute -top-1 -right-1 flex min-w-4.5 items-center justify-center rounded-full bg-rose-600 px-1 text-[10px] leading-4 font-bold text-white shadow-xs">
                {savedCount > 9 ? '9+' : savedCount}
              </span>
            )}
          </a>

          <div ref={menuRef} className="relative">
            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-label="Open profile menu"
              aria-expanded={menuOpen}
              aria-current={path === '/account' && !isSavedView ? 'page' : undefined}
              className={`flex cursor-pointer items-center gap-2 rounded-full border p-1 pr-2.5 text-xs font-medium transition sm:pr-3 sm:text-sm ${
                path === '/account' && !isSavedView
                  ? 'border-ink bg-ink text-white shadow-md'
                  : 'border-white/80 bg-white/75 text-ink shadow-xs hover:bg-white'
              }`}
            >
            {session.user.avatar && !avatarFailed ? (
              <img
                src={session.user.avatar}
                alt={session.user.username}
                onError={() => setAvatarFailed(true)}
                className="size-8 rounded-full object-cover ring-1 ring-ink/10"
                referrerPolicy="no-referrer"
              />
            ) : (
              <span className="flex size-8 items-center justify-center rounded-full bg-ink text-white">
                <svg viewBox="0 0 24 24" className="size-4 fill-current" aria-hidden="true">
                  <path d="M12 12a4.5 4.5 0 1 0-4.5-4.5A4.5 4.5 0 0 0 12 12Zm0 2c-4.1 0-7.5 2.1-7.5 4.75V20h15v-1.25C19.5 16.1 16.1 14 12 14Z" />
                </svg>
              </span>
            )}
            <span className="hidden max-w-24 truncate sm:inline">{session.user.username}</span>
          </button>

          {menuOpen && (
            <div className="absolute right-0 mt-2 w-56 rounded-2xl border border-white/70 bg-white/95 p-2 text-ink shadow-xl shadow-sky-950/15 backdrop-blur-xl">
              <div className="border-b border-ink/10 px-3 py-2">
                <p className="truncate text-sm font-semibold">{session.user.username}</p>
                <p className="truncate text-xs text-ink/65">{session.user.email}</p>
              </div>
              <a
                href="/account"
                onClick={() => setMenuOpen(false)}
                aria-current={path === '/account' ? 'page' : undefined}
                className={`mt-1 block rounded-xl px-3 py-2 text-sm font-medium transition ${
                  path === '/account' ? 'bg-sky-100 font-semibold text-ink' : 'hover:bg-sky-50'
                }`}
              >
                Profile &amp; Account
              </a>
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false)
                  onLogout()
                }}
                className="mt-0.5 block w-full cursor-pointer rounded-xl px-3 py-2 text-left text-sm font-medium text-red-700 transition hover:bg-red-50"
              >
                Logout
              </button>
            </div>
            )}
          </div>
        </div>
      ) : (
        <a className="nav-action" href="/login" aria-current={path === '/login' ? 'page' : undefined}>Login</a>
      )}
    </header>
  )
}
