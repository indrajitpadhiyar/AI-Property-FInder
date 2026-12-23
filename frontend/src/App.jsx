import { useCallback, useEffect, useRef, useState } from 'react'
import LocomotiveScroll from 'locomotive-scroll'
import 'locomotive-scroll/locomotive-scroll.css'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Intro from './components/Intro/Intro'
import Account from './pages/Account'
import ChatPage from './pages/ChatPage'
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
import { defaultBroker, featuredDetailProperties, propertyCatalog } from './data/properties'
import {
  clearStoredToken,
  createOrOpenInquiry,
  exchangeGoogleCode,
  fetchCurrentUser,
  fetchInquiries,
  getStoredToken,
  logoutSession,
  sendChatMessage,
  setStoredToken,
} from './lib/auth'
import { createChatSocket } from './lib/socket'

const introKey = 'landhub.introShown'
const savedKey = 'landhub.savedProperties'
const inquiriesKey = 'landhub.inquiries'

function readStoredList(key) {
  try {
    const raw = window.localStorage.getItem(key)
    const parsed = raw ? JSON.parse(raw) : []
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function writeStoredList(key, list) {
  try {
    window.localStorage.setItem(key, JSON.stringify(list))
  } catch {
    // Ignore storage errors in restricted contexts.
  }
}

function mergeInquiryThread(list, incoming) {
  if (!incoming?.propertyId) return list
  return [incoming, ...list.filter((item) => item.propertyId !== incoming.propertyId)]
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
  const [savedIds, setSavedIds] = useState(() => readStoredList(savedKey))
  const [inquiries, setInquiries] = useState(() => readStoredList(inquiriesKey))
  const [propertyQuery, setPropertyQuery] = useState('')
  const [socketConnected, setSocketConnected] = useState(false)
  const [typingPropertyId, setTypingPropertyId] = useState('')
  const socketRef = useRef(null)

  const navigate = useCallback((url) => {
    window.history.pushState(null, '', url)
    setPath(window.location.pathname.replace(/\/$/, '') || '/')
    setSearch(window.location.search)
  }, [])

  const toggleSave = useCallback((id) => {
    setSavedIds((prev) => {
      const next = prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
      writeStoredList(savedKey, next)
      return next
    })
  }, [])

  const openPropertyChat = useCallback(
    (property) => {
      if (!session?.token) {
        navigate('/login')
        return
      }
      const broker = property.broker || defaultBroker
      const optimistic = {
        propertyId: property.id,
        propertyTitle: property.title,
        propertyLocation: property.location || '',
        propertyPrice: property.priceLabel || '',
        brokerName: broker.name,
        brokerRole: broker.role,
        brokerPhoto: broker.photo,
        lastMessage: `Started inquiry about ${property.title}`,
        messages: [
          {
            sender: 'broker',
            text: `Hi! I'm ${broker.name}. Ask me anything about ${property.title}!`,
            createdAt: new Date().toISOString(),
          },
        ],
      }
      setInquiries((prev) => {
        if (prev.some((item) => item.propertyId === property.id)) return prev
        const next = mergeInquiryThread(prev, optimistic)
        writeStoredList(inquiriesKey, next)
        return next
      })
      createOrOpenInquiry(session.token, {
        propertyId: property.id,
        propertyTitle: property.title,
        propertyLocation: property.location || '',
        propertyPrice: property.priceLabel || '',
        brokerName: broker.name,
        brokerRole: broker.role,
        brokerPhoto: broker.photo,
      })
        .then((data) => {
          if (!data?.inquiry) return
          setInquiries((prev) => {
            const next = mergeInquiryThread(prev, data.inquiry)
            writeStoredList(inquiriesKey, next)
            return next
          })
        })
        .catch(() => {})
      navigate(`/chat?property=${encodeURIComponent(property.id)}`)
    },
    [navigate, session]
  )

  const handleSendChatMessage = useCallback(
    async (payload) => {
      if (!session?.token) {
        navigate('/login')
        return
      }
      const socket = socketRef.current
      if (socket?.connected) {
        const res = await new Promise((resolve) => {
          socket.emit('chat:send', payload, (ack) => resolve(ack))
        })
        if (res?.ok && res.inquiry) {
          setInquiries((prev) => {
            const next = mergeInquiryThread(prev, res.inquiry)
            writeStoredList(inquiriesKey, next)
            return next
          })
          return
        }
        if (res && !res.ok) {
          throw new Error(res.message || 'Could not send message.')
        }
      }

      const data = await sendChatMessage(session.token, payload)
      if (data?.inquiry) {
        setInquiries((prev) => {
          const next = mergeInquiryThread(prev, data.inquiry)
          writeStoredList(inquiriesKey, next)
          return next
        })
      }
    },
    [navigate, session]
  )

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
    if (link.pathname.endsWith('.html')) return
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
    if (!session?.token) {
      socketRef.current?.disconnect()
      socketRef.current = null
      return undefined
    }
    const socket = createChatSocket(session.token)
    socketRef.current = socket

    socket.on('connect', () => setSocketConnected(true))
    socket.on('disconnect', () => setSocketConnected(false))
    socket.on('chat:inquiry_updated', (data) => {
      if (!data?.inquiry) return
      setInquiries((prev) => {
        const next = mergeInquiryThread(prev, data.inquiry)
        writeStoredList(inquiriesKey, next)
        return next
      })
    })
    socket.on('chat:broker_typing', ({ propertyId, isTyping } = {}) => {
      setTypingPropertyId(isTyping && propertyId ? propertyId : '')
    })

    return () => {
      setSocketConnected(false)
      setTypingPropertyId('')
      socket.disconnect()
      if (socketRef.current === socket) {
        socketRef.current = null
      }
    }
  }, [session?.token])

  useEffect(() => {
    if (!session?.token) return
    let cancelled = false
    fetchInquiries(session.token)
      .then((data) => {
        if (!cancelled && Array.isArray(data?.inquiries)) {
          setInquiries(data.inquiries)
          writeStoredList(inquiriesKey, data.inquiries)
        }
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [session?.token])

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

  useEffect(() => {
    if (effectivePath !== '/chat' || !session?.token) return
    const requestedPropertyId = new URLSearchParams(search).get('property') || ''
    if (!requestedPropertyId) return
    const targetProperty =
      propertyCatalog.find((p) => p.id === requestedPropertyId) ||
      featuredDetailProperties.find((p) => p.id === requestedPropertyId)
    if (!targetProperty) return
    if (inquiries.some((item) => item.propertyId === targetProperty.id)) return

    const broker = targetProperty.broker || defaultBroker
    createOrOpenInquiry(session.token, {
      propertyId: targetProperty.id,
      propertyTitle: targetProperty.title,
      propertyLocation: targetProperty.location || '',
      propertyPrice: targetProperty.priceLabel || '',
      brokerName: broker.name,
      brokerRole: broker.role,
      brokerPhoto: broker.photo,
    })
      .then((data) => {
        if (!data?.inquiry) return
        setInquiries((prev) => {
          const next = mergeInquiryThread(prev, data.inquiry)
          writeStoredList(inquiriesKey, next)
          return next
        })
      })
      .catch(() => {})
  }, [effectivePath, search, session, inquiries])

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
        onOpenChat={openPropertyChat}
        onNavigateLogin={() => navigate('/login')}
        query={propertyQuery}
        onQueryChange={setPropertyQuery}
      />
    )
  }
  if (effectivePath === '/chat') {
    const requestedPropertyId = new URLSearchParams(search).get('property') || ''
    const activeProperty =
      propertyCatalog.find((p) => p.id === requestedPropertyId) ||
      featuredDetailProperties.find((p) => p.id === requestedPropertyId) ||
      null
    content = (
      <ChatPage
        session={session}
        inquiries={inquiries}
        activeProperty={activeProperty}
        socketConnected={socketConnected}
        brokerTyping={Boolean(activeProperty ? typingPropertyId === activeProperty.id : typingPropertyId && inquiries[0]?.propertyId === typingPropertyId)}
        onSelectProperty={(id) => navigate(`/chat?property=${encodeURIComponent(id)}`)}
        onSendMessage={handleSendChatMessage}
        onNavigateLogin={() => navigate('/login')}
        onNavigateInquiries={() => navigate('/account?tab=inquiries')}
        onNavigateProperties={() => navigate('/properties')}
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
        inquiries={inquiries}
        onToggleSave={toggleSave}
        onOpenChatById={(propertyId) => navigate(`/chat?property=${encodeURIComponent(propertyId)}`)}
        onUserUpdate={(user) => setSession((prev) => (prev ? { ...prev, user } : prev))}
        onLogout={handleLogout}
        onNavigateLogin={() => navigate('/login')}
      />
    )
  }
  if (effectivePath === '/login') {
    content = <Login initialError={oauthError} onSuccess={handleAuthSuccess} />
  }

  const showPageFooter = effectivePath !== '/' && effectivePath !== '/login' && effectivePath !== '/chat'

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
