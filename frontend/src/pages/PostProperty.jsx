import { useEffect, useRef, useState } from 'react'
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

function compressDataUrl(source, maxWidth = 1200) {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onerror = () => reject(new Error('Invalid image file.'))
    img.onload = () => {
      const scale = Math.min(1, maxWidth / img.width)
      const canvas = document.createElement('canvas')
      canvas.width = Math.round(img.width * scale)
      canvas.height = Math.round(img.height * scale)
      const ctx = canvas.getContext('2d')
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
      resolve(canvas.toDataURL('image/jpeg', 0.82))
    }
    img.src = source
  })
}

function fileToCompressedDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onerror = () => reject(new Error('Could not read image file.'))
    reader.onload = () => compressDataUrl(String(reader.result)).then(resolve, reject)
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

  // Unified gallery items: { id, url, source: 'upload' | 'scan', uploading: boolean }
  const [photos, setPhotos] = useState([])
  const [dragging, setDragging] = useState(false)

  // Live 3D Camera Scanner state
  const [scannerOpen, setScannerOpen] = useState(false)
  const [scannerError, setScannerError] = useState('')
  const [scannerReady, setScannerReady] = useState(false)
  const videoRef = useRef(null)
  const streamRef = useRef(null)

  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  const [createdProperty, setCreatedProperty] = useState(null)

  const uploadedUrls = photos.filter((p) => !p.uploading && p.url).map((p) => p.url)
  const scanCount = photos.filter((p) => p.source === 'scan').length
  const readinessPct = Math.min(100, Math.round((photos.length / 4) * 100))
  const isUploadingAny = photos.some((p) => p.uploading)

  useEffect(() => {
    if (!scannerOpen) {
      streamRef.current?.getTracks().forEach((t) => t.stop())
      streamRef.current = null
      return undefined
    }

    let cancelled = false
    if (!navigator.mediaDevices?.getUserMedia) {
      return undefined
    }

    navigator.mediaDevices
      .getUserMedia({ video: { facingMode: { ideal: 'environment' } }, audio: false })
      .then((stream) => {
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop())
          return
        }
        streamRef.current = stream
        if (videoRef.current) {
          videoRef.current.srcObject = stream
        }
        setScannerReady(true)
        setScannerError('')
      })
      .catch(() => {
        if (!cancelled) {
          setScannerReady(false)
          setScannerError('Camera access denied or unavailable. You can still use Capture from Device below.')
        }
      })

    return () => {
      cancelled = true
      streamRef.current?.getTracks().forEach((t) => t.stop())
      streamRef.current = null
      setScannerReady(false)
    }
  }, [scannerOpen])

  function toggleAmenity(label) {
    setHighlights((prev) =>
      prev.includes(label) ? prev.filter((item) => item !== label) : [...prev, label]
    )
  }

  async function addImageDataUrl(dataUrl, source = 'upload') {
    const tempId = `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`
    setPhotos((prev) => [...prev.slice(0, 11), { id: tempId, url: dataUrl, source, uploading: Boolean(session?.token) }])

    if (!session?.token) return
    try {
      const res = await apiRequest('/api/properties/upload-image', {
        method: 'POST',
        token: session.token,
        body: { image: dataUrl },
      })
      setPhotos((prev) =>
        prev.map((item) =>
          item.id === tempId ? { ...item, url: res.url || dataUrl, uploading: false } : item
        )
      )
    } catch (err) {
      setError(err.message || 'Could not upload image to Cloudinary.')
      setPhotos((prev) => prev.filter((item) => item.id !== tempId))
    }
  }

  async function handleFiles(fileList, source = 'upload') {
    const files = Array.from(fileList || []).filter((f) => f.type.startsWith('image/'))
    if (files.length === 0) return
    setError('')
    for (const file of files.slice(0, 12 - photos.length)) {
      try {
        const compressed = await fileToCompressedDataUrl(file)
        await addImageDataUrl(compressed, source)
      } catch (err) {
        setError(err.message || 'Could not process image.')
      }
    }
  }

  async function captureScannerFrame() {
    const video = videoRef.current
    if (!video || !video.videoWidth) return
    const canvas = document.createElement('canvas')
    const scale = Math.min(1, 1200 / video.videoWidth)
    canvas.width = Math.round(video.videoWidth * scale)
    canvas.height = Math.round(video.videoHeight * scale)
    canvas.getContext('2d').drawImage(video, 0, 0, canvas.width, canvas.height)
    const dataUrl = canvas.toDataURL('image/jpeg', 0.82)
    await addImageDataUrl(dataUrl, 'scan')
  }

  function removePhoto(id) {
    setPhotos((prev) => prev.filter((item) => item.id !== id))
  }

  async function handleSubmit(event) {
    event.preventDefault()
    if (!session?.token) {
      onNavigateLogin()
      return
    }
    if (isUploadingAny) {
      setError('Please wait for photos to finish uploading.')
      return
    }
    if (uploadedUrls.length === 0) {
      setError('Please upload at least 1 property photo or scan frames with the 3D camera.')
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
            capturePreset: scanCount > 0 ? 'full_tour' : 'exterior_orbit',
            angles: photos.map((p, i) => `${p.source}_${i + 1}`),
            previewPhotos: uploadedUrls,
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
      setPhotos([])
      setScannerOpen(false)
    } catch (err) {
      setError(err.message || 'Could not publish property. Please try again.')
    } finally {
      setPending(false)
    }
  }

  return (
    <main className="min-h-dvh bg-linear-to-b from-sky-100 via-sky-50 to-white px-[5%] pt-28 pb-20 text-ink sm:pt-36">
      <title>Post Property &amp; 3D Scanner | LANDHUB</title>
      <div className="mx-auto max-w-6xl">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full bg-ink px-3.5 py-1 text-xs font-semibold text-white">
              AI 3D Property Studio • Free
            </span>
            <h1 className="mt-3 text-[clamp(2.2rem,5vw,4rem)] leading-none font-semibold tracking-[-.05em]">
              Post Your Property
            </h1>
            <p className="mt-2.5 max-w-2xl text-sm leading-relaxed text-ink/75 sm:text-base">
              Upload your property photos in one place or use the live 3D camera scanner to generate a 3D model automatically.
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
            <h2 className="text-xl font-bold">Sign in to post your property</h2>
            <p className="mt-2 text-sm text-ink/70">
              Log in with your email or Google account to upload photos, scan in 3D, and publish for free.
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
          <form onSubmit={handleSubmit} className="mt-8 grid items-start gap-6 lg:grid-cols-[1.05fr_0.95fr]">
            {/* Left Column: Unified Photo Box + 3D Camera Scanner */}
            <section className="space-y-5">
              {/* 1. Single Unified Image Upload Box */}
              <div className="rounded-3xl border border-white bg-white p-6 shadow-xl shadow-sky-950/5 sm:p-7">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-xl font-bold tracking-tight">Property Photos</h2>
                    <p className="mt-0.5 text-xs text-ink/65">
                      Upload multiple photos at once — all selected images appear here.
                    </p>
                  </div>
                  <span className="rounded-full bg-sky-50 px-3 py-1 text-xs font-semibold text-sky-900">
                    {photos.length} / 12 Photos
                  </span>
                </div>

                {/* Single Dropzone / Upload Box */}
                <label
                  onDragOver={(e) => {
                    e.preventDefault()
                    setDragging(true)
                  }}
                  onDragLeave={() => setDragging(false)}
                  onDrop={(e) => {
                    e.preventDefault()
                    setDragging(false)
                    handleFiles(e.dataTransfer.files, 'upload')
                  }}
                  className={`mt-4 flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-8 text-center transition ${
                    dragging
                      ? 'border-[#1d6ef5] bg-sky-50'
                      : 'border-ink/20 bg-slate-50/70 hover:border-sky-600/60 hover:bg-sky-50/50'
                  }`}
                >
                  <span className="flex size-12 items-center justify-center rounded-2xl bg-white text-ink shadow-xs">
                    <svg viewBox="0 0 24 24" className="size-6 fill-none stroke-current" strokeWidth="1.8" aria-hidden="true">
                      <path d="M12 16V4m0 0-4 4m4-4 4 4" strokeLinecap="round" strokeLinejoin="round" />
                      <path d="M4 15v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3" strokeLinecap="round" />
                    </svg>
                  </span>
                  <p className="mt-3 text-sm font-semibold text-ink">
                    Click to upload photos or drag &amp; drop here
                  </p>
                  <p className="mt-1 text-xs text-ink/60">
                    Supports JPG, PNG, WebP • Automatically saved to Cloudinary
                  </p>
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    className="sr-only"
                    onChange={(e) => {
                      handleFiles(e.target.files, 'upload')
                      e.target.value = ''
                    }}
                  />
                </label>

                {/* Unified Gallery Preview Inside the Same Box */}
                {photos.length > 0 && (
                  <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
                    {photos.map((photo, idx) => (
                      <div
                        key={photo.id}
                        className="group relative overflow-hidden rounded-2xl border border-ink/10 bg-slate-100"
                      >
                        <img
                          src={photo.url}
                          alt={`Property view ${idx + 1}`}
                          className={`h-28 w-full object-cover transition ${photo.uploading ? 'opacity-50' : ''}`}
                        />
                        {idx === 0 && (
                          <span className="absolute top-2 left-2 rounded-full bg-ink/85 px-2 py-0.5 text-[10px] font-semibold text-white">
                            Cover
                          </span>
                        )}
                        {photo.source === 'scan' && (
                          <span className="absolute bottom-2 left-2 rounded-full bg-[#1d6ef5]/90 px-2 py-0.5 text-[10px] font-semibold text-white">
                            3D Scan
                          </span>
                        )}
                        {photo.uploading ? (
                          <span className="absolute inset-0 flex items-center justify-center text-xs font-semibold text-ink">
                            Uploading...
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => removePhoto(photo.id)}
                            aria-label="Remove photo"
                            className="absolute top-2 right-2 flex size-6 cursor-pointer items-center justify-center rounded-full bg-black/70 text-xs text-white opacity-90 transition hover:bg-red-600"
                          >
                            ✕
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* 2. Dedicated 3D Camera Scanner Option */}
              <div className="rounded-3xl border border-ink/10 bg-[#0b1017] p-6 text-white shadow-xl shadow-sky-950/15 sm:p-7">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="inline-block size-2 rounded-full bg-sky-400" />
                      <h2 className="text-lg font-bold">3D Camera Scanner</h2>
                    </div>
                    <p className="mt-1 text-xs text-white/70">
                      Walk around your property and capture overlapping frames to build a 3D model.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setScannerOpen((prev) => !prev)}
                    className={`cursor-pointer rounded-full px-4 py-2 text-xs font-semibold transition ${
                      scannerOpen
                        ? 'bg-white/15 text-white hover:bg-white/25'
                        : 'bg-[#1d6ef5] text-white hover:bg-blue-600'
                    }`}
                  >
                    {scannerOpen ? 'Close Camera' : 'Open 3D Camera'}
                  </button>
                </div>

                {/* 3D Readiness Bar */}
                <div className="mt-4 rounded-2xl bg-white/6 p-3.5">
                  <div className="flex items-center justify-between text-xs font-medium text-white/85">
                    <span>3D Model Readiness (4+ photos recommended)</span>
                    <span>{readinessPct}%</span>
                  </div>
                  <div className="mt-2 h-2 overflow-hidden rounded-full bg-white/15">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        photos.length >= 4 ? 'bg-emerald-400' : 'bg-sky-400'
                      }`}
                      style={{ width: `${readinessPct}%` }}
                    />
                  </div>
                </div>

                {scannerOpen && (
                  <div className="mt-4 space-y-3">
                    {scannerReady ? (
                      <div className="relative overflow-hidden rounded-2xl border border-white/15 bg-black">
                        <video
                          ref={videoRef}
                          autoPlay
                          playsInline
                          muted
                          className="h-60 w-full object-cover"
                        />
                        {/* 3D Scan Target Overlay */}
                        <div className="pointer-events-none absolute inset-4 rounded-xl border border-dashed border-sky-400/70" />
                        <span className="pointer-events-none absolute top-3 left-3 rounded-full bg-black/65 px-2.5 py-1 text-[11px] font-medium text-sky-300">
                          3D Scan Active • {scanCount} captured
                        </span>
                      </div>
                    ) : (
                      <div className="rounded-2xl border border-white/15 bg-white/5 p-4 text-xs text-white/75">
                        {scannerError || 'Initializing camera...'}
                      </div>
                    )}

                    <div className="flex flex-wrap items-center gap-2.5">
                      {scannerReady && (
                        <button
                          type="button"
                          onClick={captureScannerFrame}
                          className="flex-1 cursor-pointer rounded-full bg-white px-5 py-2.5 text-xs font-bold text-ink transition hover:bg-sky-100"
                        >
                          Capture 3D Scan Frame
                        </button>
                      )}
                      <label className="cursor-pointer rounded-full border border-white/25 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-white/10">
                        Use Phone Camera
                        <input
                          type="file"
                          accept="image/*"
                          capture="environment"
                          className="sr-only"
                          onChange={(e) => {
                            handleFiles(e.target.files, 'scan')
                            e.target.value = ''
                          }}
                        />
                      </label>
                    </div>
                  </div>
                )}
              </div>
            </section>

            {/* Right Column: Property Details Form */}
            <section className="space-y-5 rounded-3xl border border-white bg-white p-6 shadow-xl shadow-sky-950/5 sm:p-8">
              <h2 className="text-xl font-bold tracking-tight">Property Details</h2>

              {createdProperty && (
                <div className="space-y-2 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
                  <p>
                    <strong>{createdProperty.title}</strong> is published with {createdProperty.model3d?.photoCount} photo(s)!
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
                  Property Name / Title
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
                disabled={pending || isUploadingAny}
                className="w-full cursor-pointer rounded-full bg-[#1d6ef5] px-6 py-3.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:opacity-60"
              >
                {pending
                  ? 'Publishing Property...'
                  : isUploadingAny
                    ? 'Uploading Photos...'
                    : 'Publish Property FREE'}
              </button>
            </section>
          </form>
        )}
      </div>
    </main>
  )
}
