import { useEffect, useState } from 'react'
import { motion, useReducedMotion } from 'motion/react'

const links = [
  ['home', 'Home'],
  ['services', 'Services'],
  ['support', 'Support'],
  ['resources', 'Blog'],
]

export default function Navbar({ path, session, onLogout }) {
  const [sectionId, setActive] = useState('home')
  const active = path === '/' ? sectionId : path.startsWith('/support') ? 'support' : null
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

  return (
    <header className="fixed inset-x-0 top-3 z-50 mx-auto flex w-[94%] max-w-4xl items-center justify-between gap-1 rounded-full border border-white/60 bg-linear-to-br from-white/65 to-white/35 p-1.5 text-ink shadow-[inset_0_1px_2px_#fff9,inset_0_-1px_4px_#fff5,0_8px_30px_#0815221a] backdrop-blur-2xl backdrop-saturate-180 sm:top-5 sm:p-2 sm:pl-6">
      <a href="/#home" aria-label="LANDHUB home" className="hidden text-2xl font-black tracking-[-0.09em] [-webkit-text-stroke:1px] sm:block">LANDHUB</a>
      <nav aria-label="Main" className="flex items-center justify-between text-[clamp(11px,3.4vw,14px)] font-medium max-sm:flex-1 sm:gap-1">
        {links.map(([id, label]) => (
          <a key={id} href={id === 'support' ? '/support' : `/#${id}`} aria-current={active === id ? 'location' : undefined}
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
      {session ? (
        <button type="button" className="nav-action" onClick={onLogout}>Logout</button>
      ) : (
        <a className="nav-action" href="/login" aria-current={path === '/login' ? 'page' : undefined}>Login</a>
      )}
    </header>
  )
}
