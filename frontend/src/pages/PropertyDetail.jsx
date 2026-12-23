import { useEffect, useState } from 'react'
import { defaultBroker, formatAreaSqFt, formatIndianPrice } from '../data/properties'
import { apiUrl } from '../lib/auth'

const nearbyCategoryMeta = {
  highway: { label: 'Highway', iconBg: 'bg-amber-50 text-amber-600 border-amber-200/80' },
  school: { label: 'School', iconBg: 'bg-sky-50 text-sky-600 border-sky-200/80' },
  college: { label: 'College', iconBg: 'bg-indigo-50 text-indigo-600 border-indigo-200/80' },
  mall: { label: 'Mall', iconBg: 'bg-pink-50 text-pink-600 border-pink-200/80' },
  hospital: { label: 'Hospital', iconBg: 'bg-emerald-50 text-emerald-600 border-emerald-200/80' },
  transit: { label: 'Transit', iconBg: 'bg-violet-50 text-violet-600 border-violet-200/80' },
}

function NearbyIcon({ category }) {
  const cls = 'size-4 shrink-0 fill-none stroke-current'
  switch (category) {
    case 'highway':
      return (
        <svg viewBox="0 0 24 24" className={cls} strokeWidth="2" aria-hidden="true">
          <path d="M5 20 9 4M19 20l-4-16M12 6v3M12 13v3" strokeLinecap="round" />
        </svg>
      )
    case 'school':
      return (
        <svg viewBox="0 0 24 24" className={cls} strokeWidth="2" aria-hidden="true">
          <path d="M3 10 12 5l9 5-9 5-9-5Z" strokeLinejoin="round" />
          <path d="M7 12.5v4.5c0 1.4 2.2 2.5 5 2.5s5-1.1 5-2.5v-4.5" strokeLinecap="round" />
        </svg>
      )
    case 'college':
      return (
        <svg viewBox="0 0 24 24" className={cls} strokeWidth="2" aria-hidden="true">
          <path d="M3 9 12 4l9 5M4 19h16M6 10v9M10 10v9M14 10v9M18 10v9" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      )
    case 'mall':
      return (
        <svg viewBox="0 0 24 24" className={cls} strokeWidth="2" aria-hidden="true">
          <path d="M6 8h12l-1 12H7L6 8Z" strokeLinejoin="round" />
          <path d="M9 8V6a3 3 0 0 1 6 0v2" strokeLinecap="round" />
        </svg>
      )
    case 'hospital':
      return (
        <svg viewBox="0 0 24 24" className={cls} strokeWidth="2" aria-hidden="true">
          <rect x="4" y="4" width="16" height="16" rx="3" />
          <path d="M12 8v8M8 12h8" strokeLinecap="round" />
        </svg>
      )
    default:
      return (
        <svg viewBox="0 0 24 24" className={cls} strokeWidth="2" aria-hidden="true">
          <rect x="6" y="4" width="12" height="14" rx="3" />
          <path d="M6 12h12M9 18l-2 3M15 18l2 3" strokeLinecap="round" />
        </svg>
      )
  }
}

export default function PropertyDetail({
  propertyId = '',
  properties = [],
  session,
  savedIds = [],
  onToggleSave,
  onOpenChat,
  onNavigateLogin,
}) {
  const cached = properties.find((p) => p.id === propertyId) || null
  const [fetchedProperty, setFetchedProperty] = useState(null)
  const [error, setError] = useState('')
  const [activePhoto, setActivePhoto] = useState(0)
  const [viewMode, setViewMode] = useState('photos')
  const [nearby, setNearby] = useState(() => ({
    loading: Boolean(propertyId),
    places: [],
    coordinates: null,
  }))

  const property = fetchedProperty || cached
  const loading = Boolean(propertyId && !property && !error)

  useEffect(() => {
    if (!propertyId) return
    let cancelled = false
    fetch(apiUrl(`/api/properties/${encodeURIComponent(propertyId)}`))
      .then(async (res) => {
        const data = await res.json().catch(() => ({}))
        if (!res.ok) throw new Error(data.message || 'Property not found.')
        return data
      })
      .then((data) => {
        if (!cancelled && data?.property) {
          setFetchedProperty(data.property)
          setError('')
        }
      })
      .catch((err) => {
        if (!cancelled && !cached) {
          setError(err.message || 'Could not load property.')
        }
      })
    return () => {
      cancelled = true
    }
  }, [propertyId, cached])

  useEffect(() => {
    if (!propertyId) return
    let cancelled = false
    fetch(apiUrl(`/api/properties/${encodeURIComponent(propertyId)}/nearby`))
      .then((res) => (res.ok ? res.json() : { coordinates: null, places: [] }))
      .then((data) => {
        if (!cancelled) {
          setNearby({
            loading: false,
            places: Array.isArray(data?.places) ? data.places : [],
            coordinates: data?.coordinates || null,
          })
        }
      })
      .catch(() => {
        if (!cancelled) {
          setNearby({ loading: false, places: [], coordinates: null })
        }
      })
    return () => {
      cancelled = true
    }
  }, [propertyId])

  if (loading) {
    return (
      <main className="min-h-dvh bg-linear-to-b from-sky-100 via-sky-50 to-white px-[5%] pt-32 pb-20 text-ink">
        <title>Loading Property | LANDHUB</title>
        <div className="mx-auto max-w-6xl animate-pulse space-y-6">
          <div className="h-8 w-48 rounded-full bg-white/80" />
          <div className="h-[420px] rounded-3xl bg-white/80" />
          <div className="grid gap-6 lg:grid-cols-3">
            <div className="h-56 rounded-3xl bg-white/80 lg:col-span-2" />
            <div className="h-56 rounded-3xl bg-white/80" />
          </div>
        </div>
      </main>
    )
  }

  if (error || !property) {
    return (
      <main className="flex min-h-dvh items-center justify-center bg-linear-to-b from-sky-100 via-sky-50 to-white px-[5%] pt-28 pb-20 text-ink">
        <title>Property Not Found | LANDHUB</title>
        <div className="max-w-md rounded-3xl bg-white p-8 text-center shadow-xl">
          <h1 className="text-2xl font-bold">Property not found</h1>
          <p className="mt-2 text-sm text-ink/70">
            {error || 'This listing may have been removed or the link is invalid.'}
          </p>
          <a
            href="/properties"
            className="mt-6 inline-block rounded-full bg-ink px-6 py-2.5 text-sm font-semibold text-white hover:bg-sky-900"
          >
            Back to Properties
          </a>
        </div>
      </main>
    )
  }

  const photos =
    property.model3d?.previewPhotos?.length > 0
      ? property.model3d.previewPhotos
      : property.image
        ? [property.image]
        : []
  const currentPhoto = photos[activePhoto] || photos[0] || ''
  const broker = property.broker || defaultBroker
  const isLoggedIn = Boolean(session?.user)
  const isSaved = isLoggedIn && savedIds.includes(property.id)

  function handleChatClick() {
    if (!session?.user) {
      onNavigateLogin?.()
      return
    }
    onOpenChat?.(property)
  }

  return (
    <main className="min-h-dvh bg-linear-to-b from-sky-100 via-sky-50 to-white px-[5%] pt-28 pb-20 text-ink sm:pt-36">
      <title>{`${property.title} | LANDHUB`}</title>

      <div className="mx-auto max-w-6xl">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <a
              href="/properties"
              className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-wider text-sky-900/70 uppercase hover:text-ink"
            >
              ← All Properties
            </a>
            <h1 className="mt-2 text-[clamp(2rem,4.5vw,3.5rem)] leading-tight font-bold tracking-tight">
              {property.title}
            </h1>
            <p className="mt-1 text-sm font-medium text-ink/70">
              {property.location} • {property.category}
            </p>
          </div>
          <div className="flex items-center gap-2.5">
            {isLoggedIn && (
              <button
                type="button"
                onClick={() => onToggleSave?.(property.id)}
                className={`cursor-pointer rounded-full border px-4 py-2 text-xs font-semibold transition ${
                  isSaved
                    ? 'border-rose-200 bg-rose-50 text-rose-700'
                    : 'border-ink/15 bg-white text-ink hover:bg-sky-50'
                }`}
              >
                {isSaved ? 'Saved ♥' : 'Save Property'}
              </button>
            )}
            {isLoggedIn && property.ownerId === session.user.id ? (
              <a
                href="/account?tab=inquiries"
                className="rounded-full bg-sky-100 px-5 py-2.5 text-xs font-semibold text-sky-900 hover:bg-sky-200"
              >
                View Buyer Inquiries
              </a>
            ) : (
              <button
                type="button"
                onClick={handleChatClick}
                className="cursor-pointer rounded-full bg-[#1d6ef5] px-5 py-2.5 text-xs font-semibold text-white shadow-sm hover:bg-blue-700"
              >
                Chat with Owner ↗
              </button>
            )}
          </div>
        </div>

        {/* Media / 3D Viewer Card */}
        <section className="mt-7 overflow-hidden rounded-3xl border border-white bg-white p-4 shadow-xl shadow-sky-950/5 sm:p-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex rounded-full bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => setViewMode('photos')}
                className={`cursor-pointer rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                  viewMode === 'photos' ? 'bg-white text-ink shadow-xs' : 'text-ink/65 hover:text-ink'
                }`}
              >
                Photos ({photos.length})
              </button>
              <button
                type="button"
                onClick={() => setViewMode('3d')}
                className={`cursor-pointer rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                  viewMode === '3d' ? 'bg-white text-ink shadow-xs' : 'text-ink/65 hover:text-ink'
                }`}
              >
                3D Scan Angles ({property.model3d?.photoCount || photos.length})
              </button>
            </div>
            {property.model3d?.enabled && (
              <span className="rounded-full bg-sky-50 px-3 py-1 text-xs font-semibold text-sky-900">
                3D Model Status: {property.model3d.status === 'queued' ? 'Ready / Queued' : 'Processing'}
              </span>
            )}
          </div>

          {viewMode === 'photos' ? (
            <>
              <div className="relative h-[300px] overflow-hidden rounded-2xl bg-slate-100 sm:h-[460px]">
                {currentPhoto ? (
                  <img
                    src={currentPhoto}
                    alt={`${property.title} photo ${activePhoto + 1}`}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full items-center justify-center text-sm text-ink/50">
                    No photos uploaded
                  </div>
                )}
                {photos.length > 0 && (
                  <span className="absolute right-4 bottom-4 rounded-full bg-black/70 px-3 py-1 text-xs font-semibold text-white backdrop-blur-xs">
                    {activePhoto + 1} / {photos.length}
                  </span>
                )}
              </div>

              {photos.length > 1 && (
                <div className="mt-3 grid grid-cols-4 gap-2.5 sm:grid-cols-6">
                  {photos.map((src, index) => (
                    <button
                      key={`${src}-${index}`}
                      type="button"
                      onClick={() => setActivePhoto(index)}
                      className={`h-20 cursor-pointer overflow-hidden rounded-xl border-2 transition ${
                        activePhoto === index ? 'border-[#1d6ef5]' : 'border-transparent opacity-75 hover:opacity-100'
                      }`}
                    >
                      <img src={src} alt={`Thumbnail ${index + 1}`} className="h-full w-full object-cover" />
                    </button>
                  ))}
                </div>
              )}
            </>
          ) : (
            <div className="rounded-2xl bg-slate-950 p-6 text-white">
              <p className="text-xs font-semibold tracking-wider text-sky-300 uppercase">
                Multi-Angle 3D Capture
              </p>
              <p className="mt-1 text-sm text-white/75">
                Preset: {property.model3d?.capturePreset?.replace('_', ' ') || 'Full tour'} •{' '}
                {photos.length} captured frames
              </p>
              <div className="mt-4 grid gap-3 sm:grid-cols-3 lg:grid-cols-4">
                {photos.map((src, index) => (
                  <div key={`3d-${index}`} className="overflow-hidden rounded-xl border border-white/10 bg-white/5">
                    <img src={src} alt={`Angle ${index + 1}`} className="h-36 w-full object-cover" />
                    <p className="px-3 py-2 text-xs text-white/80">
                      {property.model3d?.angles?.[index] || `Angle ${index + 1}`}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* Details & Contact Grid */}
        <div className="mt-6 grid gap-6 lg:grid-cols-3">
          <div className="space-y-6 lg:col-span-2">
            <section className="rounded-3xl border border-white bg-white p-6 shadow-lg shadow-sky-950/5 sm:p-7">
              <h2 className="text-xl font-bold tracking-tight">At a glance</h2>
              <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="rounded-2xl bg-sky-50/70 p-4">
                  <p className="text-lg font-bold">{property.beds}</p>
                  <p className="text-xs text-ink/60">Configuration</p>
                </div>
                <div className="rounded-2xl bg-sky-50/70 p-4">
                  <p className="text-lg font-bold">{formatAreaSqFt(property.area)}</p>
                  <p className="text-xs text-ink/60">Area</p>
                </div>
                <div className="rounded-2xl bg-sky-50/70 p-4">
                  <p className="text-lg font-bold">{property.furnishing}</p>
                  <p className="text-xs text-ink/60">Furnishing</p>
                </div>
                <div className="rounded-2xl bg-sky-50/70 p-4">
                  <p className="text-lg font-bold">{property.city}</p>
                  <p className="text-xs text-ink/60">City</p>
                </div>
              </div>
            </section>

            <section className="rounded-3xl border border-white bg-white p-6 shadow-lg shadow-sky-950/5 sm:p-7">
              <h2 className="text-xl font-bold tracking-tight">About this property</h2>
              <p className="mt-3 text-sm leading-relaxed text-ink/80">{property.description}</p>
              {property.highlights?.length > 0 && (
                <div className="mt-5 flex flex-wrap gap-2">
                  {property.highlights.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-full bg-sky-50 px-3.5 py-1.5 text-xs font-semibold text-sky-900"
                    >
                      ✓ {tag}
                    </span>
                  ))}
                </div>
              )}
            </section>

            {/* Location & Map Section */}
            <section className="rounded-3xl border border-white bg-white p-6 shadow-lg shadow-sky-950/5 sm:p-7">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-xl font-bold tracking-tight">Property Location</h2>
                  <p className="mt-1 text-sm text-ink/70">
                    {property.coordinates?.formattedAddress || `${property.location} (${property.city})`}
                  </p>
                </div>
                <a
                  href={
                    (property.coordinates || nearby.coordinates)?.lat != null &&
                    (property.coordinates || nearby.coordinates)?.lng != null
                      ? `https://www.google.com/maps/search/?api=1&query=${
                          (property.coordinates || nearby.coordinates).lat
                        },${(property.coordinates || nearby.coordinates).lng}`
                      : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                          `${property.location}, ${property.city}`
                        )}`
                  }
                  target="_blank"
                  rel="noreferrer"
                  className="rounded-full border border-sky-200 bg-sky-50 px-4 py-2 text-xs font-semibold text-[#1d6ef5] hover:bg-sky-100"
                >
                  Open in Google Maps ↗
                </a>
              </div>

              {(property.coordinates || nearby.coordinates)?.lat != null &&
              (property.coordinates || nearby.coordinates)?.lng != null ? (
                <div className="mt-4 overflow-hidden rounded-2xl border border-slate-200">
                  <iframe
                    title={`Map for ${property.title}`}
                    src={`https://www.openstreetmap.org/export/embed.html?bbox=${
                      (property.coordinates || nearby.coordinates).lng - 0.01
                    }%2C${(property.coordinates || nearby.coordinates).lat - 0.008}%2C${
                      (property.coordinates || nearby.coordinates).lng + 0.01
                    }%2C${(property.coordinates || nearby.coordinates).lat + 0.008}&layer=mapnik&marker=${
                      (property.coordinates || nearby.coordinates).lat
                    }%2C${(property.coordinates || nearby.coordinates).lng}`}
                    className="h-64 w-full border-0"
                    loading="lazy"
                  />
                </div>
              ) : (
                <div className="mt-4 rounded-2xl border border-slate-200/80 bg-sky-50/40 px-4 py-3 text-xs text-ink/65">
                  Click &ldquo;Open in Google Maps ↗&rdquo; to view {property.location}.
                </div>
              )}
            </section>
          </div>

          <div className="space-y-5">
            <aside className="rounded-3xl border border-white bg-white p-6 shadow-lg shadow-sky-950/5 sm:p-7">
              <p className="text-xs font-semibold tracking-wider text-ink/50 uppercase">List Price</p>
              <p className="mt-1 text-3xl font-bold tracking-tight">
                {formatIndianPrice(property.priceValue || property.priceLabel, property.category)}
              </p>

              <div className="mt-5 flex items-center gap-3 rounded-2xl bg-sky-50/70 p-3.5">
                <img
                  src={broker.photo || defaultBroker.photo}
                  alt={broker.name}
                  referrerPolicy="no-referrer"
                  className="size-11 shrink-0 rounded-full object-cover"
                />
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold">{broker.name}</p>
                  <p className="truncate text-xs text-ink/65">{broker.role}</p>
                </div>
              </div>

              <div className="mt-5 space-y-2.5">
                <button
                  type="button"
                  onClick={handleChatClick}
                  className="w-full cursor-pointer rounded-full bg-[#1d6ef5] px-5 py-3 text-sm font-semibold text-white hover:bg-blue-700"
                >
                  Message / Inquire Now
                </button>
                <a
                  href="/properties"
                  className="block w-full rounded-full border border-ink/15 px-5 py-3 text-center text-sm font-semibold text-ink hover:bg-slate-50"
                >
                  Browse More Properties
                </a>
              </div>
            </aside>

            {/* Separate Icon Cards for Highways, Schools, Colleges, Malls, Hospitals, Transit */}
            <div className="space-y-3">
              <div className="px-1">
                <h2 className="text-base font-bold tracking-tight text-slate-900">Nearby Connectivity</h2>
                <p className="text-[11px] text-ink/60">Separate highlights around this property</p>
              </div>

              {nearby.loading ? (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {[1, 2, 3, 4].map((idx) => (
                    <div key={idx} className="h-24 animate-pulse rounded-2xl bg-white/80" />
                  ))}
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {Object.entries(nearbyCategoryMeta).map(([key, meta]) => {
                    const items = nearby.places.filter((p) => p.category === key)
                    if (items.length === 0 && !['highway', 'school', 'college', 'mall'].includes(key)) {
                      return null
                    }
                    return (
                      <div
                        key={key}
                        className="flex flex-col justify-between rounded-2xl border border-white bg-white p-4 shadow-md shadow-sky-950/5 transition hover:-translate-y-0.5 hover:shadow-lg"
                      >
                        <div className="flex items-center gap-2.5">
                          <span
                            className={`flex size-9 shrink-0 items-center justify-center rounded-xl border ${meta.iconBg}`}
                          >
                            <NearbyIcon category={key} />
                          </span>
                          <h3 className="text-xs font-bold tracking-wide text-slate-900 uppercase">
                            {meta.label}
                          </h3>
                        </div>

                        {items.length > 0 ? (
                          <div className="mt-3 space-y-1.5">
                            {items.slice(0, 2).map((place, idx) => (
                              <div
                                key={`${place.name}-${idx}`}
                                className="flex items-center justify-between gap-2 text-xs"
                              >
                                <span className="truncate font-medium text-slate-700" title={place.name}>
                                  {place.name}
                                </span>
                                <span className="shrink-0 rounded-full bg-sky-50 px-2 py-0.5 text-[10px] font-bold text-[#1d6ef5]">
                                  {place.distanceLabel}
                                </span>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <p className="mt-3 text-[11px] text-ink/50">No {meta.label.toLowerCase()} within 5 km</p>
                        )}
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </main>
  )
}
