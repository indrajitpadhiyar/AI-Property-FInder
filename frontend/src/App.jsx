import { useEffect, useState } from 'react'
import LocomotiveScroll from 'locomotive-scroll'
import 'locomotive-scroll/locomotive-scroll.css'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Intro from './components/Intro/Intro'
import Home from './pages/Home'
import Login from './pages/Login'

export default function App() {
  const [showIntro, setShowIntro] = useState(() => {
    if (typeof window === 'undefined') return false
    return !window.matchMedia('(prefers-reduced-motion: reduce)').matches
  })
  const [page, setPage] = useState('home')
  const [session, setSession] = useState(null)

  useEffect(() => {
    if (!session) return undefined
    const timer = window.setTimeout(() => setSession(null), 3600000)
    return () => window.clearTimeout(timer)
  }, [session])

  useEffect(() => {
    if (showIntro || page !== 'home') return
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
    let scroll

    function syncScroll() {
      scroll?.destroy()
      scroll = reduced.matches ? null : new LocomotiveScroll({
        lenisOptions: { anchors: true, lerp: 0.1 },
        scrollCallback: () => ScrollTrigger.update(),
      })
    }

    syncScroll()
    reduced.addEventListener('change', syncScroll)
    return () => {
      reduced.removeEventListener('change', syncScroll)
      scroll?.destroy()
    }
  }, [showIntro, page])

  if (showIntro) {
    return <Intro onComplete={() => setShowIntro(false)} />
  }

  if (page === 'login') {
    return (
      <Login
        onSuccess={(result) => {
          setSession(result)
          setPage('home')
        }}
        onBack={() => setPage('home')}
      />
    )
  }

  return (
    <Home
      session={session}
      onLoginClick={() => setPage('login')}
      onLogout={() => setSession(null)}
    />
  )
}
