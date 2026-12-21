import { useCallback, useEffect, useState } from 'react'
import LocomotiveScroll from 'locomotive-scroll'
import 'locomotive-scroll/locomotive-scroll.css'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Intro from './components/Intro/Intro'
import Account from './pages/Account'
import Home from './pages/Home'
import Login from './pages/Login'
import PostProperty from './pages/PostProperty'
import Properties from './pages/Properties'
import SupportPage from './pages/SupportPage'
import SupportGuide from './pages/SupportGuide'

import Navbar from './layouts/Navbar'
import Footer from './layouts/Footer'
import LegalNotice from './pages/LegalNotice'
import Terms from './pages/Terms'
import { clearStoredToken, exchangeGoogleCode, fetchCurrentUser, getStoredToken, logoutSession, setStoredToken } from './lib/auth'

const introKey = 'landhub.introShown'
const savedKey = 'landhub.savedProperties'

function readSavedIds() {
  try {
    const raw = window.localStorage.getItem(savedKey)
    const parsed = raw ? JSON.parse(raw) : []
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

export default function App() {
  const [path, setPath] = useState(() => {
    const params = new URLSearchParams(window.location.search)
    if (params.get('error')) return '/login'
    return window.location.pathname.replace(/\/$/, '') || '/'
  })
  const [search, setSearch] = useState(() => window.location.search)
  const [session, setSession] = useState(null)
  const [oauthCode] = useState(() => new URLSearchParams(window.location.search).get('code') || '')
  const [oauthError, setOauthError] = useState(() => new URLSearchParams(window.location.search).get('error') || '')
  const [savedIds, setSavedIds] = useState(() => readSavedIds())
  const [propertyQuery, setPropertyQuery] = useState('')

  const navigate = useCallback((url) => {
    window.history.pushState(null, '', url)
    setPath(window.location.pathname.replace(/\/$/, '') || '/')
    setSearch(window.location.search)
  }, [])

  const toggleSave = useCallback((id) => {
    setSavedIds((prev) => {
      const next = prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
      try {
        window.localStorage.setItem(savedKey, JSON.stringify(next))
      } catch {
        // Ignore storage errors in restricted contexts.
      }
      return next
    })
  }, [])

  const handleAuthSuccess = useCallback((result) => {
    if (result?.token) setStoredToken(result.token)
    setSession(result)
    navigate('/')
  }, [navigate])

  const handleLogout = useCallback(() => {
    const token = getStoredToken()
    clearStoredToken()
    setSession(null)
    logoutSession(token).catch(() => {})
    if (window.location.pathname.replace(/\/$/, '') === '/account') {
      navigate('/')
    }
  }, [navigate])

  useEffect(() => {
    if (oauthError) {
      window.history.replaceState(null, '', '/login')
      return
    }
    if (oauthCode) {
      let cancelled = false
      exchangeGoogleCode(oauthCode)
        .then((data) => {
          if (cancelled) return
          if (data?.token) setStoredToken(data.token)
          setSession(data)
          window.history.replaceState(null, '', '/')
          setPath('/')
          setSearch('')
        })
        .catch((err) => {
          if (cancelled) return
          setOauthError(err.message || 'Could not complete Google sign-in.')
          window.history.replaceState(null, '', '/login')
          setPath('/login')
          setSearch('')
        })
      return () => {
        cancelled = true
      }
    }

    const token = getStoredToken()
    if (!token) return
    let cancelled = false
    fetchCurrentUser(token)
      .then((data) => {
        if (!cancelled) setSession({ user: data.user, token })
      })
      .catch(() => {
        clearStoredToken()
      })
    return () => {
      cancelled = true
    }
  }, [oauthCode, oauthError])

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
      setSearch(window.location.search)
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

  const effectivePath = session && path === '/login' ? '/' : path

  useEffect(() => {
    if (session && path === '/login') {
      window.history.replaceState(null, '', '/')
    }
  }, [session, path])

  useEffect(() => {
    if (!session) return undefined
    const timer = window.setTimeout(() => {
      clearStoredToken()
      setSession(null)
    }, 3600000)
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
  if (effectivePath === '/properties') {
    content = (
      <Properties
        session={session}
        savedIds={savedIds}
        onToggleSave={toggleSave}
        onNavigateLogin={() => navigate('/login')}
        onNavigatePostProperty={() => navigate('/post-property')}
        onNavigateSupport={() => navigate('/support/form')}
        query={propertyQuery}
        onQueryChange={setPropertyQuery}
      />
    )
  }
  if (effectivePath === '/post-property') {
    content = (
      <PostProperty
        session={session}
        onNavigateLogin={() => navigate('/login')}
        onNavigateProperties={() => navigate('/properties')}
      />
    )
  }
  if (effectivePath === '/support') content = <SupportGuide />
  if (effectivePath === '/support/form') content = <SupportPage session={session} />
  if (effectivePath === '/terms-and-conditions') content = <Terms />
  if (effectivePath === '/privacy-policy') content = <LegalNotice />
  if (effectivePath === '/account') {
    const requestedTab = new URLSearchParams(search).get('tab') || ''
    content = (
      <Account
        key={requestedTab || 'default'}
        initialTab={requestedTab}
        session={session}
        savedIds={savedIds}
        onToggleSave={toggleSave}
        onUserUpdate={(user) => setSession((prev) => (prev ? { ...prev, user } : prev))}
        onLogout={handleLogout}
        onNavigateLogin={() => navigate('/login')}
      />
    )
  }
  if (effectivePath === '/login') {
    content = <Login initialError={oauthError} onSuccess={handleAuthSuccess} />
  }

  const showPageFooter = effectivePath !== '/' && effectivePath !== '/login'

  return (
    <div onClick={followLink}>
      <Navbar
        path={effectivePath}
        search={search}
        session={session}
        savedCount={savedIds.length}
        onLogout={handleLogout}
        propertyQuery={propertyQuery}
        onPropertyQueryChange={setPropertyQuery}
      />
      {content}
      {showPageFooter && <Footer isHome={false} />}
    </div>
  )
}
