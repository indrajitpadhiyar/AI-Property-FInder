import Dashboard from './Dashboard'
import { useState } from 'react'
import MobileVerificationModal from '../components/MobileVerificationModal'
import ModernSelect from '../components/ModernSelect'
import { defaultBroker, formatAreaSqFt, formatIndianPrice, makeBrokerAvatar } from '../data/properties'
import {
  changePassword,
  submitIdVerification,
  updateProfile,
} from '../lib/auth'

const idTypeOptions = [
  { value: 'aadhaar', label: 'Aadhaar Card' },
  { value: 'pan', label: 'PAN Card' },
  { value: 'passport', label: 'Passport' },
  { value: 'driving_license', label: 'Driving License' },
]

const navItems = [
  { id: 'dashboard', label: 'Dashboard' },
  { id: 'saved', label: 'Saved Properties' },
  { id: 'inquiries', label: 'My Inquiries' },
  { id: 'properties', label: 'My Properties' },
  { id: 'bids', label: 'My Bids' },
  { id: 'wallet', label: 'Wallet & Transactions' },
  { id: 'verification', label: 'Account Verification' },
  { id: 'settings', label: 'Settings' },
]

function SidebarIcon({ id }) {
  const cls = 'size-5 shrink-0 fill-none stroke-current'
  switch (id) {
    case 'dashboard':
      return (
        <svg viewBox="0 0 24 24" className={cls} strokeWidth="1.8" aria-hidden="true">
          <path strokeLinejoin="round" d="M2 11 12 2l10 9M4 9v12h6v-7h4v7h6V9" /></svg>
      )
    case 'saved':
      return (
        <svg viewBox="0 0 24 24" className={cls} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M12 20.5s-7.5-4.7-9.5-9A5.4 5.4 0 0 1 12 6.2a5.4 5.4 0 0 1 9.5 5.3c-2 4.3-9.5 9-9.5 9Z" />
        </svg>
      )
    case 'inquiries':
      return (
        <svg viewBox="0 0 24 24" className={cls} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M21 11.5a8.5 8.5 0 0 1-12.4 7.5L3 20.5l1.5-5.1A8.5 8.5 0 1 1 21 11.5Z" />
        </svg>
      )
    case 'properties':
      return (
        <svg viewBox="0 0 24 24" className={cls} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M3 21h18M5 21V7l7-4 7 4v14M9 21v-4h6v4M9 10h.01M15 10h.01M9 14h.01M15 14h.01" />
        </svg>
      )
    case 'bids':
      return (
        <svg viewBox="0 0 24 24" className={cls} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="m14.5 12.5-8 8a2.1 2.1 0 1 1-3-3l8-8M16 16l6-6M13 3l8 8M9.5 6.5l8 8" />
        </svg>
      )
    case 'wallet':
      return (
        <svg viewBox="0 0 24 24" className={cls} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M19 7V5a2 2 0 0 0-2-2H5a2 2 0 0 0 0 4h14a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5" />
          <circle cx="16.5" cy="13" r="1" />
        </svg>
      )
    case 'verification':
      return (
        <svg viewBox="0 0 24 24" className={cls} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M12 3 4 6.5v5.2c0 5 3.4 9.5 8 10.8 4.6-1.3 8-5.8 8-10.8V6.5L12 3Z" />
          <path d="m9 12 2 2 4-4" />
        </svg>
      )
    default:
      return (
        <svg viewBox="0 0 24 24" className={cls} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="12" cy="12" r="3" />
          <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.79 1 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z" />
        </svg>
      )
  }
}

export default function Account({
  initialTab = '',
  session,
  properties = [],
  savedIds = [],
  inquiries = [],
  onToggleSave,
  onOpenChatByThread,
  onDeleteInquiry,
  onDeleteProperty,
  onUserUpdate,
  onLogout,
  onNavigateLogin,
}) {
  const [activeTab, setActiveTab] = useState(() =>
    navItems.some((item) => item.id === initialTab) ? initialTab : 'dashboard'
  )
  const [username, setUsername] = useState(null)
  const [avatarFailed, setAvatarFailed] = useState(false)
  const [profileStatus, setProfileStatus] = useState('')
  const [profileError, setProfileError] = useState('')
  const [profilePending, setProfilePending] = useState(false)

  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [passwordStatus, setPasswordStatus] = useState('')
  const [passwordError, setPasswordError] = useState('')
  const [passwordPending, setPasswordPending] = useState(false)

  const [phoneModalOpen, setPhoneModalOpen] = useState(false)
  const [phoneModalReason, setPhoneModalReason] = useState('')

  const [idType, setIdType] = useState(session?.user?.idVerification?.idType || 'aadhaar')
  const [idNumber, setIdNumber] = useState('')
  const [idStatus, setIdStatus] = useState('')
  const [idError, setIdError] = useState('')
  const [idPending, setIdPending] = useState(false)

  const [propertyToDelete, setPropertyToDelete] = useState(null)
  const [deletePending, setDeletePending] = useState(false)

  if (!session?.user) {
    return (
      <main className="flex min-h-dvh items-center justify-center bg-sky-50 px-4 pt-28 pb-12 text-ink">
        <div className="w-full max-w-md rounded-3xl bg-white p-8 text-center shadow-xl shadow-sky-950/5">
          <h1 className="text-2xl font-bold">Sign in required</h1>
          <p className="mt-2 text-sm text-ink/70">Sign in to view and manage your LandHub account.</p>
          <button
            type="button"
            onClick={onNavigateLogin}
            className="mt-6 cursor-pointer rounded-full bg-ink px-6 py-3 text-sm font-medium text-white hover:bg-sky-900"
          >
            Go to Login
          </button>
        </div>
      </main>
    )
  }

  const { user, token } = session
  const isGoogle = user.authProvider === 'google'
  const myProperties = properties.filter(
    (item) => item.ownerId && String(item.ownerId) === String(user.id)
  )

  async function handleProfileSubmit(event) {
    event.preventDefault()
    if (profilePending) return
    setProfilePending(true)
    setProfileError('')
    setProfileStatus('')
    try {
      const data = await updateProfile(token, { username: username ?? user.username })
      onUserUpdate(data.user)
      setProfileStatus('Profile updated.')
    } catch (err) {
      setProfileError(err.message || 'Could not update profile.')
    } finally {
      setProfilePending(false)
    }
  }

  async function handlePasswordSubmit(event) {
    event.preventDefault()
    if (passwordPending) return
    setPasswordPending(true)
    setPasswordError('')
    setPasswordStatus('')
    try {
      const data = await changePassword(token, { currentPassword, newPassword })
      setCurrentPassword('')
      setNewPassword('')
      setPasswordStatus(data.message || 'Password updated.')
    } catch (err) {
      setPasswordError(err.message || 'Could not update password.')
    } finally {
      setPasswordPending(false)
    }
  }

  function openPhoneModal(reason = '') {
    setPhoneModalReason(reason)
    setPhoneModalOpen(true)
  }

  function handleProtectedAction(event, actionLabel) {
    if (!user.isPhoneVerified) {
      event.preventDefault()
      openPhoneModal(`Verify your mobile number before ${actionLabel}.`)
    }
  }

  async function handleIdSubmit(event) {
    event.preventDefault()
    if (idPending) return
    setIdPending(true)
    setIdError('')
    setIdStatus('')
    try {
      const data = await submitIdVerification(token, { idType, idNumber })
      onUserUpdate(data.user)
      setIdNumber('')
      setIdStatus(data.message || 'ID submitted for verification.')
    } catch (err) {
      setIdError(err.message || 'Could not submit ID verification.')
    } finally {
      setIdPending(false)
    }
  }

  function renderEmptySection(title, description, ctaHref = '/#services', ctaLabel = 'Explore properties', requirePhoneFor = '') {
    return (
      <div className="rounded-3xl bg-white p-8 shadow-xl shadow-sky-950/5">
        <h2 className="text-2xl font-bold tracking-tight">{title}</h2>
        <p className="mt-2 max-w-lg text-sm leading-relaxed text-ink/70">{description}</p>
        <a
          href={ctaHref}
          onClick={requirePhoneFor ? (e) => handleProtectedAction(e, requirePhoneFor) : undefined}
          className="mt-6 inline-flex items-center gap-2 rounded-full bg-ink px-5 py-2.5 text-sm font-medium text-white transition hover:bg-sky-900"
        >
          {ctaLabel} →
        </a>
      </div>
    )
  }

  return (
    <main className="min-h-dvh bg-[#fcfdff] px-4 pt-28 pb-14 text-[#07132e] sm:px-[4%] lg:pt-28">
      <title>Account | LANDHUB</title>
      <div className="mx-auto grid max-w-[1510px] gap-4 lg:grid-cols-[25%_minmax(0,1fr)] xl:gap-5">
        <aside className="account-card min-w-0 p-3 xl:p-4">
          <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-1 pt-1 pb-5 xl:px-2">
            <div className="flex min-w-0 items-center gap-3">
              {user.avatar && !avatarFailed ? (
                <img
                  src={user.avatar}
                  alt={user.username}
                  onError={() => setAvatarFailed(true)}
                  className="size-10 shrink-0 rounded-full object-cover ring-4 ring-blue-100"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-blue-100 text-blue-600 text-sm font-bold">
                  {user.username.slice(0, 1).toUpperCase()}
                </span>
              )}
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold">My Account</p>
                <p className="truncate text-xs text-slate-600">Personal Account</p>
              </div>
            </div>
            <button
              type="button"
              onClick={onLogout}
              className="shrink-0 cursor-pointer rounded-full border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold hover:bg-blue-50 xl:px-5 xl:text-sm"
            >
              Logout
            </button>
          </div>

          <nav aria-label="Account navigation" className="mt-2 max-lg:flex max-lg:overflow-x-auto">
            {navItems.map((item) => {
              const active = activeTab === item.id
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-current={active ? "page" : undefined}
                  onClick={() => setActiveTab(item.id)}
                  className={`flex w-full shrink-0 cursor-pointer max-lg:w-auto items-center justify-between rounded-xl px-3 py-3 text-left text-sm transition xl:gap-2 xl:px-4 xl:py-3.5 xl:text-base ${
                    active
                      ? 'bg-blue-100/80 font-semibold text-blue-600'
                      : 'hover:bg-slate-50'
                  }`}
                >
                  <span className="flex items-center gap-3 xl:gap-5">
                    <SidebarIcon id={item.id} />
                    {item.label}
                  </span>
                  <svg
                    viewBox="0 0 24 24"
                    className={`hidden size-4 fill-none stroke-current transition lg:block ${active ? 'text-blue-600' : 'text-slate-500'}`}
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="m9 18 6-6-6-6" />
                  </svg>
                </button>
              )
            })}
          </nav>
        </aside>

        {/* Main Account Content */}
        <section className="min-w-0">
          {activeTab === 'dashboard' && (
            <Dashboard
              user={user}
              savedCount={savedIds.length}
              inquiryCount={inquiries.length}
              selectTab={setActiveTab}
            />
          )}

          {activeTab === 'saved' &&
            (savedIds.length === 0 ? (
              renderEmptySection(
                'Saved Properties',
                'Properties you bookmark while browsing LandHub will appear here for quick comparison.',
                '/properties',
                'Browse properties'
              )
            ) : (
              <div className="rounded-3xl bg-white p-6 shadow-xl shadow-sky-950/5 sm:p-8">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-2xl font-bold tracking-tight">Saved Properties</h2>
                    <p className="mt-1 text-sm text-ink/70">
                      {savedIds.length} saved propert{savedIds.length === 1 ? 'y' : 'ies'}
                    </p>
                  </div>
                  <a
                    href="/properties"
                    className="rounded-full bg-ink px-4 py-2 text-xs font-semibold text-white hover:bg-sky-900"
                  >
                    Browse more →
                  </a>
                </div>
                <div className="mt-6 grid gap-4 sm:grid-cols-2">
                  {properties
                    .filter((item) => savedIds.includes(item.id))
                    .map((item) => {
                      const previewImg = item.model3d?.previewPhotos?.[0] || item.image || ''
                      return (
                        <div
                          key={item.id}
                          className="flex flex-col overflow-hidden rounded-2xl border border-ink/10 bg-sky-50/40"
                        >
                          {previewImg ? (
                            <img src={previewImg} alt={item.title} className="h-36 w-full object-cover" />
                          ) : (
                            <div className="flex h-36 w-full items-center justify-center bg-sky-100 text-xs font-semibold text-sky-900/60">
                              No photo uploaded
                            </div>
                          )}
                          <div className="flex flex-1 flex-col justify-between p-4">
                            <div>
                              <p className="text-base font-bold">
                                {formatIndianPrice(item.priceValue || item.priceLabel, item.category)}
                              </p>
                              <h3 className="mt-0.5 text-sm font-semibold">{item.title}</h3>
                              <p className="text-xs text-ink/65">
                                {item.location} • {item.beds}
                              </p>
                            </div>
                            <div className="mt-3 flex gap-2">
                              <a
                                href={`/property-detail?id=${encodeURIComponent(item.id)}`}
                                className="flex-1 rounded-full bg-ink px-3 py-1.5 text-center text-xs font-semibold text-white transition hover:bg-sky-900"
                              >
                                View
                              </a>
                              <button
                                type="button"
                                onClick={() => onToggleSave?.(item.id)}
                                className="flex-1 cursor-pointer rounded-full border border-rose-200 bg-white px-3 py-1.5 text-xs font-semibold text-rose-700 transition hover:bg-rose-50"
                              >
                                Remove
                              </button>
                            </div>
                          </div>
                        </div>
                      )
                    })}
                </div>
              </div>
            ))}

          {activeTab === 'inquiries' &&
            (inquiries.length === 0 ? (
              renderEmptySection(
                'My Inquiries',
                'Start a chat on any property listing to connect with its broker and track your inquiries here.',
                '/properties',
                'Browse properties'
              )
            ) : (
              <div className="rounded-3xl bg-white p-6 shadow-xl shadow-sky-950/5 sm:p-8">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-2xl font-bold tracking-tight">My Inquiries</h2>
                    <p className="mt-1 text-sm text-ink/70">
                      {inquiries.length} active broker conversation{inquiries.length === 1 ? '' : 's'}
                    </p>
                  </div>
                  <a
                    href="/properties"
                    className="rounded-full bg-ink px-4 py-2 text-xs font-semibold text-white hover:bg-sky-900"
                  >
                    Explore properties →
                  </a>
                </div>

                <div className="mt-6 space-y-3.5">
                  {inquiries.map((inq) => {
                    const personName = inq.isOwnerView ? (inq.buyerName || 'Property Seeker') : (inq.brokerName || defaultBroker.name)
                    const fallbackInitials = (personName || 'U').trim().slice(0, 2).toUpperCase()
                    const personPhoto = inq.isOwnerView
                      ? (inq.buyerPhoto || makeBrokerAvatar(fallbackInitials, '#1d6ef5', '#bfdbfe'))
                      : (inq.brokerPhoto || makeBrokerAvatar(fallbackInitials, '#0f4c81', '#7dd3fc'))
                    const badgeLabel = inq.isOwnerView ? 'Buyer Inquiry' : 'Property Owner'
                    return (
                      <div
                        key={inq.id || inq.propertyId}
                        className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-ink/10 bg-sky-50/40 p-4 transition hover:bg-sky-50/80"
                      >
                        <div className="flex min-w-0 items-center gap-3.5">
                          <img
                            src={personPhoto}
                            alt={personName}
                            referrerPolicy="no-referrer"
                            className="size-13 shrink-0 rounded-full object-cover ring-2 ring-white shadow-xs"
                          />
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <p className="truncate text-sm font-bold text-ink">{personName}</p>
                              <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                                inq.isOwnerView ? 'bg-blue-100 text-blue-800' : 'bg-emerald-100 text-emerald-800'
                              }`}>
                                {badgeLabel}
                              </span>
                              {(inq.unreadCount || 0) > 0 && (
                                <span className="rounded-full bg-rose-600 px-2 py-0.5 text-[10px] font-bold text-white">
                                  {inq.unreadCount} new
                                </span>
                              )}
                            </div>
                            <p className="mt-0.5 truncate text-xs font-semibold text-sky-800">
                              Property: {inq.propertyTitle}
                              {inq.propertyLocation ? ` • ${inq.propertyLocation}` : ''}
                              {inq.propertyPrice ? ` (${inq.propertyPrice})` : ''}
                            </p>
                            <p className="mt-1 truncate text-xs text-ink/65">
                              {inq.lastMessage || 'Conversation started'}
                            </p>
                          </div>
                        </div>

                        <div className="flex shrink-0 items-center gap-2">
                          <button
                            type="button"
                            onClick={() => onOpenChatByThread?.(inq)}
                            className="cursor-pointer rounded-full bg-ink px-4 py-2 text-xs font-semibold text-white transition hover:bg-sky-900"
                          >
                            Open Chat →
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteInquiry?.(inq)}
                            className="cursor-pointer rounded-full border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-700 transition hover:bg-rose-100"
                          >
                            Delete
                          </button>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            ))}

          {activeTab === 'properties' &&
            (myProperties.length === 0 ? (
              renderEmptySection(
                'My Properties',
                'List your residential or commercial property on LandHub to reach verified buyers and renters.',
                '/post-property',
                '+ Post Property FREE'
              )
            ) : (
              <div className="rounded-3xl bg-white p-6 shadow-xl shadow-sky-950/5 sm:p-8">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-2xl font-bold tracking-tight">My Properties</h2>
                    <p className="mt-1 text-sm text-ink/70">
                      {myProperties.length} published propert{myProperties.length === 1 ? 'y' : 'ies'}
                    </p>
                  </div>
                  <a
                    href="/post-property"
                    className="rounded-full bg-[#1d6ef5] px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
                  >
                    + Post New Property
                  </a>
                </div>

                <div className="mt-6 grid gap-4 sm:grid-cols-2">
                  {myProperties.map((item) => {
                    const previewImg = item.model3d?.previewPhotos?.[0] || item.image || ''
                    const propInquiries = inquiries.filter((inq) => inq.propertyId === item.id)
                    return (
                      <div
                        key={item.id}
                        className="flex flex-col overflow-hidden rounded-2xl border border-ink/10 bg-sky-50/40"
                      >
                        <div className="relative h-40 bg-slate-200">
                          {previewImg ? (
                            <img src={previewImg} alt={item.title} className="h-full w-full object-cover" />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center bg-sky-100 text-xs font-semibold text-sky-900/60">
                              No photo uploaded
                            </div>
                          )}
                          <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
                            <span className="rounded-full bg-white/90 px-2.5 py-0.5 text-[11px] font-semibold text-ink">
                              {item.category}
                            </span>
                            {item.model3d?.enabled && (
                              <span className="rounded-full bg-ink/85 px-2.5 py-0.5 text-[11px] font-semibold text-white">
                                3D ({item.model3d.photoCount} angles)
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="flex flex-1 flex-col justify-between p-4">
                          <div>
                            <p className="text-base font-bold text-ink">
                              {formatIndianPrice(item.priceValue || item.priceLabel, item.category)}
                            </p>
                            <h3 className="mt-0.5 text-sm font-semibold text-ink">{item.title}</h3>
                            <p className="mt-0.5 text-xs text-ink/65">
                              {item.location} • {item.beds} • {formatAreaSqFt(item.area)}
                            </p>
                          </div>

                          <div className="mt-4 flex flex-wrap gap-2">
                            <a
                              href={`/property-detail?id=${encodeURIComponent(item.id)}`}
                              className="flex-1 rounded-full bg-ink px-3 py-1.5 text-center text-xs font-semibold text-white transition hover:bg-sky-900"
                            >
                              View Details
                            </a>
                            <button
                              type="button"
                              onClick={() => setActiveTab('inquiries')}
                              className="flex-1 cursor-pointer rounded-full border border-ink/15 bg-white px-3 py-1.5 text-xs font-semibold text-ink transition hover:bg-sky-50"
                            >
                              Inquiries ({propInquiries.length})
                            </button>
                            <button
                              type="button"
                              onClick={() => setPropertyToDelete(item)}
                              className="cursor-pointer rounded-full border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 transition hover:bg-rose-100"
                            >
                              Remove
                            </button>
                          </div>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            ))}

          {activeTab === 'bids' &&
            renderEmptySection('My Bids', 'You have no active property offers or bids at the moment.')}

          {activeTab === 'wallet' &&
            renderEmptySection(
              'Wallet & Transactions',
              'View booking deposits, service invoices, and transaction history here.'
            )}

          {activeTab === 'verification' && (
            <div className="space-y-6">
              <div className="rounded-3xl bg-white p-6 shadow-xl shadow-sky-950/5 sm:p-8">
                <h2 className="text-2xl font-bold tracking-tight">Account Verification</h2>
                <p className="mt-2 text-sm text-ink/70">
                  Verify your email and government ID for faster property tours and listing approvals.
                </p>
                <div className="mt-6 flex items-center justify-between rounded-2xl border border-ink/10 p-4">
                  <div>
                    <p className="text-sm font-semibold">Email address</p>
                    <p className="text-xs text-ink/65">{user.email}</p>
                  </div>
                  <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-800">
                    {isGoogle ? 'Verified via Google' : 'Active'}
                  </span>
                </div>
              </div>

              {/* Government ID Verification */}
              <form onSubmit={handleIdSubmit} className="rounded-3xl bg-white p-6 shadow-xl shadow-sky-950/5 sm:p-8">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="text-lg font-bold">ID Verification</h3>
                    <p className="mt-1 text-sm text-ink/70">
                      {user.idVerification?.status && user.idVerification.status !== 'unverified'
                        ? `Submitted ${user.idVerification.idType.replace('_', ' ').toUpperCase()} ending in •••• ${user.idVerification.idNumberLast4}`
                        : 'Submit a government-issued ID to verify your identity.'}
                    </p>
                  </div>
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${
                      user.idVerification?.status === 'verified'
                        ? 'bg-emerald-100 text-emerald-800'
                        : user.idVerification?.status === 'pending'
                          ? 'bg-sky-100 text-sky-800'
                          : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {user.idVerification?.status || 'unverified'}
                  </span>
                </div>

                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  <div className="block text-sm font-medium">
                    <span>ID Type</span>
                    <ModernSelect
                      value={idType}
                      onChange={setIdType}
                      options={idTypeOptions}
                      ariaLabel="ID Type"
                      className="mt-2"
                      buttonClassName="rounded-xl"
                    />
                  </div>
                  <label className="block text-sm font-medium">
                    ID Number
                    <input
                      type="text"
                      value={idNumber}
                      onChange={(e) => setIdNumber(e.target.value)}
                      placeholder="Enter ID number"
                      minLength={6}
                      maxLength={24}
                      required
                      className="mt-2 block w-full rounded-xl border border-ink/20 bg-white px-4 py-3 text-sm focus:outline-2 focus:outline-sky-700"
                    />
                  </label>
                </div>
                <p className="mt-2 text-xs text-ink/60">
                  Only the last 4 characters are stored on your profile for verification reference.
                </p>
                {idError && <p role="alert" className="mt-3 text-sm text-red-700">{idError}</p>}
                {idStatus && <p role="status" className="mt-3 text-sm text-emerald-800">{idStatus}</p>}
                <button
                  type="submit"
                  disabled={idPending}
                  className="mt-5 cursor-pointer rounded-full bg-ink px-6 py-3 text-sm font-medium text-white hover:bg-sky-900 disabled:opacity-60"
                >
                  {idPending ? 'Submitting...' : 'Submit ID for Verification'}
                </button>
              </form>
            </div>
          )}

          {activeTab === 'settings' && (
            <div className="space-y-6">
              <form onSubmit={handleProfileSubmit} className="rounded-3xl bg-white p-6 shadow-xl shadow-sky-950/5 sm:p-8">
                <h2 className="text-lg font-bold">Profile details</h2>
                <label className="mt-4 block text-sm font-medium">
                  Username
                  <input
                    type="text"
                    value={username ?? user.username}
                    onChange={(e) => setUsername(e.target.value)}
                    maxLength={64}
                    required
                    className="mt-2 block w-full rounded-xl border border-ink/20 bg-white px-4 py-3 text-sm focus:outline-2 focus:outline-sky-700"
                  />
                </label>
                {profileError && <p role="alert" className="mt-3 text-sm text-red-700">{profileError}</p>}
                {profileStatus && <p role="status" className="mt-3 text-sm text-emerald-800">{profileStatus}</p>}
                <button
                  type="submit"
                  disabled={profilePending}
                  className="mt-5 cursor-pointer rounded-full bg-ink px-6 py-3 text-sm font-medium text-white hover:bg-sky-900 disabled:opacity-60"
                >
                  {profilePending ? 'Saving...' : 'Save profile'}
                </button>
              </form>

              <form onSubmit={handlePasswordSubmit} className="rounded-3xl bg-white p-6 shadow-xl shadow-sky-950/5 sm:p-8">
                <h2 className="text-lg font-bold">{isGoogle ? 'Set or update password' : 'Change password'}</h2>
                <p className="mt-1 text-sm text-ink/70">
                  {isGoogle
                    ? 'Add a password if you also want to sign in with your email and password.'
                    : 'Enter your current password and choose a new password (8+ characters).'}
                </p>
                <div className="mt-4 grid gap-4">
                  {!isGoogle && (
                    <label className="block text-sm font-medium">
                      Current password
                      <input
                        type="password"
                        value={currentPassword}
                        onChange={(e) => setCurrentPassword(e.target.value)}
                        required
                        className="mt-2 block w-full rounded-xl border border-ink/20 bg-white px-4 py-3 text-sm focus:outline-2 focus:outline-sky-700"
                      />
                    </label>
                  )}
                  <label className="block text-sm font-medium">
                    New password
                    <input
                      type="password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      minLength={8}
                      maxLength={256}
                      required
                      className="mt-2 block w-full rounded-xl border border-ink/20 bg-white px-4 py-3 text-sm focus:outline-2 focus:outline-sky-700"
                    />
                  </label>
                </div>
                {passwordError && <p role="alert" className="mt-3 text-sm text-red-700">{passwordError}</p>}
                {passwordStatus && <p role="status" className="mt-3 text-sm text-emerald-800">{passwordStatus}</p>}
                <button
                  type="submit"
                  disabled={passwordPending}
                  className="mt-5 cursor-pointer rounded-full bg-ink px-6 py-3 text-sm font-medium text-white hover:bg-sky-900 disabled:opacity-60"
                >
                  {passwordPending ? 'Updating...' : 'Update password'}
                </button>
              </form>
            </div>
          )}
        </section>
      </div>

      {phoneModalOpen && (
        <MobileVerificationModal
          open
          onClose={() => setPhoneModalOpen(false)}
          token={token}
          reason={phoneModalReason}
          onVerified={(updatedUser) => onUserUpdate(updatedUser)}
        />
      )}

      {propertyToDelete && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-property-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs"
          onClick={(e) => {
            if (e.target === e.currentTarget && !deletePending) setPropertyToDelete(null)
          }}
        >
          <div className="w-full max-w-md rounded-3xl bg-white p-6 text-ink shadow-2xl sm:p-7">
            <h3 id="delete-property-title" className="text-lg font-bold text-slate-900">
              Remove Property?
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-ink/70">
              Are you sure you want to remove <strong>{propertyToDelete.title}</strong>? This listing will be permanently deleted from LandHub.
            </p>
            <div className="mt-6 flex items-center justify-end gap-2.5">
              <button
                type="button"
                disabled={deletePending}
                onClick={() => setPropertyToDelete(null)}
                className="cursor-pointer rounded-full border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deletePending}
                onClick={async () => {
                  setDeletePending(true)
                  try {
                    await onDeleteProperty?.(propertyToDelete)
                    setPropertyToDelete(null)
                  } finally {
                    setDeletePending(false)
                  }
                }}
                className="cursor-pointer rounded-full bg-rose-600 px-5 py-2 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-60"
              >
                {deletePending ? 'Removing...' : 'Yes, Remove'}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  )
}