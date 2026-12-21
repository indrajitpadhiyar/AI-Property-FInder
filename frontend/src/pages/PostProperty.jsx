import { useState } from 'react'
import ModernSelect from '../components/ModernSelect'
import { apiRequest } from '../lib/auth'

const categoryOptions = [
  { value: 'Buy', label: 'Buy (Sale)' },
  { value: 'Rent', label: 'Rent / Lease' },
  { value: 'Villa', label: 'Villa' },
  { value: 'Commercial', label: 'Commercial' },
]

const furnishingOptions = [
  { value: 'Semi-Furnished', label: 'Semi-Furnished' },
  { value: 'Fully Furnished', label: 'Fully Furnished' },
  { value: 'Unfurnished', label: 'Unfurnished' },
  { value: 'Plug & Play', label: 'Plug & Play' },
]

const capturePresets = [
  {
    id: 'full_tour',
    label: 'Full 3D Tour',
    desc: 'Exterior facade + interior rooms for a complete walkable 3D model.',
  },
  {
    id: 'exterior_orbit',
    label: 'Exterior 360° Orbit',
    desc: '4-corner orbit around the building, driveway, and entrance.',
  },
  {
    id: 'interior_walkthrough',
    label: 'Interior Walkthrough',
    desc: 'Wide corner shots of living area, bedrooms, and kitchen.',
  },
]

const captureAngles = [
  {
    id: 'front',
    label: 'Front Elevation',
    guide: 'Straight-on facade shot in even daylight. Keep full building in frame.',
    required: true,
  },
  {
    id: 'left_45',
    label: 'Left 45° Corner',
    guide: 'Step 45° left with ~60% overlap of the front wall for 3D depth.',
    required: true,
  },
  {
    id: 'right_45',
    label: 'Right 45° Corner',
    guide: 'Step 45° right with ~60% overlap of the front wall.',
    required: true,
  },
  {
    id: 'living_room',
    label: 'Living / Main Hall',
    guide: 'Stand in a corner at chest height to capture two walls + floor.',
    required: true,
  },
  {
    id: 'bedroom',
    label: 'Bedroom / Suite',
    guide: 'Wide diagonal corner view with curtains open for natural light.',
    required: false,
  },
  {
    id: 'kitchen_rear',
    label: 'Kitchen / Rear View',
    guide: 'Full counter or rear elevation shot to close the 3D loop.',
    required: false,
  },
]

const amenityChoices = [
  'Covered Parking',
  '24x7 Security',
  'Power Backup',
  'Clubhouse & Pool',
  'Gym Access',
  'Near Metro',
  'Pet Friendly',
  'EV Charging',
]

function parseNumericPrice(priceLabel) {
  const raw = priceLabel.toLowerCase().replace(/,/g, '').trim()
  const match = raw.match(/([0-9]+(?:\.[0-9]+)?)/)
  if (!match) return 0
  const num = Number(match[1])
  if (raw.includes('cr')) return Math.round(num * 10000000)
  if (raw.includes('lakh') || raw.includes('lac') || /\bl\b/.test(raw)) return Math.round(num * 100000)
  return Math.round(num)
}

function compressImage(file, maxWidth = 480) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onerror = () => reject(new Error('Could not read image file.'))
    reader.onload = () => {
      const img = new Image()
      img.onerror = () => reject(new Error('Invalid image file.'))
      img.onload = () => {
        const scale = Math.min(1, maxWidth / img.width)
        const canvas = document.createElement('canvas')
        canvas.width = Math.round(img.width * scale)
        canvas.height = Math.round(img.height * scale)
        const ctx = canvas.getContext('2d')
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
        resolve(canvas.toDataURL('image/jpeg', 0.72))
      }
      img.src = String(reader.result)
    }
    reader.readAsDataURL(file)
  })
}

export default function PostProperty({ session, onPropertyCreated, onNavigateLogin, onNavigateProperties }) {
  const [title, setTitle] = useState('')
  const [category, setCategory] = useState('Buy')
  const [city, setCity] = useState('')
  const [location, setLocation] = useState('')
  const [priceLabel, setPriceLabel] = useState('')
  const [beds, setBeds] = useState('')
  const [area, setArea] = useState('')
  const [furnishing, setFurnishing] = useState('Semi-Furnished')
  const [highlights, setHighlights] = useState(['Covered Parking', '24x7 Security'])
  const [description, setDescription] = useState('')

  const [capturePreset, setCapturePreset] = useState('full_tour')
  const [photosByAngle, setPhotosByAngle] = useState({})
  const [activePreviewIndex, setActivePreviewIndex] = useState(0)

  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  const [createdProperty, setCreatedProperty] = useState(null)

  const capturedEntries = captureAngles
    .map((angle) => ({ ...angle, dataUrl: photosByAngle[angle.id] }))
    .filter((item) => Boolean(item.dataUrl))

  const capturedCount = capturedEntries.length
  const readinessPct = Math.min(100, Math.round((capturedCount / captureAngles.length) * 100))
  const canGenerate3D = capturedCount >= 4

  function toggleAmenity(label) {
    setHighlights((prev) =>
      prev.includes(label) ? prev.filter((item) => item !== label) : [...prev, label]
    )
  }

  async function handleAngleUpload(angleId, file) {
    if (!file) return
    setError('')
    try {
      const dataUrl = await compressImage(file)
      setPhotosByAngle((prev) => ({ ...prev, [angleId]: dataUrl }))
    } catch (err) {
      setError(err.message || 'Could not process selected photo.')
    }
  }

  function removeAnglePhoto(angleId) {
    setPhotosByAngle((prev) => {
      const next = { ...prev }
      delete next[angleId]
      return next
    })
    setActivePreviewIndex(0)
  }

  async function handleSubmit(event) {
    event.preventDefault()
    if (!session?.token) {
      onNavigateLogin()
      return
    }
    if (!canGenerate3D) {
      setError('Capture or upload at least 4 overlapping angle photos to build your 3D property model.')
      return
    }
    if (pending) return
    setPending(true)
    setError('')
    setCreatedProperty(null)

    try {
      const fullLocation = location.toLowerCase().includes(city.toLowerCase())
        ? location.trim()
        : `${location.trim()}, ${city.trim()}`

      const data = await apiRequest('/api/properties', {
        method: 'POST',
        token: session.token,
        body: {
          title,
          category,
          city,
          location: fullLocation,
          priceLabel,
          priceValue: parseNumericPrice(priceLabel),
          beds,
          area,
          furnishing,
          highlights,
          description,
          model3d: {
            enabled: true,
            capturePreset,
            angles: capturedEntries.map((item) => item.id),
            previewPhotos: capturedEntries.map((item) => item.dataUrl),
          },
        },
      })

      onPropertyCreated?.(data.property)
      setCreatedProperty(data.property)
      setTitle('')
      setCity('')
      setLocation('')
      setPriceLabel('')
      setBeds('')
      setArea('')
      setDescription('')
      setPhotosByAngle({})
    } catch (err) {
      setError(err.message || 'Could not publish property. Please try again.')
    } finally {
      setPending(false)
    }
  }

  const activePreview = capturedEntries[activePreviewIndex] || capturedEntries[0] || null

  return (
    <main className="min-h-dvh bg-linear-to-b from-sky-100 via-sky-50 to-white px-[5%] pt-28 pb-20 text-ink sm:pt-36">
      <title>Post Property &amp; 3D Studio | LANDHUB</title>
      <div className="mx-auto max-w-6xl">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full bg-ink px-3.5 py-1 text-xs font-semibold text-white">
              AI 3D Property Studio • Free
            </span>
            <h1 className="mt-3 text-[clamp(2.2rem,5vw,4rem)] leading-none font-semibold tracking-[-.05em]">
              Post Property with 3D Model
            </h1>
            <p className="mt-2.5 max-w-2xl text-sm leading-relaxed text-ink/75 sm:text-base">
              Unlike ordinary listings, LandHub turns your guided multi-angle photos into an interactive 3D property tour.
            </p>
          </div>
          <a
            href="/properties"
            className="rounded-full border border-ink/20 bg-white px-4 py-2 text-xs font-semibold text-ink transition hover:bg-ink hover:text-white"
          >
            ← Back to Properties
          </a>
        </div>

        {!session?.user ? (
          <div className="mt-8 rounded-3xl border border-white bg-white p-8 text-center shadow-xl shadow-sky-950/5">
            <h2 className="text-xl font-bold">Sign in to post your property &amp; 3D tour</h2>
            <p className="mt-2 text-sm text-ink/70">
              Log in with your email or Google account to upload 3D angle photos and publish for free.
            </p>
            <button
              type="button"
              onClick={onNavigateLogin}
              className="mt-5 cursor-pointer rounded-full bg-ink px-6 py-3 text-sm font-semibold text-white hover:bg-sky-900"
            >
              Sign in to Continue
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-8 grid items-start gap-6 lg:grid-cols-[1.15fr_0.85fr]">
            {/* Left: Guided 3D Photo Capture */}
            <section className="space-y-6 rounded-3xl border border-white bg-white p-6 shadow-xl shadow-sky-950/5 sm:p-8">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-xl font-bold tracking-tight">1. Capture Photos for 3D Model</h2>
                  <p className="mt-1 text-xs text-ink/65">
                    Upload at least 4 overlapping angles (60% overlap, bright light, no motion blur).
                  </p>
                </div>
                <span
                  className={`rounded-full px-3 py-1 text-xs font-semibold ${
                    canGenerate3D ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                  }`}
                >
                  {capturedCount} / {captureAngles.length} Angles
                </span>
              </div>

              {/* 3D Readiness Progress */}
              <div className="rounded-2xl bg-sky-50/75 p-4">
                <div className="flex items-center justify-between text-xs font-semibold">
                  <span>3D Reconstruction Readiness</span>
                  <span>{readinessPct}%</span>
                </div>
                <div className="mt-2 h-2 overflow-hidden rounded-full bg-sky-200/70">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      canGenerate3D ? 'bg-emerald-600' : 'bg-[#1d6ef5]'
                    }`}
                    style={{ width: `${readinessPct}%` }}
                  />
                </div>
                <p className="mt-2 text-xs text-ink/65">
                  {canGenerate3D
                    ? 'Ready! Your photos have enough overlap to queue a 3D mesh & tour.'
                    : `Add ${4 - capturedCount} more angle${4 - capturedCount === 1 ? '' : 's'} to unlock 3D model generation.`}
                </p>
              </div>

              {/* 3D Capture Mode */}
              <div>
                <p className="text-xs font-semibold tracking-wider uppercase text-ink/60">3D Capture Mode</p>
                <div className="mt-2.5 grid gap-2.5 sm:grid-cols-3">
                  {capturePresets.map((preset) => {
                    const active = capturePreset === preset.id
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => setCapturePreset(preset.id)}
                        className={`cursor-pointer rounded-2xl border p-3 text-left transition ${
                          active
                            ? 'border-ink bg-ink text-white shadow-sm'
                            : 'border-ink/15 bg-white text-ink hover:border-ink/35'
                        }`}
                      >
                        <p className="text-xs font-bold">{preset.label}</p>
                        <p className={`mt-1 text-[11px] leading-snug ${active ? 'text-white/75' : 'text-ink/60'}`}>
                          {preset.desc}
                        </p>
                      </button>
                    )
                  })}
                </div>
              </div>

              {/* Guided Angle Photo Slots */}
              <div className="grid gap-3.5 sm:grid-cols-2">
                {captureAngles.map((angle, index) => {
                  const preview = photosByAngle[angle.id]
                  return (
                    <div
                      key={angle.id}
                      className={`relative flex flex-col justify-between overflow-hidden rounded-2xl border p-3.5 transition ${
                        preview ? 'border-emerald-300 bg-emerald-50/30' : 'border-dashed border-ink/20 bg-slate-50/60'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-xs font-bold">
                            0{index + 1}. {angle.label}
                          </p>
                          <p className="mt-1 text-[11px] leading-relaxed text-ink/65">{angle.guide}</p>
                        </div>
                        {angle.required && !preview && (
                          <span className="shrink-0 rounded-full bg-sky-100 px-2 py-0.5 text-[10px] font-semibold text-sky-900">
                            Required
                          </span>
                        )}
                      </div>

                      {preview ? (
                        <div className="mt-3">
                          <img
                            src={preview}
                            alt={angle.label}
                            className="h-28 w-full rounded-xl object-cover"
                          />
                          <div className="mt-2 flex items-center justify-between gap-2">
                            <label className="cursor-pointer text-xs font-semibold text-sky-800 hover:underline">
                              Retake
                              <input
                                type="file"
                                accept="image/*"
                                capture="environment"
                                className="sr-only"
                                onChange={(e) => handleAngleUpload(angle.id, e.target.files?.[0])}
                              />
                            </label>
                            <button
                              type="button"
                              onClick={() => removeAnglePhoto(angle.id)}
                              className="cursor-pointer text-xs font-semibold text-red-700 hover:underline"
                            >
                              Remove
                            </button>
                          </div>
                        </div>
                      ) : (
                        <label className="mt-3 flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-ink/15 bg-white px-3 py-2.5 text-xs font-semibold text-ink transition hover:bg-sky-50">
                          <svg viewBox="0 0 24 24" className="size-4 fill-none stroke-current" strokeWidth="2" aria-hidden="true">
                            <path d="M4 7h3l2-2h6l2 2h3a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2Z" />
                            <circle cx="12" cy="13" r="3.5" />
                          </svg>
                          Capture / Upload
                          <input
                            type="file"
                            accept="image/*"
                            capture="environment"
                            className="sr-only"
                            onChange={(e) => handleAngleUpload(angle.id, e.target.files?.[0])}
                          />
                        </label>
                      )}
                    </div>
                  )
                })}
              </div>

              {/* 3D Orbit Preview Box */}
              <div className="overflow-hidden rounded-2xl border border-ink/10 bg-[#0b1017] p-4 text-white">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-sky-300">3D Orbit Preview</span>
                  <span className="text-[11px] text-white/60">
                    {capturedCount > 0 ? `${capturedCount} angle${capturedCount === 1 ? '' : 's'} loaded` : 'Waiting for photos'}
                  </span>
                </div>
                {activePreview ? (
                  <div className="mt-3 space-y-3">
                    <img
                      src={activePreview.dataUrl}
                      alt={activePreview.label}
                      className="h-44 w-full rounded-xl object-cover"
                    />
                    <div className="flex flex-wrap gap-1.5">
                      {capturedEntries.map((entry, idx) => (
                        <button
                          key={entry.id}
                          type="button"
                          onClick={() => setActivePreviewIndex(idx)}
                          className={`cursor-pointer rounded-full px-3 py-1 text-[11px] font-medium transition ${
                            idx === activePreviewIndex
                              ? 'bg-white text-ink'
                              : 'bg-white/10 text-white/80 hover:bg-white/20'
                          }`}
                        >
                          {entry.label}
                        </button>
                      ))}
                    </div>
                  </div>
                ) : (
                  <p className="mt-3 text-xs text-white/60">
                    Capture at least 4 angles above to preview your 3D orbit frames before publishing.
                  </p>
                )}
              </div>
            </section>

            {/* Right: Property Details Form */}
            <section className="space-y-5 rounded-3xl border border-white bg-white p-6 shadow-xl shadow-sky-950/5 sm:p-8">
              <h2 className="text-xl font-bold tracking-tight">2. Property Details</h2>

              {createdProperty && (
                <div className="space-y-2 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
                  <p>
                    <strong>{createdProperty.title}</strong> is published and its 3D model ({createdProperty.model3d?.photoCount} angles) is queued!
                  </p>
                  <button
                    type="button"
                    onClick={onNavigateProperties}
                    className="cursor-pointer rounded-full bg-emerald-800 px-4 py-1.5 text-xs font-semibold text-white hover:bg-emerald-900"
                  >
                    View on Properties Page →
                  </button>
                </div>
              )}

              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block text-sm font-medium sm:col-span-2">
                  Property Title
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g. 3 BHK Sea-Facing Residence"
                    maxLength={120}
                    required
                    className="mt-2 block w-full rounded-xl border border-ink/20 bg-white px-4 py-3 text-sm focus:outline-2 focus:outline-sky-700"
                  />
                </label>

                <div className="block text-sm font-medium">
                  <span>Listing Type</span>
                  <ModernSelect
                    value={category}
                    onChange={setCategory}
                    options={categoryOptions}
                    ariaLabel="Listing Type"
                    className="mt-2"
                    buttonClassName="rounded-xl"
                  />
                </div>

                <div className="block text-sm font-medium">
                  <span>Furnishing</span>
                  <ModernSelect
                    value={furnishing}
                    onChange={setFurnishing}
                    options={furnishingOptions}
                    ariaLabel="Furnishing"
                    className="mt-2"
                    buttonClassName="rounded-xl"
                  />
                </div>

                <label className="block text-sm font-medium">
                  City
                  <input
                    type="text"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="e.g. Mumbai"
                    maxLength={60}
                    required
                    className="mt-2 block w-full rounded-xl border border-ink/20 bg-white px-4 py-3 text-sm focus:outline-2 focus:outline-sky-700"
                  />
                </label>

                <label className="block text-sm font-medium">
                  Locality
                  <input
                    type="text"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="e.g. Bandra West"
                    maxLength={140}
                    required
                    className="mt-2 block w-full rounded-xl border border-ink/20 bg-white px-4 py-3 text-sm focus:outline-2 focus:outline-sky-700"
                  />
                </label>

                <label className="block text-sm font-medium">
                  Price
                  <input
                    type="text"
                    value={priceLabel}
                    onChange={(e) => setPriceLabel(e.target.value)}
                    placeholder="e.g. ₹2.40 Cr or ₹45,000 / mo"
                    maxLength={40}
                    required
                    className="mt-2 block w-full rounded-xl border border-ink/20 bg-white px-4 py-3 text-sm focus:outline-2 focus:outline-sky-700"
                  />
                </label>

                <label className="block text-sm font-medium">
                  Configuration
                  <input
                    type="text"
                    value={beds}
                    onChange={(e) => setBeds(e.target.value)}
                    placeholder="e.g. 3 BHK"
                    maxLength={30}
                    required
                    className="mt-2 block w-full rounded-xl border border-ink/20 bg-white px-4 py-3 text-sm focus:outline-2 focus:outline-sky-700"
                  />
                </label>

                <label className="block text-sm font-medium sm:col-span-2">
                  Carpet / Built-up Area
                  <input
                    type="text"
                    value={area}
                    onChange={(e) => setArea(e.target.value)}
                    placeholder="e.g. 1,450 sq.ft"
                    maxLength={30}
                    required
                    className="mt-2 block w-full rounded-xl border border-ink/20 bg-white px-4 py-3 text-sm focus:outline-2 focus:outline-sky-700"
                  />
                </label>
              </div>

              <div>
                <p className="text-sm font-medium">Amenities</p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {amenityChoices.map((label) => {
                    const active = highlights.includes(label)
                    return (
                      <button
                        key={label}
                        type="button"
                        onClick={() => toggleAmenity(label)}
                        className={`cursor-pointer rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                          active
                            ? 'bg-ink text-white'
                            : 'bg-sky-50 text-ink/75 hover:bg-sky-100 hover:text-ink'
                        }`}
                      >
                        {active ? '✓ ' : '+ '}
                        {label}
                      </button>
                    )
                  })}
                </div>
              </div>

              <label className="block text-sm font-medium">
                Description
                <textarea
                  rows={4}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe natural light, floor, facing, and nearby landmarks..."
                  maxLength={2000}
                  required
                  className="mt-2 block w-full rounded-xl border border-ink/20 bg-white px-4 py-3 text-sm focus:outline-2 focus:outline-sky-700"
                />
              </label>

              {error && (
                <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-xs font-medium text-red-700">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={pending}
                className="w-full cursor-pointer rounded-full bg-[#1d6ef5] px-6 py-3.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:opacity-60"
              >
                {pending ? 'Publishing & Queuing 3D Model...' : 'Publish Property + Generate 3D Model'}
              </button>
            </section>
          </form>
        )}
      </div>
    </main>
  )
}
