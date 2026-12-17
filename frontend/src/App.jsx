import { useEffect, useState } from 'react'
import LocomotiveScroll from 'locomotive-scroll'
import 'locomotive-scroll/locomotive-scroll.css'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Intro from './components/Intro/Intro'
import Home from './pages/Home'
import Login from './pages/Login'
import SupportPage from './pages/SupportPage'
import SupportGuide from './pages/SupportGuide'

import Navbar from './layouts/Navbar'
import Terms from './pages/Terms'

const introKey = 'landhub.introShown'

export default function App() {
  const [path, setPath] = useState(() => window.location.pathname.replace(/\/$/, '') || '/')
  const [session, setSession] = useState(null)

  function navigate(url) {
    window.history.pushState(null, '', url)
    setPath(window.location.pathname)
  }

  function followLink(event) {
    if (event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    const link = event.target.closest('a[href]')
    if (!link || link.target || link.origin !== window.location.origin || link.pathname === window.location.pathname) return
    event.preventDefault()
    navigate(link.href)
  }

  useEffect(() => {
    function syncPath() {
      setPath(window.location.pathname.replace(/\/$/, '') || '/')
    }
    window.addEventListener('popstate', syncPath)
    return () => window.removeEventListener('popstate', syncPath)
  }, [])

  const [showIntro, setShowIntro] = useState(() => {
    if (path !== '/' || window.location.hash) return false
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false
    try {
      return window.sessionStorage.getItem(introKey) !== '1'
    } catch {
      return false
    }
  })

  useEffect(() => {
    if (!showIntro) return
    try {
      window.sessionStorage.setItem(introKey, '1')
    } catch {
      // The intro can still finish if session storage is read-only.
    }
  }, [showIntro])

  useEffect(() => {
    if (showIntro) return
    const target = document.getElementById(window.location.hash.slice(1))
    if (target) target.scrollIntoView()
    else window.scrollTo(0, 0)
  }, [path, showIntro])

  useEffect(() => {
    if (!session) return undefined
    const timer = window.setTimeout(() => setSession(null), 3600000)
    return () => window.clearTimeout(timer)
  }, [session])

  useEffect(() => {
    if (showIntro || path !== '/') return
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
  }, [showIntro, path])

  if (showIntro) {
    return <Intro onComplete={() => setShowIntro(false)} />
  }

  let content = <Home />
  if (path === '/support') content = <SupportGuide />
  if (path === '/support/form') content = <SupportPage />
  if (path === '/terms-and-conditions') content = <Terms />
  if (path === '/login') {
    content = <Login onSuccess={(result) => {
      setSession(result)
      navigate('/')
    }} />
  }

  return (
    <div onClick={followLink}>
      <Navbar path={path} session={session} onLogout={() => setSession(null)} />
      {content}
    </div>
  )
}
