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
import PropertyDetail from './pages/PropertyDetail'
import SupportPage from './pages/SupportPage'
import SupportGuide from './pages/SupportGuide'

import Navbar from './layouts/Navbar'
import Footer from './layouts/Footer'
import LegalNotice from './pages/LegalNotice'
import Terms from './pages/Terms'
import { defaultBroker } from './data/properties'
import { apiUrl } from './lib/auth'
import {
  clearStoredToken,
  createOrOpenInquiry,
  deleteInquiry,
  deleteProperty,
  exchangeGoogleCode,
  fetchCurrentUser,
  fetchInquiries,
  getStoredToken,
  logoutSession,
  sendChatMessage,
  setStoredToken,
  uploadE2EEPublicKey,
} from './lib/auth'
import {
  decryptFromPartner,
  decryptInquiryThread,
  encryptForPartner,
  ensureUserE2EEKeys,
  getPartnerPublicKey,
} from './lib/e2ee'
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
  return [
    incoming,
    ...list.filter((item) =>
      incoming.id && item.id ? item.id !== incoming.id : item.propertyId !== incoming.propertyId
    ),
  ]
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
  const [properties, setProperties] = useState([])
  const [loadingProperties, setLoadingProperties] = useState(true)
  const [inquiries, setInquiries] = useState(() => readStoredList(inquiriesKey))
  const [propertyQuery, setPropertyQuery] = useState('')
  const [socketConnected, setSocketConnected] = useState(false)
  const [typingPropertyId, setTypingPropertyId] = useState('')
  const [chatNotification, setChatNotification] = useState(null)
  const socketRef = useRef(null)
  const e2eeRef = useRef(null)
  const inquiriesRef = useRef(inquiries)
  useEffect(() => {
    inquiriesRef.current = inquiries
  }, [inquiries])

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
      if (!session?.user) {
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
        .then(async (data) => {
          if (!data?.inquiry) return
          const decrypted = await decryptInquiryThread(data.inquiry, e2eeRef.current?.privateKey)
          setInquiries((prev) => {
            const next = mergeInquiryThread(prev, decrypted)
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
      if (!session?.user) {
        navigate('/login')
        return
      }
      const nowIso = new Date().toISOString()
      const currentThread = inquiriesRef.current.find((item) =>
        payload.inquiryId ? item.id === payload.inquiryId : item.propertyId === payload.propertyId
      )
      const targetProp = properties.find((p) => p.id === payload.propertyId)
      const partnerPublicKey = getPartnerPublicKey(currentThread) || targetProp?.broker?.publicKey || ''
      const encryptedText =
        e2eeRef.current?.privateKey && partnerPublicKey
          ? await encryptForPartner(payload.text, e2eeRef.current.privateKey, partnerPublicKey)
          : payload.text

      const outgoingPayload = { ...payload, text: encryptedText, senderId: session.user.id }
      setInquiries((prev) =>
        prev.map((item) => {
          const matches = payload.inquiryId
            ? item.id === payload.inquiryId
            : item.propertyId === payload.propertyId
          if (!matches) return item
          const senderRole = item.isOwnerView ? 'broker' : 'user'
          return {
            ...item,
            lastMessage: payload.text,
            unreadCount: 0,
            messages: [...(item.messages || []), { sender: senderRole, text: payload.text, createdAt: nowIso }],
          }
        })
      )
      const socket = socketRef.current
      if (socket?.connected) {
        socket.emit('chat:send', outgoingPayload, async (res) => {
          if (res?.ok && res.inquiry) {
            const decrypted = await decryptInquiryThread(res.inquiry, e2eeRef.current?.privateKey)
            setInquiries((prev) => {
              const next = mergeInquiryThread(prev, decrypted)
              writeStoredList(inquiriesKey, next)
              return next
            })
            return
          }
          if (res?.code === 'SESSION_MISMATCH') {
            window.location.reload()
            return
          }
          if (res && !res.ok) {
            sendChatMessage(session.token, outgoingPayload)
              .then(async (data) => {
                if (!data?.inquiry) return
                const decrypted = await decryptInquiryThread(data.inquiry, e2eeRef.current?.privateKey)
                setInquiries((prev) => {
                  const next = mergeInquiryThread(prev, decrypted)
                  writeStoredList(inquiriesKey, next)
                  return next
                })
              })
              .catch(() => {})
          }
        })
        return
      }

      const data = await sendChatMessage(session.token, outgoingPayload)
      if (data?.inquiry) {
        const decrypted = await decryptInquiryThread(data.inquiry, e2eeRef.current?.privateKey)
        setInquiries((prev) => {
          const next = mergeInquiryThread(prev, decrypted)
          writeStoredList(inquiriesKey, next)
          return next
        })
      }
    },
    [navigate, properties, session]
  )

  const handleDeleteInquiry = useCallback(
    async (thread) => {
      if (!thread) return
      setInquiries((prev) => {
        const next = prev.filter((item) =>
          thread.id && item.id ? item.id !== thread.id : item.propertyId !== thread.propertyId
        )
        writeStoredList(inquiriesKey, next)
        return next
      })
      if (chatNotification?.inquiryId && thread.id && chatNotification.inquiryId === thread.id) {
        setChatNotification(null)
      }
      if (thread.id && session?.user) {
        deleteInquiry(session.token, thread.id).catch(() => {})
      }
      if (window.location.pathname.replace(/\/$/, '') === '/chat') {
        navigate('/chat')
      }
    },
    [chatNotification, navigate, session]
  )

  const handleDeleteProperty = useCallback(
    async (property) => {
      if (!property?.id || !session?.user) return
      await deleteProperty(session.token, property.id)
      setProperties((prev) => prev.filter((item) => item.id !== property.id))
      setSavedIds((prev) => {
        if (!prev.includes(property.id)) return prev
        const next = prev.filter((id) => id !== property.id)
        writeStoredList(savedKey, next)
        return next
      })
    },
    [session]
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
    setInquiries([])
    writeStoredList(inquiriesKey, [])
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
    let cancelled = false
    fetchCurrentUser(token)
      .then((data) => {
        if (cancelled) return
        const activeToken = data?.token || token
        if (activeToken) setStoredToken(activeToken)
        setSession({ user: data.user, token: activeToken })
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
    return () => {
      window.removeEventListener('popstate', syncPath)
    }
  }, [])

  useEffect(() => {
    function handleStorageSync(event) {
      if (event.key !== 'landhub.token') return
      const nextToken = event.newValue || ''
      if (!nextToken) {
        setSession(null)
        setInquiries([])
        return
      }
      fetchCurrentUser(nextToken)
        .then((data) => {
          setSession({ user: data.user, token: data?.token || nextToken })
        })
        .catch(() => {})
    }
    window.addEventListener('storage', handleStorageSync)
    return () => window.removeEventListener('storage', handleStorageSync)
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
    if (!session?.user?.id) {
      e2eeRef.current = null
      return undefined
    }
    let cancelled = false
    ensureUserE2EEKeys(session.user.id, session.user.e2eePublicKey, (publicKey) =>
      uploadE2EEPublicKey(session.token, publicKey)
    )
      .then(async (keys) => {
        if (cancelled || !keys) return
        e2eeRef.current = keys
        if (inquiriesRef.current.length > 0) {
          const decryptedList = await Promise.all(
            inquiriesRef.current.map((item) => decryptInquiryThread(item, keys.privateKey))
          )
          if (!cancelled) {
            setInquiries(decryptedList)
            writeStoredList(inquiriesKey, decryptedList)
          }
        }
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [session?.user?.id, session?.user?.e2eePublicKey, session?.token])

  useEffect(() => {
    if (!session?.user) {
      socketRef.current?.disconnect()
      socketRef.current = null
      return undefined
    }
    const socket = createChatSocket(session.token || '')
    socketRef.current = socket

    socket.on('connect', () => {
      setSocketConnected(true)
      fetchInquiries(session.token)
        .then(async (data) => {
          if (Array.isArray(data?.inquiries)) {
            const decrypted = await Promise.all(
              data.inquiries.map((item) => decryptInquiryThread(item, e2eeRef.current?.privateKey))
            )
            setInquiries(decrypted)
            writeStoredList(inquiriesKey, decrypted)
          }
        })
        .catch(() => {})
    })
    socket.on('disconnect', () => setSocketConnected(false))
    socket.on('chat:instant_message', async (payload) => {
      if (!payload?.inquiryId || !payload?.message) return
      if (payload.senderId && payload.senderId === session?.user?.id) return
      const existing = inquiriesRef.current.find((item) => item.id === payload.inquiryId)
      if (!existing) {
        fetchInquiries(session.token)
          .then(async (data) => {
            if (Array.isArray(data?.inquiries)) {
              const decrypted = await Promise.all(
                data.inquiries.map((item) => decryptInquiryThread(item, e2eeRef.current?.privateKey))
              )
              setInquiries(decrypted)
              writeStoredList(inquiriesKey, decrypted)
            }
          })
          .catch(() => {})
        return
      }
      const partnerPub = payload.senderPublicKey || getPartnerPublicKey(existing)
      const decryptedText = await decryptFromPartner(
        payload.message.text,
        e2eeRef.current?.privateKey,
        partnerPub
      )
      if (decryptedText === '🔒 Encrypted message') {
        fetchInquiries(session.token)
          .then(async (data) => {
            if (Array.isArray(data?.inquiries)) {
              const decrypted = await Promise.all(
                data.inquiries.map((item) => decryptInquiryThread(item, e2eeRef.current?.privateKey))
              )
              setInquiries(decrypted)
              writeStoredList(inquiriesKey, decrypted)
            }
          })
          .catch(() => {})
        return
      }
      const decryptedMsg = { ...payload.message, text: decryptedText }
      setInquiries((prev) => {
        const idx = prev.findIndex((item) => item.id === payload.inquiryId)
        if (idx === -1) return prev
        const target = prev[idx]
        const keyPatch = payload.senderPublicKey
          ? target.isOwnerView
            ? { buyerPublicKey: payload.senderPublicKey }
            : { ownerPublicKey: payload.senderPublicKey }
          : {}
        const updated = {
          ...target,
          ...keyPatch,
          lastMessage: decryptedText,
          unreadCount: (target.unreadCount || 0) + 1,
          messages: [...(target.messages || []), decryptedMsg],
        }
        const next = [updated, ...prev.filter((_, i) => i !== idx)]
        writeStoredList(inquiriesKey, next)
        return next
      })
    })
    socket.on('chat:inquiry_deleted', ({ id } = {}) => {
      if (!id) return
      setInquiries((prev) => {
        const next = prev.filter((item) => item.id !== id)
        writeStoredList(inquiriesKey, next)
        return next
      })
    })
    socket.on('chat:inquiry_updated', async (data) => {
      if (!data?.inquiry) return
      const decrypted = await decryptInquiryThread(data.inquiry, e2eeRef.current?.privateKey)
      setInquiries((prev) => {
        const next = mergeInquiryThread(prev, decrypted)
        writeStoredList(inquiriesKey, next)
        return next
      })
    })
    socket.on('chat:broker_typing', ({ propertyId, isTyping } = {}) => {
      setTypingPropertyId(isTyping && propertyId ? propertyId : '')
    })
    socket.on('chat:notification', (notif) => {
      if (!notif?.propertyTitle) return
      if (window.location.pathname.replace(/\/$/, '') === '/chat') return
      setChatNotification(notif)
    })

    return () => {
      setSocketConnected(false)
      setTypingPropertyId('')
      setChatNotification(null)
      socket.disconnect()
      if (socketRef.current === socket) {
        socketRef.current = null
      }
    }
  }, [session?.user, session?.token])

  useEffect(() => {
    let cancelled = false
    fetch(apiUrl('/api/properties'))
      .then((res) => (res.ok ? res.json() : { properties: [] }))
      .then((data) => {
        if (!cancelled && Array.isArray(data?.properties)) {
          setProperties(
            data.properties.map((item) => ({
              ...item,
              image: item.model3d?.previewPhotos?.[0] || item.image || '',
            }))
          )
        }
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoadingProperties(false)
      })
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    if (!session?.user) return
    let cancelled = false
    fetchInquiries(session.token)
      .then(async (data) => {
        if (!cancelled && Array.isArray(data?.inquiries)) {
          const decrypted = await Promise.all(
            data.inquiries.map((item) => decryptInquiryThread(item, e2eeRef.current?.privateKey))
          )
          if (!cancelled) {
            setInquiries(decrypted)
            writeStoredList(inquiriesKey, decrypted)
          }
        }
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [session?.user, session?.token, effectivePath])

  useEffect(() => {
    if (showIntro || path !== '/') return
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
    const mobileOrTouch = window.matchMedia('(pointer: coarse), (max-width: 767px)')
    let scroll

    function syncScroll() {
      scroll?.destroy()
      scroll =
        reduced.matches || mobileOrTouch.matches
          ? null
          : new LocomotiveScroll({
              lenisOptions: { anchors: true, lerp: 0.1 },
              scrollCallback: () => ScrollTrigger.update(),
            })
    }

    syncScroll()
    reduced.addEventListener('change', syncScroll)
    mobileOrTouch.addEventListener('change', syncScroll)
    return () => {
      reduced.removeEventListener('change', syncScroll)
      mobileOrTouch.removeEventListener('change', syncScroll)
      scroll?.destroy()
    }
  }, [showIntro, path])

  useEffect(() => {
    if (effectivePath !== '/chat' || !session?.user) return
    const requestedPropertyId = new URLSearchParams(search).get('property') || ''
    if (!requestedPropertyId) return
    const targetProperty = properties.find((p) => p.id === requestedPropertyId)
    if (!targetProperty) return
    if (inquiries.some((item) => item.propertyId === targetProperty.id && !item.isOwnerView)) return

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
  }, [effectivePath, search, session, inquiries, properties])

  if (showIntro) {
    return <Intro onComplete={() => setShowIntro(false)} />
  }

  let content = <Home />
  if (effectivePath === '/properties') {
    content = (
      <Properties
        properties={properties}
        loading={loadingProperties}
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
  if (effectivePath === '/property-detail') {
    const requestedPropertyId = new URLSearchParams(search).get('id') || ''
    content = (
      <PropertyDetail
        key={requestedPropertyId}
        propertyId={requestedPropertyId}
        properties={properties}
        session={session}
        savedIds={savedIds}
        onToggleSave={toggleSave}
        onOpenChat={openPropertyChat}
        onNavigateLogin={() => navigate('/login')}
      />
    )
  }
  if (effectivePath === '/chat') {
    const params = new URLSearchParams(search)
    const requestedInquiryId = params.get('inquiry') || ''
    const requestedPropertyId = params.get('property') || ''
    const activeProperty = properties.find((p) => p.id === requestedPropertyId) || null
    content = (
      <ChatPage
        session={session}
        inquiries={inquiries}
        activeInquiryId={requestedInquiryId}
        activeProperty={activeProperty}
        socketConnected={socketConnected}
        brokerTyping={Boolean(activeProperty ? typingPropertyId === activeProperty.id : typingPropertyId && inquiries[0]?.propertyId === typingPropertyId)}
        onSelectThread={(thread) =>
          navigate(
            thread.id
              ? `/chat?inquiry=${encodeURIComponent(thread.id)}&property=${encodeURIComponent(thread.propertyId)}`
              : `/chat?property=${encodeURIComponent(thread.propertyId)}`
          )
        }
        onMarkRead={(inquiryId) => {
          if (inquiryId) socketRef.current?.emit('chat:mark_read', { inquiryId })
        }}
        onSendMessage={handleSendChatMessage}
        onDeleteThread={handleDeleteInquiry}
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
        onPropertyCreated={(created) => {
          if (!created?.id) return
          const normalized = {
            ...created,
            image: created.model3d?.previewPhotos?.[0] || created.image || '',
          }
          setProperties((prev) => [normalized, ...prev.filter((p) => p.id !== normalized.id)])
        }}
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
        properties={properties}
        savedIds={savedIds}
        inquiries={inquiries}
        onToggleSave={toggleSave}
        onOpenChatByThread={(inq) =>
          navigate(
            inq.id
              ? `/chat?inquiry=${encodeURIComponent(inq.id)}&property=${encodeURIComponent(inq.propertyId)}`
              : `/chat?property=${encodeURIComponent(inq.propertyId)}`
          )
        }
        onDeleteInquiry={handleDeleteInquiry}
        onDeleteProperty={handleDeleteProperty}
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
  const unreadInquiryCount = inquiries.reduce((sum, item) => sum + (item.unreadCount || 0), 0)

  return (
    <div onClick={followLink}>
      <Navbar
        path={effectivePath}
        search={search}
        session={session}
        savedCount={savedIds.length}
        unreadCount={unreadInquiryCount}
        onLogout={handleLogout}
        propertyQuery={propertyQuery}
        onPropertyQueryChange={setPropertyQuery}
      />
      {content}
      {showPageFooter && <Footer isHome={false} />}

      {chatNotification && effectivePath !== '/chat' && (
        <div
          role="status"
          className="fixed right-4 bottom-4 z-50 flex w-[min(92vw,360px)] items-start gap-3 rounded-2xl border border-slate-200 bg-white p-4 text-ink shadow-2xl shadow-sky-950/20"
        >
          {chatNotification.senderPhoto ? (
            <img
              src={chatNotification.senderPhoto}
              alt={chatNotification.senderName}
              referrerPolicy="no-referrer"
              className="size-10 shrink-0 rounded-full object-cover"
            />
          ) : (
            <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-[#1d6ef5] text-sm font-bold text-white">
              {(chatNotification.senderName || 'U').slice(0, 1).toUpperCase()}
            </span>
          )}
          <div className="min-w-0 flex-1">
            <p className="text-xs font-bold text-[#1d6ef5]">
              New Inquiry • {chatNotification.propertyTitle}
            </p>
            <p className="truncate text-sm font-semibold">{chatNotification.senderName}</p>
            <div className="mt-2.5 flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  const target = chatNotification
                  setChatNotification(null)
                  navigate(
                    target.inquiryId
                      ? `/chat?inquiry=${encodeURIComponent(target.inquiryId)}&property=${encodeURIComponent(target.propertyId)}`
                      : `/chat?property=${encodeURIComponent(target.propertyId)}`
                  )
                }}
                className="cursor-pointer rounded-full bg-ink px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-sky-900"
              >
                Open Chat →
              </button>
              <button
                type="button"
                onClick={() => setChatNotification(null)}
                className="cursor-pointer text-xs font-medium text-ink/60 hover:text-ink"
              >
                Dismiss
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
