import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, LayoutGroup, motion, useReducedMotion } from 'motion/react'

const links = [
  ['home', 'Home'],
  ['services', 'Services'],
  ['support', 'Support'],
  ['properties', 'Properties'],
]

export default function Navbar({
  path,
  search = '',
  session,
  savedCount = 0,
  unreadCount = 0,
  propertyQuery = '',
  onPropertyQueryChange,
}) {
  const isSavedView = path === '/account' && new URLSearchParams(search).get('tab') === 'saved'
  const [sectionId, setActive] = useState(() => {
    const hash = window.location.hash.slice(1)
    return links.some(([id]) => id === hash) ? hash : 'home'
  })
  const [searchOpen, setSearchOpen] = useState(false)
  const [avatarFailed, setAvatarFailed] = useState(false)
  const searchRef = useRef(null)
  const searchInputRef = useRef(null)
  const isProperties = path.startsWith('/properties')
  const activeSearchOpen = isProperties && searchOpen
  const active = path === '/' ? sectionId : path.startsWith('/support') ? 'support' : path.startsWith('/properties') ? 'properties' : null
  const reduced = useReducedMotion()
  const morph = reduced ? { duration: 0 } : { type: 'spring', stiffness: 280, damping: 30, mass: 0.85 }
  const fade = reduced ? { duration: 0 } : { duration: 0.2, ease: [0.22, 1, 0.36, 1] }
  const shellClass = path === '/account'
    ? 'border-white/90 bg-linear-to-br from-white/65 via-sky-100/30 to-white/40 shadow-[inset_0_2px_2px_#fff,inset_0_-2px_5px_#85b6e536,0_0_0_1px_#648ab51f,0_8px_28px_#1439601a] backdrop-blur-2xl backdrop-saturate-180'
    : 'border-white/60 bg-linear-to-br from-white/65 to-white/35 shadow-[inset_0_1px_2px_#fff9,inset_0_-1px_4px_#fff5,0_8px_30px_#0815221a] backdrop-blur-2xl backdrop-saturate-180'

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
    if (!activeSearchOpen) return
    const focusTimer = window.setTimeout(() => {
      searchInputRef.current?.focus({ preventScroll: true })
    }, 120)
    function handleOutside(event) {
      if (searchRef.current && !searchRef.current.contains(event.target)) {
        setSearchOpen(false)
      }
    }
    function handleEscape(event) {
      if (event.key === 'Escape') setSearchOpen(false)
    }
    document.addEventListener('mousedown', handleOutside)
    document.addEventListener('keydown', handleEscape)
    return () => {
      window.clearTimeout(focusTimer)
      document.removeEventListener('mousedown', handleOutside)
      document.removeEventListener('keydown', handleEscape)
    }
  }, [activeSearchOpen])

  return (
    <header ref={searchRef} className="fixed inset-x-0 top-3 z-50 mx-auto flex w-[95%] max-w-5xl items-center gap-1.5 text-ink sm:top-5 sm:gap-2">
      <LayoutGroup id="navbar-shell">
        <motion.div
          layout
          layoutDependency={activeSearchOpen}
          transition={morph}
          className={`relative rounded-full border ${shellClass} ${
            activeSearchOpen
              ? 'hidden h-[46px] shrink-0 items-center overflow-hidden px-4 sm:flex sm:h-[58px] sm:px-6'
              : 'min-w-0 flex-1 p-1 sm:p-2 sm:pl-6'
          }`}
        >
          <div className="flex min-w-0 items-center gap-1">
            <motion.a
              layout="position"
              layoutDependency={activeSearchOpen}
              transition={morph}
              href="/#home"
              aria-label="LANDHUB home"
              className={`shrink-0 text-xl font-black tracking-[-0.09em] [-webkit-text-stroke:1px] sm:text-2xl ${
                activeSearchOpen ? 'block' : 'hidden pr-1 sm:block'
              }`}
            >
              LANDHUB
            </motion.a>

            <AnimatePresence mode="popLayout" initial={false}>
              {!activeSearchOpen && (
                <motion.div
                  key="nav-items"
                  initial={reduced ? false : { opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={reduced ? undefined : { opacity: 0 }}
                  transition={fade}
                  className="flex min-h-9 min-w-0 flex-1 items-center justify-between gap-1 sm:min-h-11"
                >
                <LayoutGroup id="navbar-pill">
                  <nav aria-label="Main" className="flex min-w-0 items-center justify-between text-[11px] font-medium max-sm:flex-1 sm:mx-auto sm:justify-center sm:gap-1 sm:text-sm">
                    {links.map(([id, label]) => (
                      <a key={id} href={id === 'support' ? '/support' : id === 'properties' ? '/properties' : `/#${id}`} aria-current={active === id ? 'location' : undefined}
                        className="relative isolate shrink-0 rounded-full px-2 py-2 transition-colors hover:bg-white/20 sm:px-4 sm:py-3">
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
                  <div className="flex shrink-0 items-center gap-1 sm:gap-2">
                    <a
                      href="/account?tab=saved"
                      aria-label="Saved properties"
                      title="Saved properties"
                      aria-current={isSavedView ? 'page' : undefined}
                      className={`relative flex size-8 shrink-0 items-center justify-center rounded-full border transition sm:size-10 ${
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

                    <a
                      href="/account"
                      aria-label="Open profile page"
                      aria-current={path === '/account' && !isSavedView ? 'page' : undefined}
                      className={`relative flex shrink-0 cursor-pointer items-center gap-2 rounded-full border p-0.5 text-xs font-medium transition sm:p-1 sm:pr-3 sm:text-sm ${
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
                          className="size-7 rounded-full object-cover ring-1 ring-ink/10 sm:size-8"
                          referrerPolicy="no-referrer"
                        />
                      ) : (
                        <span className="flex size-7 items-center justify-center rounded-full bg-ink text-white sm:size-8">
                          <svg viewBox="0 0 24 24" className="size-4 fill-current" aria-hidden="true">
                            <path d="M12 12a4.5 4.5 0 1 0-4.5-4.5A4.5 4.5 0 0 0 12 12Zm0 2c-4.1 0-7.5 2.1-7.5 4.75V20h15v-1.25C19.5 16.1 16.1 14 12 14Z" />
                          </svg>
                        </span>
                      )}
                      <span className="hidden max-w-24 truncate sm:inline">{session.user.username}</span>
                      {unreadCount > 0 && (
                        <span className="flex min-w-4.5 items-center justify-center rounded-full bg-rose-600 px-1 text-[10px] leading-4 font-bold text-white">
                          {unreadCount > 9 ? '9+' : unreadCount}
                        </span>
                      )}
                    </a>
                  </div>
              ) : (
                <a className="nav-action" href="/login" aria-current={path === '/login' ? 'page' : undefined}>Login</a>
              )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </motion.div>

        {isProperties && (
          <motion.div
            layout
            layoutDependency={activeSearchOpen}
            transition={morph}
            className={`relative overflow-hidden rounded-full border ${
              activeSearchOpen
                ? `flex h-[46px] min-w-0 flex-1 items-center sm:h-[58px] ${shellClass}`
                : propertyQuery
                  ? 'flex h-[46px] w-[46px] shrink-0 items-center justify-center border-ink bg-ink text-white shadow-md sm:h-[58px] sm:w-[58px]'
                  : `flex h-[46px] w-[46px] shrink-0 items-center justify-center ${shellClass} text-ink hover:bg-white/80 sm:h-[58px] sm:w-[58px]`
            }`}
          >
            <AnimatePresence mode="popLayout" initial={false}>
              {activeSearchOpen ? (
                <motion.form
                  key="expanded-search"
                  initial={reduced ? false : { opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={reduced ? undefined : { opacity: 0 }}
                  transition={fade}
                  className="flex h-full w-full items-center gap-2.5 px-4 sm:px-5"
                  onSubmit={(event) => {
                    event.preventDefault()
                    setSearchOpen(false)
                  }}
                >
                  <svg viewBox="0 0 24 24" className="size-4.5 shrink-0 fill-none stroke-ink/55" strokeWidth="2" aria-hidden="true">
                    <circle cx="11" cy="11" r="6.5" />
                    <path d="m20 20-3.5-3.5" strokeLinecap="round" />
                  </svg>
                  <input
                    ref={searchInputRef}
                    type="search"
                    value={propertyQuery}
                    onChange={(event) => onPropertyQueryChange?.(event.target.value)}
                    placeholder="Search by city, locality, BHK, or title"
                    aria-label="Search properties"
                    className="h-full min-w-0 flex-1 bg-transparent text-sm leading-5 text-ink placeholder:text-ink/45 outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setSearchOpen(false)}
                    aria-label="Close search"
                    className="flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-full text-ink/70 transition duration-200 hover:scale-105 hover:bg-white/70 hover:text-ink"
                  >
                    ✕
                  </button>
                </motion.form>
              ) : (
                <motion.button
                  key="collapsed-search"
                  type="button"
                  initial={reduced ? false : { opacity: 0, scale: 0.85 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={reduced ? undefined : { opacity: 0, scale: 0.85 }}
                  transition={fade}
                  onClick={() => {
                    setSearchOpen(true)
                  }}
                  aria-label="Search properties"
                  aria-expanded={activeSearchOpen}
                  title="Search properties"
                  className="group flex size-full cursor-pointer items-center justify-center"
                >
                  <svg viewBox="0 0 24 24" className="size-5 fill-none stroke-current transition-transform duration-200 group-hover:scale-110" strokeWidth="2" aria-hidden="true">
                    <circle cx="11" cy="11" r="6.5" />
                    <path d="m20 20-3.5-3.5" strokeLinecap="round" />
                  </svg>
                </motion.button>
              )}
            </AnimatePresence>
          </motion.div>
        )}
      </LayoutGroup>
    </header>
  )
}
