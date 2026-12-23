import { useEffect, useMemo, useState } from 'react'
import ModernSelect from '../components/ModernSelect'
import { defaultBroker, formatAreaSqFt, formatIndianPrice, parseNumericPrice } from '../data/properties'

const categories = ['All', 'Buy', 'Rent', 'Villa', 'Commercial']

const budgetRanges = [
  { value: 'all', label: 'Any Budget' },
  { value: 'under-50l', label: 'Under ₹50 Lakh' },
  { value: '50l-2cr', label: '₹50L – ₹2 Cr' },
  { value: '2cr-5cr', label: '₹2 Cr – ₹5 Cr' },
  { value: '5cr-plus', label: '₹5 Cr+' },
]

const bhkOptions = ['All', '1 BHK', '2 BHK', '3 BHK', '4+ BHK']

const sortOptions = [
  { value: 'featured', label: 'Sort: Featured' },
  { value: 'price-asc', label: 'Price: Low to High' },
  { value: 'price-desc', label: 'Price: High to Low' },
  { value: 'area-desc', label: 'Area: Largest First' },
]

function parseAreaNum(areaStr) {
  const m = String(areaStr || '').replace(/,/g, '').match(/([0-9]+(?:\.[0-9]+)?)/)
  return m ? Number(m[1]) : 0
}

function parseBhkCount(bedsStr) {
  const m = String(bedsStr || '').match(/([0-9]+)/)
  return m ? Number(m[1]) : 0
}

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
  const [cityFilter, setCityFilter] = useState('all')
  const [budget, setBudget] = useState('all')
  const [bhk, setBhk] = useState('All')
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

  const cityOptions = useMemo(() => {
    const unique = Array.from(
      new Set(allProperties.map((p) => String(p.city || '').trim()).filter(Boolean))
    ).sort((a, b) => a.localeCompare(b))
    return [{ value: 'all', label: 'All Cities' }, ...unique.map((c) => ({ value: c, label: c }))]
  }, [allProperties])

  const activeFilterCount =
    (category !== 'All' ? 1 : 0) +
    (cityFilter !== 'all' ? 1 : 0) +
    (budget !== 'all' ? 1 : 0) +
    (bhk !== 'All' ? 1 : 0) +
    (query.trim() ? 1 : 0)

  function resetAllFilters() {
    onQueryChange?.('')
    setCategory('All')
    setCityFilter('all')
    setBudget('all')
    setBhk('All')
    setSortBy('featured')
  }

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    const list = allProperties.filter((item) => {
      if (category !== 'All' && item.category !== category) return false
      if (cityFilter !== 'all' && String(item.city || '').trim().toLowerCase() !== cityFilter.toLowerCase()) {
        return false
      }

      const price = parseNumericPrice(item.priceValue || item.priceLabel)
      if (budget === 'under-50l' && price >= 5000000) return false
      if (budget === '50l-2cr' && (price < 5000000 || price > 20000000)) return false
      if (budget === '2cr-5cr' && (price < 20000000 || price > 50000000)) return false
      if (budget === '5cr-plus' && price < 50000000) return false

      if (bhk !== 'All') {
        const count = parseBhkCount(item.beds)
        if (bhk === '1 BHK' && count !== 1) return false
        if (bhk === '2 BHK' && count !== 2) return false
        if (bhk === '3 BHK' && count !== 3) return false
        if (bhk === '4+ BHK' && count < 4) return false
      }

      if (q) {
        const hay = `${item.title} ${item.location} ${item.city} ${item.beds} ${item.description}`.toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })
    if (sortBy === 'price-asc') {
      return [...list].sort(
        (a, b) => parseNumericPrice(a.priceValue || a.priceLabel) - parseNumericPrice(b.priceValue || b.priceLabel)
      )
    }
    if (sortBy === 'price-desc') {
      return [...list].sort(
        (a, b) => parseNumericPrice(b.priceValue || b.priceLabel) - parseNumericPrice(a.priceValue || a.priceLabel)
      )
    }
    if (sortBy === 'area-desc') {
      return [...list].sort((a, b) => parseAreaNum(b.area) - parseAreaNum(a.area))
    }
    return list
  }, [allProperties, query, category, cityFilter, budget, bhk, sortBy])

  function handleInquiry(property) {
    if (!session?.user) {
      onNavigateLogin()
      return
    }
    onOpenChat?.(property)
  }

  return (
    <main className="min-h-dvh bg-linear-to-b from-sky-100 via-sky-50 to-white px-4 pt-28 pb-20 text-ink sm:px-6 sm:pt-36 lg:px-8">
      <title>Properties | LANDHUB</title>

      <div className="mx-auto w-full max-w-[1600px]">
        {/* Header */}
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-semibold tracking-[.2em] uppercase text-sky-900/70">LANDHUB / Listings</p>
          <h1 className="mt-3 text-[clamp(2.4rem,6vw,5rem)] leading-none font-semibold tracking-[-.06em]">
            All Properties
          </h1>
          <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-ink/75 sm:text-base">
            Browse verified homes, villas, rentals, and commercial spaces across India.
          </p>
        </div>

        <div className="mt-8 flex flex-col gap-6 lg:flex-row lg:items-start">
          {/* Left Filter Sidebar Panel */}
          <aside className="w-full shrink-0 space-y-3.5 rounded-3xl border border-white bg-white/90 p-4 shadow-lg shadow-sky-950/5 backdrop-blur-md lg:sticky lg:top-24 lg:w-80 lg:self-start xl:w-88">
            <div className="flex items-center justify-between gap-2 border-b border-ink/10 pb-2.5">
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-bold tracking-tight text-ink">Filters</h2>
                {activeFilterCount > 0 && (
                  <span className="rounded-full bg-[#1d6ef5] px-2 py-0.5 text-[10px] font-bold text-white">
                    {activeFilterCount}
                  </span>
                )}
              </div>
              {activeFilterCount > 0 && (
                <button
                  type="button"
                  onClick={resetAllFilters}
                  className="cursor-pointer text-xs font-semibold text-[#1d6ef5] hover:underline"
                >
                  Reset All
                </button>
              )}
            </div>

            {/* Search Keyword */}
            <div>
              <p className="mb-1.5 text-[11px] font-bold tracking-wider text-ink/55 uppercase">Search</p>
              <input
                type="search"
                value={query}
                onChange={(e) => onQueryChange?.(e.target.value)}
                placeholder="Locality, title, BHK..."
                className="w-full rounded-xl border border-slate-200 bg-sky-50/40 px-3 py-2 text-xs text-ink placeholder:text-ink/45 focus:border-[#1d6ef5] focus:bg-white focus:outline-none"
              />
            </div>

            {/* Category */}
            <div>
              <p className="mb-2 text-[11px] font-bold tracking-wider text-ink/55 uppercase">Property Type</p>
              <div className="grid grid-cols-2 gap-1.5" role="group" aria-label="Filter by category">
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
                      className={`flex cursor-pointer items-center justify-between rounded-xl px-3 py-2 text-xs font-semibold transition ${
                        active
                          ? 'bg-[#1d6ef5] text-white shadow-xs shadow-blue-500/25'
                          : 'bg-sky-50/80 text-ink/80 hover:bg-sky-100 hover:text-ink'
                      }`}
                    >
                      <span>{cat}</span>
                      <span
                        className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                          active ? 'bg-white/20 text-white' : 'bg-white text-ink/60'
                        }`}
                      >
                        {count}
                      </span>
                    </button>
                  )
                })}
              </div>
            </div>

            {/* City */}
            <div>
              <p className="mb-1.5 text-[11px] font-bold tracking-wider text-ink/55 uppercase">City</p>
              <ModernSelect
                value={cityFilter}
                onChange={setCityFilter}
                options={cityOptions}
                ariaLabel="Filter by city"
                className="w-full"
                buttonClassName="w-full rounded-xl border-slate-200 py-2 text-xs"
              />
            </div>

            {/* Budget Range */}
            <div>
              <p className="mb-2 text-[11px] font-bold tracking-wider text-ink/55 uppercase">Budget Range</p>
              <div className="flex flex-wrap gap-1.5">
                {budgetRanges.map((b) => {
                  const active = budget === b.value
                  return (
                    <button
                      key={b.value}
                      type="button"
                      onClick={() => setBudget(b.value)}
                      className={`cursor-pointer rounded-full border px-2.5 py-1 text-[11px] font-semibold transition ${
                        active
                          ? 'border-[#1d6ef5] bg-[#1d6ef5] text-white'
                          : 'border-slate-200 bg-white text-ink/75 hover:bg-sky-50'
                      }`}
                    >
                      {b.label}
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Configuration (BHK) */}
            <div>
              <p className="mb-2 text-[11px] font-bold tracking-wider text-ink/55 uppercase">Configuration</p>
              <div className="flex flex-wrap gap-1.5">
                {bhkOptions.map((item) => {
                  const active = bhk === item
                  return (
                    <button
                      key={item}
                      type="button"
                      onClick={() => setBhk(item)}
                      className={`cursor-pointer rounded-full border px-2.5 py-1 text-[11px] font-semibold transition ${
                        active
                          ? 'border-ink bg-ink text-white'
                          : 'border-slate-200 bg-white text-ink/75 hover:bg-sky-50'
                      }`}
                    >
                      {item}
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Sort By */}
            <div className="border-t border-ink/10 pt-4">
              <p className="mb-1.5 text-[11px] font-bold tracking-wider text-ink/55 uppercase">Sort by</p>
              <ModernSelect
                value={sortBy}
                onChange={setSortBy}
                options={sortOptions}
                ariaLabel="Sort properties"
                className="w-full"
                buttonClassName="w-full rounded-xl border-slate-200 py-2 text-xs"
              />
              <p className="mt-3 text-xs font-medium text-ink/60">
                Showing {filtered.length} of {allProperties.length} properties
              </p>
            </div>
          </aside>

          {/* Property Cards Grid */}
          <div className="min-w-0 flex-1">
            {loading ? (
              <div className="grid gap-6 sm:grid-cols-2 2xl:grid-cols-3">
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
                    onClick={resetAllFilters}
                    className="mt-5 cursor-pointer rounded-full bg-ink px-5 py-2.5 text-sm font-medium text-white hover:bg-sky-900"
                  >
                    Reset all filters
                  </button>
                )}
              </div>
            ) : (
              <div className="grid gap-6 sm:grid-cols-2 2xl:grid-cols-3">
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
                        <p className="text-xl font-bold tracking-tight text-ink">
                          {formatIndianPrice(item.priceValue || item.priceLabel, item.category)}
                        </p>
                        <span className="text-xs font-medium text-ink/60">{formatAreaSqFt(item.area)}</span>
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
                <p className="text-2xl font-bold">
                  {formatIndianPrice(selected.priceValue || selected.priceLabel, selected.category)}
                </p>
              </div>
              <h2 id="property-modal-title" className="mt-3 text-2xl font-bold tracking-tight">
                {selected.title}
              </h2>
              <p className="mt-1 text-sm text-ink/65">
                {selected.location} • {selected.beds} • {formatAreaSqFt(selected.area)} • {selected.furnishing}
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
