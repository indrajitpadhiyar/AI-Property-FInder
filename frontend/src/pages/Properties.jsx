import { useMemo, useState } from 'react'
import MobileVerificationModal from '../components/MobileVerificationModal'
import ModernSelect from '../components/ModernSelect'
import { propertyCatalog } from '../data/properties'

const categories = ['All', 'Buy', 'Rent', 'Villa', 'Commercial']

const sortOptions = [
  { value: 'featured', label: 'Sort: Featured' },
  { value: 'price-asc', label: 'Price: Low to High' },
  { value: 'price-desc', label: 'Price: High to Low' },
]

export default function Properties({
  session,
  savedIds = [],
  onToggleSave,
  onUserUpdate,
  onNavigateLogin,
  onNavigateSupport,
}) {
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('All')
  const [sortBy, setSortBy] = useState('featured')
  const [selected, setSelected] = useState(null)
  const [phoneModalOpen, setPhoneModalOpen] = useState(false)
  const [phoneReason, setPhoneReason] = useState('')

  const isLoggedIn = Boolean(session?.user)

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    const list = propertyCatalog.filter((item) => {
      const matchesCat = category === 'All' || item.category === category
      const matchesQuery =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.location.toLowerCase().includes(q) ||
        item.beds.toLowerCase().includes(q)
      return matchesCat && matchesQuery
    })
    if (sortBy === 'price-asc') return [...list].sort((a, b) => a.priceValue - b.priceValue)
    if (sortBy === 'price-desc') return [...list].sort((a, b) => b.priceValue - a.priceValue)
    return list
  }, [query, category, sortBy])

  function requireVerifiedAction(actionLabel) {
    if (!session?.user) {
      onNavigateLogin()
      return
    }
    if (!session.user.isPhoneVerified) {
      setPhoneReason(`Verify your mobile number before ${actionLabel}.`)
      setPhoneModalOpen(true)
      return
    }
    onNavigateSupport()
  }

  return (
    <main className="min-h-dvh bg-linear-to-b from-sky-100 via-sky-50 to-white px-[5%] pt-28 pb-20 text-ink sm:pt-36">
      <title>Properties | LANDHUB</title>

      <div className="mx-auto max-w-6xl">
        {/* Header */}
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div>
            <p className="text-xs font-semibold tracking-[.2em] uppercase text-sky-900/70">LANDHUB / Listings</p>
            <h1 className="mt-3 text-[clamp(2.4rem,6vw,5rem)] leading-none font-semibold tracking-[-.06em]">
              All Properties
            </h1>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-ink/75 sm:text-base">
              Browse verified homes, villas, rentals, and commercial spaces across India.
            </p>
          </div>
          <button
            type="button"
            onClick={() => requireVerifiedAction('publishing a property')}
            className="cursor-pointer rounded-full bg-[#1d6ef5] px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700"
          >
            + Post Property FREE
          </button>
        </div>

        {/* Search, Filter & Sort Controls */}
        <div className="mt-8 flex flex-col gap-4 rounded-3xl border border-white bg-white/80 p-4 shadow-lg shadow-sky-950/5 backdrop-blur-md sm:p-5">
          <div className="flex flex-wrap items-center gap-3">
            <label className="relative flex min-w-60 flex-1 items-center rounded-2xl border border-ink/15 bg-white px-4 py-3 focus-within:border-sky-700">
              <svg viewBox="0 0 24 24" className="mr-2.5 size-4 shrink-0 fill-none stroke-ink/50" strokeWidth="2" aria-hidden="true">
                <circle cx="11" cy="11" r="7" />
                <path d="m20 20-3.5-3.5" strokeLinecap="round" />
              </svg>
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search by city, locality, BHK, or title..."
                aria-label="Search properties"
                className="min-w-0 flex-1 bg-transparent text-sm text-ink placeholder:text-ink/50 focus:outline-none"
              />
            </label>

            <ModernSelect
              value={sortBy}
              onChange={setSortBy}
              options={sortOptions}
              ariaLabel="Sort properties"
              className="min-w-48"
              buttonClassName="rounded-2xl border-ink/15"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by category">
              {categories.map((cat) => {
                const active = category === cat
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategory(cat)}
                    className={`cursor-pointer rounded-full px-4 py-2 text-xs font-semibold transition sm:text-sm ${
                      active
                        ? 'bg-ink text-white shadow-xs'
                        : 'bg-sky-50 text-ink/75 hover:bg-sky-100 hover:text-ink'
                    }`}
                  >
                    {cat}
                  </button>
                )
              })}
            </div>
            <p className="text-xs font-medium text-ink/60">
              Showing {filtered.length} of {propertyCatalog.length} properties
            </p>
          </div>
        </div>

        {/* Property Cards Grid */}
        {filtered.length === 0 ? (
          <div className="mt-10 rounded-3xl bg-white p-12 text-center shadow-sm">
            <h2 className="text-xl font-bold">No matching properties</h2>
            <p className="mt-2 text-sm text-ink/65">Try clearing your search or choosing another category.</p>
            <button
              type="button"
              onClick={() => {
                setQuery('')
                setCategory('All')
              }}
              className="mt-5 cursor-pointer rounded-full bg-ink px-5 py-2.5 text-sm font-medium text-white hover:bg-sky-900"
            >
              Reset filters
            </button>
          </div>
        ) : (
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((item) => {
              const isSaved = isLoggedIn && savedIds.includes(item.id)
              return (
                <article
                  key={item.id}
                  className="group flex flex-col overflow-hidden rounded-3xl border border-white bg-white shadow-lg shadow-sky-950/5 transition hover:-translate-y-1 hover:shadow-xl"
                >
                  <div className="relative h-56 overflow-hidden bg-slate-200">
                    <img
                      src={item.image}
                      alt={item.title}
                      loading="lazy"
                      className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                    />
                    <span className="absolute top-3.5 left-3.5 rounded-full bg-white/90 px-3 py-1 text-xs font-semibold text-ink backdrop-blur-xs">
                      {item.category}
                    </span>
                    {isLoggedIn && (
                      <button
                        type="button"
                        onClick={() => onToggleSave?.(item.id)}
                        aria-label={isSaved ? 'Remove from saved' : 'Save property'}
                        className={`absolute top-3.5 right-3.5 flex size-9 cursor-pointer items-center justify-center rounded-full backdrop-blur-xs transition ${
                          isSaved ? 'bg-rose-600 text-white' : 'bg-white/90 text-ink hover:bg-white'
                        }`}
                      >
                        <svg viewBox="0 0 24 24" className="size-4 fill-current" aria-hidden="true">
                          <path d="M12 20.5s-7.5-4.7-9.5-9A5.4 5.4 0 0 1 12 6.2a5.4 5.4 0 0 1 9.5 5.3c-2 4.3-9.5 9-9.5 9Z" />
                        </svg>
                      </button>
                    )}
                  </div>

                  <div className="flex flex-1 flex-col justify-between p-5">
                    <div>
                      <div className="flex items-baseline justify-between gap-2">
                        <p className="text-xl font-bold tracking-tight text-ink">{item.priceLabel}</p>
                        <span className="text-xs font-medium text-ink/60">{item.area}</span>
                      </div>
                      <h2 className="mt-1.5 text-lg font-semibold tracking-tight">{item.title}</h2>
                      <p className="mt-1 text-xs font-medium text-ink/65">{item.location}</p>
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        <span className="rounded-full bg-sky-50 px-2.5 py-1 text-xs font-medium text-sky-900">
                          {item.beds}
                        </span>
                        <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700">
                          {item.furnishing}
                        </span>
                      </div>
                    </div>

                    <div className="mt-5 flex items-center gap-2 border-t border-ink/10 pt-4">
                      <button
                        type="button"
                        onClick={() => setSelected(item)}
                        className="flex-1 cursor-pointer rounded-full border border-ink/20 px-4 py-2 text-xs font-semibold text-ink transition hover:bg-ink hover:text-white"
                      >
                        View Details
                      </button>
                      <button
                        type="button"
                        onClick={() => requireVerifiedAction('sending a property inquiry')}
                        className="flex-1 cursor-pointer rounded-full bg-ink px-4 py-2 text-xs font-semibold text-white transition hover:bg-sky-900"
                      >
                        Inquire ↗
                      </button>
                    </div>
                  </div>
                </article>
              )
            })}
          </div>
        )}
      </div>

      {/* Property Details Modal */}
      {selected && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="property-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs"
          onClick={(e) => {
            if (e.target === e.currentTarget) setSelected(null)
          }}
        >
          <div className="relative max-h-[90dvh] w-full max-w-xl overflow-y-auto rounded-3xl bg-white text-ink shadow-2xl">
            <button
              type="button"
              onClick={() => setSelected(null)}
              aria-label="Close property details"
              className="absolute top-4 right-4 z-10 flex size-9 cursor-pointer items-center justify-center rounded-full bg-white/90 text-ink shadow-sm hover:bg-white"
            >
              ✕
            </button>
            <img src={selected.image} alt={selected.title} className="h-60 w-full object-cover" />
            <div className="p-6 sm:p-8">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="rounded-full bg-sky-100 px-3 py-1 text-xs font-semibold text-sky-900">
                  {selected.category}
                </span>
                <p className="text-2xl font-bold">{selected.priceLabel}</p>
              </div>
              <h2 id="property-modal-title" className="mt-3 text-2xl font-bold tracking-tight">
                {selected.title}
              </h2>
              <p className="mt-1 text-sm text-ink/65">
                {selected.location} • {selected.beds} • {selected.area} • {selected.furnishing}
              </p>
              <p className="mt-4 text-sm leading-relaxed text-ink/80">{selected.description}</p>

              <div className="mt-5 flex flex-wrap gap-2">
                {selected.highlights.map((tag) => (
                  <span key={tag} className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700">
                    {tag}
                  </span>
                ))}
              </div>

              <div className="mt-6 flex flex-wrap gap-3 border-t border-ink/10 pt-5">
                <button
                  type="button"
                  onClick={() => {
                    setSelected(null)
                    requireVerifiedAction('sending a property inquiry')
                  }}
                  className="flex-1 cursor-pointer rounded-full bg-[#1d6ef5] px-5 py-3 text-sm font-semibold text-white hover:bg-blue-700"
                >
                  Send Inquiry / Chat
                </button>
                <button
                  type="button"
                  onClick={() => setSelected(null)}
                  className="cursor-pointer rounded-full border border-ink/20 px-5 py-3 text-sm font-semibold text-ink hover:bg-slate-50"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {phoneModalOpen && session?.token && (
        <MobileVerificationModal
          open
          onClose={() => setPhoneModalOpen(false)}
          token={session.token}
          reason={phoneReason}
          onVerified={(updatedUser) => onUserUpdate(updatedUser)}
        />
      )}
    </main>
  )
}
