import { useEffect, useRef, useState } from 'react'
import { defaultBroker, makeBrokerAvatar } from '../data/properties'

const quickPrompts = [
  'Is this property still available?',
  'Can we schedule a site visit this week?',
  'Please share floor plan & 3D tour details.',
]

function initialsFromName(name) {
  return (name || 'U')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('') || 'U'
}

function threadParty(thread) {
  if (thread?.isOwnerView) {
    const name = thread.buyerName || 'Property Seeker'
    return {
      name,
      role: 'Buyer Inquiry',
      photo: thread.buyerPhoto || makeBrokerAvatar(initialsFromName(name), '#1d6ef5', '#bfdbfe'),
      badge: 'Buyer',
    }
  }
  const name = thread?.brokerName || defaultBroker.name
  return {
    name,
    role: thread?.brokerRole || defaultBroker.role,
    photo: thread?.brokerPhoto || makeBrokerAvatar(initialsFromName(name), '#0f4c81', '#7dd3fc'),
    badge: 'Property Owner',
  }
}

export default function ChatPage({
  session,
  inquiries = [],
  activeInquiryId = '',
  activeProperty,
  socketConnected = false,
  brokerTyping = false,
  onSelectThread,
  onMarkRead,
  onSendMessage,
  onDeleteThread,
  onNavigateLogin,
  onNavigateInquiries,
  onNavigateProperties,
}) {
  const [text, setText] = useState('')
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')
  const bottomRef = useRef(null)

  const matchedInquiry =
    (activeInquiryId && inquiries.find((item) => item.id === activeInquiryId)) ||
    (activeProperty && inquiries.find((item) => item.propertyId === activeProperty.id && !item.isOwnerView)) ||
    (activeProperty && inquiries.find((item) => item.propertyId === activeProperty.id)) ||
    null

  const activeThread = matchedInquiry || (activeProperty
    ? {
        propertyId: activeProperty.id,
        propertyTitle: activeProperty.title,
        propertyLocation: activeProperty.location,
        propertyPrice: activeProperty.priceLabel,
        brokerName: activeProperty.broker?.name || defaultBroker.name,
        brokerRole: activeProperty.broker?.role || defaultBroker.role,
        brokerPhoto: activeProperty.broker?.photo || defaultBroker.photo,
        isOwnerView: false,
        messages: [
          {
            sender: 'broker',
            text: `Hi! I'm ${activeProperty.broker?.name || defaultBroker.name}. Ask me anything about ${activeProperty.title} (${activeProperty.location}).`,
            createdAt: 'initial',
          },
        ],
      }
    : inquiries[0] || null)

  const partner = activeThread ? threadParty(activeThread) : null

  useEffect(() => {
    if (activeThread?.id && (activeThread.unreadCount || 0) > 0) {
      onMarkRead?.(activeThread.id)
    }
  }, [activeThread?.id, activeThread?.unreadCount, onMarkRead])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [activeThread?.messages?.length, brokerTyping])

  async function submitMessage(rawText) {
    const clean = rawText.trim()
    if (!clean || !activeThread || sending) return
    if (!session?.user) {
      onNavigateLogin()
      return
    }
    setSending(true)
    setError('')
    setText('')
    try {
      await onSendMessage({
        inquiryId: activeThread.id,
        propertyId: activeThread.propertyId,
        propertyTitle: activeThread.propertyTitle,
        propertyLocation: activeThread.propertyLocation,
        propertyPrice: activeThread.propertyPrice,
        brokerName: activeThread.brokerName,
        brokerRole: activeThread.brokerRole,
        brokerPhoto: activeThread.brokerPhoto,
        text: clean,
      })
    } catch (err) {
      setError(err.message || 'Could not send message. Please try again.')
      setText(clean)
    } finally {
      setSending(false)
    }
  }

  if (!session?.user) {
    return (
      <main className="flex min-h-dvh items-center justify-center bg-sky-50 px-4 pt-28 pb-12 text-ink">
        <title>Property Chat | LANDHUB</title>
        <div className="w-full max-w-md rounded-3xl bg-white p-8 text-center shadow-xl shadow-sky-950/5">
          <h1 className="text-2xl font-bold">Sign in to chat with advisors</h1>
          <p className="mt-2 text-sm text-ink/70">
            Log in to message property brokers and save your conversations under My Inquiries.
          </p>
          <button
            type="button"
            onClick={onNavigateLogin}
            className="mt-6 cursor-pointer rounded-full bg-ink px-6 py-3 text-sm font-semibold text-white hover:bg-sky-900"
          >
            Sign in to Continue
          </button>
        </div>
      </main>
    )
  }

  return (
    <main className="min-h-dvh bg-sky-50 px-4 pt-24 pb-6 text-ink sm:px-6">
      <title>
        {activeThread ? `Chat • ${activeThread.propertyTitle} | LANDHUB` : 'Property Chat | LANDHUB'}
      </title>

      <div className="mx-auto grid max-w-6xl gap-4 lg:grid-cols-[310px_1fr]">
        {/* Left Thread List */}
        <aside className="flex max-h-[calc(100dvh-7.5rem)] flex-col rounded-3xl border border-slate-200/80 bg-white p-4 shadow-lg shadow-sky-950/5">
          <div className="flex items-center justify-between border-b border-ink/10 pb-3">
            <div>
              <h2 className="text-base font-bold">Inquiry Chats</h2>
              <p className="text-xs text-ink/60">{inquiries.length} active conversation{inquiries.length === 1 ? '' : 's'}</p>
            </div>
            <button
              type="button"
              onClick={onNavigateInquiries}
              className="cursor-pointer rounded-full bg-sky-50 px-3 py-1.5 text-xs font-semibold text-sky-900 hover:bg-sky-100"
            >
              My Inquiries
            </button>
          </div>

          <div className="mt-3 flex-1 space-y-2 overflow-y-auto pr-1">
            {inquiries.length === 0 && !activeThread && (
              <p className="rounded-2xl bg-slate-50 p-4 text-xs text-ink/65">
                No conversations yet. Open any property to start chatting with its owner or broker.
              </p>
            )}
            {inquiries.map((thread) => {
              const info = threadParty(thread)
              const isSelected = activeThread?.id
                ? activeThread.id === thread.id
                : activeThread?.propertyId === thread.propertyId
              return (
                <button
                  key={thread.id || thread.propertyId}
                  type="button"
                  onClick={() => onSelectThread?.(thread)}
                  className={`flex w-full cursor-pointer items-center gap-3 rounded-2xl p-3 text-left transition ${
                    isSelected ? 'bg-ink text-white shadow-sm' : 'bg-slate-50/80 hover:bg-sky-50'
                  }`}
                >
                  <img
                    src={info.photo}
                    alt={info.name}
                    referrerPolicy="no-referrer"
                    className="size-11 shrink-0 rounded-full object-cover ring-2 ring-white/40"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate text-sm font-semibold">{info.name}</p>
                      {(thread.unreadCount || 0) > 0 && (
                        <span className="rounded-full bg-rose-600 px-1.5 py-0.5 text-[10px] font-bold text-white">
                          {thread.unreadCount}
                        </span>
                      )}
                    </div>
                    <p className={`truncate text-xs font-medium ${isSelected ? 'text-sky-200' : 'text-sky-800'}`}>
                      {thread.propertyTitle}
                    </p>
                    <p className={`mt-0.5 truncate text-[11px] ${isSelected ? 'text-white/70' : 'text-ink/60'}`}>
                      {thread.lastMessage || 'Start conversation'}
                    </p>
                  </div>
                </button>
              )
            })}
          </div>
        </aside>

        {/* Full-Page Chat Box */}
        <section className="flex h-[calc(100dvh-7.5rem)] flex-col overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-xl shadow-sky-950/5">
          {activeThread && partner ? (
            <>
              {/* Chat Header */}
              <header className="flex flex-wrap items-center justify-between gap-3 border-b border-ink/10 bg-white px-5 py-4">
                <div className="flex min-w-0 items-center gap-3.5">
                  <img
                    src={partner.photo}
                    alt={partner.name}
                    referrerPolicy="no-referrer"
                    className="size-12 shrink-0 rounded-full object-cover ring-2 ring-sky-100"
                  />
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h1 className="truncate text-base font-bold">{partner.name}</h1>
                      <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-800">
                        {partner.badge}
                      </span>
                      <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                        socketConnected ? 'bg-sky-50 text-sky-800' : 'bg-slate-100 text-slate-600'
                      }`}>
                        <span className={`size-1.5 rounded-full ${socketConnected ? 'bg-emerald-500' : 'bg-amber-500'}`} />
                        {socketConnected ? 'Live' : 'Connecting'}
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-800">
                        🔒 E2E Encrypted
                      </span>
                    </div>
                    <p className="truncate text-xs text-ink/65">{partner.role}</p>
                    <p className="mt-0.5 truncate text-xs font-semibold text-sky-800">
                      Property: {activeThread.propertyTitle}
                      {activeThread.propertyPrice ? ` • ${activeThread.propertyPrice}` : ''}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={onNavigateProperties}
                    className="cursor-pointer rounded-full border border-ink/15 px-3.5 py-2 text-xs font-semibold text-ink hover:bg-slate-50"
                  >
                    ← Properties
                  </button>
                  <button
                    type="button"
                    onClick={onNavigateInquiries}
                    className="cursor-pointer rounded-full bg-ink px-3.5 py-2 text-xs font-semibold text-white hover:bg-sky-900"
                  >
                    My Inquiries
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteThread?.(activeThread)}
                    title="Delete this chat"
                    className="cursor-pointer rounded-full border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                  >
                    Delete Chat
                  </button>
                </div>
              </header>

              {/* Messages List */}
              <div className="flex-1 space-y-3 overflow-y-auto bg-slate-50/60 p-5">
                {(activeThread.messages || []).map((msg, idx) => {
                  const isMine = activeThread.isOwnerView ? msg.sender === 'broker' : msg.sender === 'user'
                  return (
                    <div
                      key={`${msg.createdAt || idx}-${idx}`}
                      className={`flex items-end gap-2.5 ${isMine ? 'justify-end' : 'justify-start'}`}
                    >
                      {!isMine && (
                        <img
                          src={partner.photo}
                          alt={partner.name}
                          referrerPolicy="no-referrer"
                          className="size-7 shrink-0 rounded-full object-cover"
                        />
                      )}
                      <div
                        className={`max-w-[78%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed shadow-xs ${
                          isMine
                            ? 'rounded-br-sm bg-[#1d6ef5] text-white'
                            : 'rounded-bl-sm border border-slate-200/80 bg-white text-ink'
                        }`}
                      >
                        <p>{msg.text}</p>
                      </div>
                    </div>
                  )
                })}
                {brokerTyping && (
                  <div className="flex items-end gap-2.5">
                    <img
                      src={partner.photo}
                      alt={partner.name}
                      className="size-7 shrink-0 rounded-full object-cover"
                    />
                    <div className="rounded-2xl rounded-bl-sm border border-slate-200/80 bg-white px-4 py-2.5 text-xs font-medium text-ink/60 shadow-xs">
                      {partner.name} is typing...
                    </div>
                  </div>
                )}
                <div ref={bottomRef} />
              </div>

              {/* Quick Prompts */}
              <div className="flex flex-wrap gap-2 border-t border-ink/10 bg-white px-5 pt-3">
                {quickPrompts.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => submitMessage(prompt)}
                    className="cursor-pointer rounded-full bg-sky-50 px-3 py-1.5 text-xs font-medium text-sky-900 transition hover:bg-sky-100"
                  >
                    {prompt}
                  </button>
                ))}
              </div>

              {error && (
                <p role="alert" className="px-5 pt-2 text-xs font-medium text-red-700">
                  {error}
                </p>
              )}

              {/* Message Composer */}
              <form
                onSubmit={(e) => {
                  e.preventDefault()
                  submitMessage(text)
                }}
                className="flex items-center gap-2.5 bg-white p-4 sm:px-5"
              >
                <input
                  type="text"
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  placeholder={`Message ${partner.name} about ${activeThread.propertyTitle}...`}
                  aria-label="Chat message"
                  maxLength={2000}
                  className="min-w-0 flex-1 rounded-full border border-ink/20 bg-slate-50 px-4 py-3 text-sm text-ink placeholder:text-ink/50 focus:bg-white focus:outline-2 focus:outline-sky-700"
                />
                <button
                  type="submit"
                  disabled={sending || !text.trim()}
                  className="cursor-pointer rounded-full bg-ink px-6 py-3 text-sm font-semibold text-white transition hover:bg-sky-900 disabled:opacity-55"
                >
                  {sending ? 'Sending...' : 'Send'}
                </button>
              </form>
            </>
          ) : (
            <div className="flex flex-1 flex-col items-center justify-center p-8 text-center">
              <h2 className="text-xl font-bold">Select a property to start chatting</h2>
              <p className="mt-2 max-w-md text-sm text-ink/65">
                Choose any listing on the Properties page and click Chat / Inquire to speak directly with its owner or broker.
              </p>
              <button
                type="button"
                onClick={onNavigateProperties}
                className="mt-5 cursor-pointer rounded-full bg-ink px-6 py-3 text-sm font-semibold text-white hover:bg-sky-900"
              >
                Explore Properties →
              </button>
            </div>
          )}
        </section>
      </div>
    </main>
  )
}
