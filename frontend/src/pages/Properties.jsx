import { useEffect, useMemo, useState } from 'react'
import ModernSelect from '../components/ModernSelect'
import { defaultBroker } from '../data/properties'

const categories = ['All', 'Buy', 'Rent', 'Sell', 'Villa', 'Commercial']

const sortOptions = [
  { value: 'featured', label: 'Sort: Featured' },
  { value: 'price-asc', label: 'Price: Low to High' },
  { value: 'price-desc', label: 'Price: High to Low' },
]

function readCategoryFromUrl() {
  const value = new URLSearchParams(window.location.search).get('category') || 'All'
  return categories.includes(value) ? value : 'All'
}

export default function Properties({
  properties = [],
  loading = false,
  session,
  savedIds = [],
  onToggleSave,
  onOpenChat,
  onNavigateLogin,
  query = '',
  onQueryChange,
}) {
  const [category, setCategory] = useState(readCategoryFromUrl)
  const [sortBy, setSortBy] = useState('featured')
  const [selected, setSelected] = useState(null)

  useEffect(() => {
    function syncCategory() {
      setCategory(readCategoryFromUrl())
    }
    window.addEventListener('popstate', syncCategory)
    return () => window.removeEventListener('popstate', syncCategory)
  }, [])

  const isLoggedIn = Boolean(session?.user)

  const allProperties = useMemo(
    () =>
      properties.map((item) => ({
        ...item,
        image: item.model3d?.previewPhotos?.[0] || item.image || '',
      })),
    [properties]
  )

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    const list = allProperties.filter((item) => {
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
  }, [allProperties, query, category, sortBy])

  function handleInquiry(property) {
    if (!session?.user) {
      onNavigateLogin()
      return
    }
    onOpenChat?.(property)
  }

  return (
    <main className="min-h-dvh bg-linear-to-b from-sky-100 via-sky-50 to-white px-[5%] pt-28 pb-20 text-ink sm:pt-36">
      <title>Properties | LANDHUB</title>

      <div className="mx-auto max-w-7xl">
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
          <a
            href="/post-property"
            className="cursor-pointer rounded-full bg-[#1d6ef5] px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700"
          >
            + Post Property FREE
          </a>
        </div>

        <div className="mt-8 flex flex-col gap-6 lg:flex-row lg:items-start">
          {/* Left Filter Sidebar Panel */}
          <aside className="w-full shrink-0 rounded-3xl border border-white bg-white/85 p-5 shadow-lg shadow-sky-950/5 backdrop-blur-md lg:sticky lg:top-28 lg:w-64">
            <div className="flex items-center justify-between gap-2 border-b border-ink/10 pb-3.5">
              <h2 className="text-sm font-bold tracking-tight text-ink">Browse Categories</h2>
              {(category !== 'All' || query.trim()) && (
                <button
                  type="button"
                  onClick={() => {
                    onQueryChange?.('')
                    setCategory('All')
                  }}
                  className="cursor-pointer text-xs font-semibold text-[#1d6ef5] hover:underline"
                >
                  Reset
                </button>
              )}
            </div>

            <div className="mt-4 flex flex-wrap gap-2 lg:flex-col" role="group" aria-label="Filter by category">
              {categories.map((cat) => {
                const active = category === cat
                const count =
                  cat === 'All'
                    ? allProperties.length
                    : allProperties.filter((item) => item.category === cat).length
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategory(cat)}
                    className={`flex cursor-pointer items-center justify-between rounded-2xl px-4 py-2.5 text-left text-xs font-semibold transition sm:text-sm ${
                      active
                        ? 'bg-[#1d6ef5] text-white shadow-sm shadow-blue-500/25'
                        : 'bg-sky-50/80 text-ink/80 hover:bg-sky-100 hover:text-ink'
                    }`}
                  >
                    <span>{cat}</span>
                    <span
                      className={`ml-2 rounded-full px-2 py-0.5 text-[11px] font-bold ${
                        active ? 'bg-white/20 text-white' : 'bg-white text-ink/60'
                      }`}
                    >
                      {count}
                    </span>
                  </button>
                )
              })}
            </div>

            <div className="mt-5 border-t border-ink/10 pt-4">
              <p className="mb-2 text-xs font-semibold tracking-wide text-ink/60 uppercase">Sort by</p>
              <ModernSelect
                value={sortBy}
                onChange={setSortBy}
                options={sortOptions}
                ariaLabel="Sort properties"
                className="w-full"
                buttonClassName="w-full rounded-2xl border-ink/15"
              />
              <p className="mt-3 text-xs font-medium text-ink/60">
                Showing {filtered.length} of {allProperties.length} properties
              </p>
            </div>
          </aside>

          {/* Property Cards Grid */}
          <div className="min-w-0 flex-1">
            {loading ? (
              <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
                {[1, 2, 3].map((idx) => (
                  <div key={idx} className="h-96 animate-pulse rounded-3xl bg-white/80" />
                ))}
              </div>
            ) : filtered.length === 0 ? (
              <div className="rounded-3xl bg-white p-12 text-center shadow-sm">
                <h2 className="text-xl font-bold">
                  {allProperties.length === 0 ? 'No properties listed yet' : 'No matching properties'}
                </h2>
                <p className="mt-2 text-sm text-ink/65">
                  {allProperties.length === 0
                    ? 'Be the first to publish a property to the LandHub database.'
                    : 'Try clearing your search or choosing another category.'}
                </p>
                {allProperties.length === 0 ? (
                  <a
                    href="/post-property"
                    className="mt-5 inline-block cursor-pointer rounded-full bg-[#1d6ef5] px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-700"
                  >
                    + Post Property FREE
                  </a>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      onQueryChange?.('')
                      setCategory('All')
                    }}
                    className="mt-5 cursor-pointer rounded-full bg-ink px-5 py-2.5 text-sm font-medium text-white hover:bg-sky-900"
                  >
                    Reset filters
                  </button>
                )}
              </div>
            ) : (
              <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
            {filtered.map((item) => {
              const isSaved = isLoggedIn && savedIds.includes(item.id)
              return (
                <article
                  key={item.id}
                  className="group flex flex-col overflow-hidden rounded-3xl border border-white bg-white shadow-lg shadow-sky-950/5 transition hover:-translate-y-1 hover:shadow-xl"
                >
                  <div className="relative h-56 overflow-hidden bg-slate-200">
                    {item.image ? (
                      <img
                        src={item.image}
                        alt={item.title}
                        loading="lazy"
                        className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center bg-sky-100 text-xs font-semibold text-sky-900/60">
                        No photo uploaded
                      </div>
                    )}
                    <div className="absolute top-3.5 left-3.5 flex flex-wrap gap-1.5">
                      <span className="rounded-full bg-white/90 px-3 py-1 text-xs font-semibold text-ink backdrop-blur-xs">
                        {item.category}
                      </span>
                      {item.model3d?.enabled && (
                        <span className="rounded-full bg-ink/90 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur-xs">
                          3D Model ({item.model3d.photoCount} angles)
                        </span>
                      )}
                    </div>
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
                      <a
                        href={`/property-detail?id=${encodeURIComponent(item.id)}`}
                        className="flex-1 cursor-pointer rounded-full border border-ink/20 px-4 py-2 text-center text-xs font-semibold text-ink transition hover:bg-ink hover:text-white"
                      >
                        View Details
                      </a>
                      {isLoggedIn && item.ownerId === session.user.id ? (
                        <a
                          href="/account?tab=inquiries"
                          className="flex-1 cursor-pointer rounded-full bg-sky-100 px-4 py-2 text-center text-xs font-semibold text-sky-900 transition hover:bg-sky-200"
                        >
                          Your Listing
                        </a>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleInquiry(item)}
                          className="flex-1 cursor-pointer rounded-full bg-ink px-4 py-2 text-xs font-semibold text-white transition hover:bg-sky-900"
                        >
                          Chat / Inquire ↗
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              )
            })}
              </div>
            )}
          </div>
        </div>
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

              <div className="mt-5 flex items-center gap-3 rounded-2xl bg-sky-50/70 p-3">
                <img
                  src={selected.broker?.photo || defaultBroker.photo}
                  alt={selected.broker?.name || defaultBroker.name}
                  className="size-10 shrink-0 rounded-full object-cover"
                />
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold">{selected.broker?.name || defaultBroker.name}</p>
                  <p className="truncate text-xs text-ink/65">{selected.broker?.role || defaultBroker.role}</p>
                </div>
              </div>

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
                    const target = selected
                    setSelected(null)
                    handleInquiry(target)
                  }}
                  className="flex-1 cursor-pointer rounded-full bg-[#1d6ef5] px-5 py-3 text-sm font-semibold text-white hover:bg-blue-700"
                >
                  Open Full Chat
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
    </main>
  )
}
