import { useEffect, useRef, useState } from 'react'
import heroHouse from '../assets/images/HeroSectionAssets/Modern_Luxury_Residence_with_Lush_Gardens.png'
import MapLocationPickerModal from '../components/MapLocationPickerModal'
import ModernSelect from '../components/ModernSelect'
import { formatAreaSqFt, formatIndianPrice, parseNumericPrice } from '../data/properties'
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
  { label: 'Covered Parking', icon: 'P' },
  { label: '24x7 Security', icon: 'shield' },
  { label: 'Power Backup', icon: 'bolt' },
  { label: 'Clubhouse & Pool', icon: 'pool' },
  { label: 'Gym Access', icon: 'gym' },
  { label: 'Near Metro', icon: 'metro' },
  { label: 'Pet Friendly', icon: 'pet' },
  { label: 'EV Charging', icon: 'ev' },
]

function AmenityIcon({ type }) {
  const cls = 'size-3.5 shrink-0 fill-none stroke-current'
  switch (type) {
    case 'P':
      return (
        <svg viewBox="0 0 24 24" className={cls} strokeWidth="2" aria-hidden="true">
          <rect x="4" y="4" width="16" height="16" rx="3" />
          <path d="M10 16V8h3a2.5 2.5 0 0 1 0 5h-3" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      )
    case 'shield':
      return (
        <svg viewBox="0 0 24 24" className={cls} strokeWidth="2" aria-hidden="true">
          <path d="M12 3 5 6v6c0 4.5 3 7.8 7 9 4-1.2 7-4.5 7-9V6l-7-3Z" strokeLinejoin="round" />
          <path d="m9.5 12 1.8 1.8L15 10" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      )
    case 'bolt':
      return (
        <svg viewBox="0 0 24 24" className={cls} strokeWidth="2" aria-hidden="true">
          <path d="M13 2 4 14h7l-1 8 9-12h-7l1-8Z" strokeLinejoin="round" />
        </svg>
      )
    case 'pool':
      return (
        <svg viewBox="0 0 24 24" className={cls} strokeWidth="2" aria-hidden="true">
          <path d="M3 15c2 1.5 4 1.5 6 0s4-1.5 6 0 4 1.5 6 0M3 19c2 1.5 4 1.5 6 0s4-1.5 6 0 4 1.5 6 0" strokeLinecap="round" />
        </svg>
      )
    case 'gym':
      return (
        <svg viewBox="0 0 24 24" className={cls} strokeWidth="2" aria-hidden="true">
          <path d="M6 8v8M18 8v8M4 10v4M20 10v4M6 12h12" strokeLinecap="round" />
        </svg>
      )
    case 'metro':
      return (
        <svg viewBox="0 0 24 24" className={cls} strokeWidth="2" aria-hidden="true">
          <rect x="6" y="4" width="12" height="14" rx="3" />
          <path d="M6 11h12M9 18l-2 3M15 18l2 3" strokeLinecap="round" />
        </svg>
      )
    case 'pet':
      return (
        <svg viewBox="0 0 24 24" className={cls} strokeWidth="2" aria-hidden="true">
          <circle cx="8" cy="9" r="1.5" />
          <circle cx="16" cy="9" r="1.5" />
          <circle cx="12" cy="7" r="1.5" />
          <path d="M8.5 16.5c0-2 1.6-3.5 3.5-3.5s3.5 1.5 3.5 3.5c0 1.2-.9 2-2 2h-3c-1.1 0-2-.8-2-2Z" />
        </svg>
      )
    default:
      return (
        <svg viewBox="0 0 24 24" className={cls} strokeWidth="2" aria-hidden="true">
          <path d="M7 7v6a5 5 0 0 0 10 0V7M9 4v3M15 4v3M12 18v3" strokeLinecap="round" />
        </svg>
      )
  }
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
      const webp = canvas.toDataURL('image/webp', 0.8)
      resolve(webp.startsWith('data:image/webp') ? webp : canvas.toDataURL('image/jpeg', 0.8))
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
  const [coordinates, setCoordinates] = useState(null)
  const [mapPickerOpen, setMapPickerOpen] = useState(false)
  const [priceLabel, setPriceLabel] = useState('')
  const [beds, setBeds] = useState('')
  const [area, setArea] = useState('')
  const [furnishing, setFurnishing] = useState('Semi-Furnished')
  const [highlights, setHighlights] = useState(['Covered Parking', '24x7 Security'])
  const [description, setDescription] = useState('')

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

  const readinessPct = Math.min(100, Math.round((photos.length / 4) * 100))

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

  function addImageDataUrl(dataUrl, source = 'upload') {
    const tempId = `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`
    setPhotos((prev) => [...prev.slice(0, 11), { id: tempId, url: dataUrl, source }])
  }

  async function handleFiles(fileList, source = 'upload') {
    const files = Array.from(fileList || []).filter((f) => f.type.startsWith('image/'))
    if (files.length === 0) return
    setError('')
    for (const file of files.slice(0, 12 - photos.length)) {
      try {
        const compressed = await fileToCompressedDataUrl(file)
        addImageDataUrl(compressed, source)
      } catch (err) {
        setError(err.message || 'Could not process image.')
      }
    }
  }

  function captureScannerFrame() {
    const video = videoRef.current
    if (!video || !video.videoWidth) return
    const canvas = document.createElement('canvas')
    const scale = Math.min(1, 1200 / video.videoWidth)
    canvas.width = Math.round(video.videoWidth * scale)
    canvas.height = Math.round(video.videoHeight * scale)
    canvas.getContext('2d').drawImage(video, 0, 0, canvas.width, canvas.height)
    const webp = canvas.toDataURL('image/webp', 0.8)
    const dataUrl = webp.startsWith('data:image/webp') ? webp : canvas.toDataURL('image/jpeg', 0.8)
    addImageDataUrl(dataUrl, 'scan')
  }

  function removePhoto(id) {
    setPhotos((prev) => prev.filter((item) => item.id !== id))
  }

  const scanCount = photos.filter((p) => p.source === 'scan').length

  async function handleSubmit(event) {
    event.preventDefault()
    if (!session?.user) {
      onNavigateLogin()
      return
    }
    if (photos.length === 0) {
      setError('Please add at least 1 property photo or scan frames with the 3D camera.')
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

      const formattedPrice = formatIndianPrice(priceLabel, category) || priceLabel.trim()
      const formattedArea = formatAreaSqFt(area) || area.trim()
      const data = await apiRequest('/api/properties', {
        method: 'POST',
        token: session.token,
        body: {
          title,
          category,
          city,
          location: fullLocation,
          priceLabel: formattedPrice,
          priceValue: parseNumericPrice(priceLabel),
          beds,
          area: formattedArea,
          furnishing,
          highlights,
          description,
          ...(coordinates ? { coordinates } : {}),
          model3d: {
            enabled: true,
            capturePreset: scanCount > 0 ? 'full_tour' : 'exterior_orbit',
            angles: photos.map((p, i) => `${p.source}_${i + 1}`),
            previewPhotos: photos.map((p) => p.url),
          },
        },
      })

      onPropertyCreated?.(data.property)
      setCreatedProperty(data.property)
      setTitle('')
      setCity('')
      setLocation('')
      setCoordinates(null)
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
    <main className="min-h-dvh bg-linear-to-b from-[#edf4fc] via-[#f6fafe] to-white px-[5%] pt-28 pb-20 text-ink sm:pt-32">
      <title>Post Your Property | LANDHUB</title>
      <div className="mx-auto max-w-6xl">
        {/* Hero Header */}
        <div className="relative overflow-hidden rounded-3xl px-1 py-2 sm:py-4">
          <div className="grid items-center gap-6 lg:grid-cols-[1.15fr_0.85fr]">
            <div className="relative z-10">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-sky-200/80 bg-white px-3.5 py-1.5 text-xs font-semibold text-[#1d6ef5] shadow-xs">
                <svg viewBox="0 0 24 24" className="size-3.5 fill-current" aria-hidden="true">
                  <path d="M12 2 14.3 8.2 20.5 10.5 14.3 12.8 12 19 9.7 12.8 3.5 10.5 9.7 8.2 12 2Z" />
                </svg>
                AI 3D Property Studio
              </span>
              <h1 className="mt-4 text-[clamp(2.2rem,4.6vw,3.6rem)] leading-[1.05] font-bold tracking-[-.04em] text-slate-900">
                Post Your <span className="text-[#1d6ef5]">Property</span>
              </h1>
              <p className="mt-3 max-w-xl text-sm leading-relaxed text-slate-600 sm:text-base">
                List your property with photos or scan it in 3D to create a realistic model and get more buyers.
              </p>
            </div>

            <div className="relative hidden justify-end lg:flex">
              <div className="relative h-44 w-full max-w-md overflow-hidden rounded-3xl bg-linear-to-r from-[#edf4fc] via-white/70 to-sky-100/70">
                <img
                  src={heroHouse}
                  alt="3D Property Preview"
                  className="h-full w-full object-cover object-center opacity-90 mask-[linear-gradient(to_right,transparent_0%,black_28%,black_90%,transparent_100%)]"
                />
                <div className="absolute top-6 left-10 flex items-center gap-2 rounded-2xl border border-white bg-white/95 px-3.5 py-2 text-xs font-bold text-slate-800 shadow-lg shadow-sky-950/10 backdrop-blur-xs">
                  <span className="flex size-6 items-center justify-center rounded-lg bg-sky-50 text-[#1d6ef5]">
                    <svg viewBox="0 0 24 24" className="size-4 fill-none stroke-current" strokeWidth="1.9" aria-hidden="true">
                      <path d="M12 3 4 7.5v9L12 21l8-4.5v-9L12 3Z" strokeLinejoin="round" />
                      <path d="M12 12 4 7.5M12 12l8-4.5M12 12v9" strokeLinejoin="round" />
                    </svg>
                  </span>
                  3D Model
                </div>
              </div>
            </div>
          </div>
        </div>

        {!session?.user ? (
          <div className="mt-6 rounded-3xl border border-slate-200/70 bg-white p-8 text-center shadow-xl shadow-sky-950/5">
            <h2 className="text-xl font-bold">Sign in to post your property</h2>
            <p className="mt-2 text-sm text-ink/70">
              Log in with your email or Google account to upload photos, scan in 3D, and publish for free.
            </p>
            <button
              type="button"
              onClick={onNavigateLogin}
              className="mt-5 cursor-pointer rounded-full bg-[#1d6ef5] px-6 py-3 text-sm font-semibold text-white hover:bg-blue-700"
            >
              Sign in to Continue
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-5 grid items-start gap-6 lg:grid-cols-[1fr_1fr]">
            {/* Left Column: Property Photos + 3D Camera Scanner */}
            <section className="space-y-5">
              {/* 1. Property Photos Card */}
              <div className="rounded-3xl border border-slate-200/70 bg-white p-6 shadow-xl shadow-sky-950/5">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-[#1d6ef5]">
                      <svg viewBox="0 0 24 24" className="size-5 fill-none stroke-current" strokeWidth="1.9" aria-hidden="true">
                        <rect x="3" y="5" width="18" height="14" rx="2.5" />
                        <circle cx="8.5" cy="10" r="1.5" />
                        <path d="m21 15-4.5-4.5L9 18" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    </span>
                    <div>
                      <h2 className="text-base font-bold tracking-tight text-slate-900">Property Photos</h2>
                      <p className="mt-0.5 text-xs text-slate-500">
                        Upload multiple photos (interior, exterior, rooms, etc.)
                      </p>
                    </div>
                  </div>
                  <span className="shrink-0 rounded-full border border-sky-100 bg-sky-50 px-3 py-1 text-xs font-semibold text-[#1d6ef5]">
                    {photos.length} / 12 Photos
                  </span>
                </div>

                {/* Dropzone */}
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
                  className={`mt-4 flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-9 text-center transition ${
                    dragging
                      ? 'border-[#1d6ef5] bg-sky-50'
                      : 'border-sky-200 bg-[#f6fafe] hover:border-[#1d6ef5]/60 hover:bg-sky-50/70'
                  }`}
                >
                  <span className="flex size-12 items-center justify-center rounded-2xl bg-sky-100/80 text-[#1d6ef5]">
                    <svg viewBox="0 0 24 24" className="size-6 fill-none stroke-current" strokeWidth="1.9" aria-hidden="true">
                      <path d="M12 16V8m0 0-3 3m3-3 3 3" strokeLinecap="round" strokeLinejoin="round" />
                      <path d="M7 18a4 4 0 0 1-.6-7.95A5.5 5.5 0 0 1 17.2 8.7 4 4 0 0 1 17 18" strokeLinecap="round" />
                    </svg>
                  </span>
                  <p className="mt-3 text-sm font-semibold text-slate-800">
                    Drag &amp; drop photos here or click to upload
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    JPG, PNG, WEBP • Up to 12 photos • Compressed automatically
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

                {/* Preview Strip */}
                {photos.length > 0 && (
                  <div className="mt-4 grid grid-cols-3 gap-2.5 sm:grid-cols-4">
                    {photos.map((photo, idx) => (
                      <div
                        key={photo.id}
                        className="group relative overflow-hidden rounded-xl border border-slate-200 bg-slate-100"
                      >
                        <img
                          src={photo.url}
                          alt={`Property view ${idx + 1}`}
                          className="h-20 w-full object-cover"
                        />
                        {idx === 0 && (
                          <span className="absolute top-1.5 left-1.5 rounded-full bg-slate-900/80 px-2 py-0.5 text-[10px] font-semibold text-white">
                            Cover
                          </span>
                        )}
                        {photo.source === 'scan' && (
                          <span className="absolute bottom-1.5 left-1.5 rounded-full bg-[#1d6ef5]/90 px-2 py-0.5 text-[10px] font-semibold text-white">
                            3D Scan
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() => removePhoto(photo.id)}
                          aria-label="Remove photo"
                          className="absolute top-1.5 right-1.5 flex size-5 cursor-pointer items-center justify-center rounded-full bg-black/70 text-[10px] text-white transition hover:bg-red-600"
                        >
                          ✕
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* 2. 3D Camera Scanner Card (Clean White Theme) */}
              <div className="rounded-3xl border border-slate-200/70 bg-white p-6 shadow-xl shadow-sky-950/5">
                <div className="flex items-center justify-between gap-4">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start gap-3">
                      <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-[#1d6ef5]">
                        <svg viewBox="0 0 24 24" className="size-5 fill-none stroke-current" strokeWidth="1.9" aria-hidden="true">
                          <path d="M12 3 4 7.5v9L12 21l8-4.5v-9L12 3Z" strokeLinejoin="round" />
                          <path d="M12 12 4 7.5M12 12l8-4.5M12 12v9" strokeLinejoin="round" />
                        </svg>
                      </span>
                      <div>
                        <h2 className="text-base font-bold tracking-tight text-slate-900">3D Camera Scanner</h2>
                        <p className="mt-0.5 text-xs leading-relaxed text-slate-500">
                          Walk around your property and capture overlapping frames to build a 3D model.
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => setScannerOpen((prev) => !prev)}
                      className="mt-4 inline-flex cursor-pointer items-center gap-2 rounded-full bg-[#1d6ef5] px-5 py-2.5 text-xs font-semibold text-white shadow-sm shadow-blue-500/25 transition hover:bg-blue-700"
                    >
                      <svg viewBox="0 0 24 24" className="size-4 fill-none stroke-current" strokeWidth="2" aria-hidden="true">
                        <path d="M4 8a2 2 0 0 1 2-2h2l1.5-2h5L16 6h2a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8Z" />
                        <circle cx="12" cy="13" r="3.5" />
                      </svg>
                      {scannerOpen ? 'Close 3D Camera' : 'Open 3D Camera'}
                    </button>
                  </div>

                  {/* Subtle Phone 3D Scan Illustration */}
                  <div className="hidden shrink-0 sm:block" aria-hidden="true">
                    <div className="flex h-28 w-20 flex-col items-center justify-center rounded-2xl border-2 border-sky-200 bg-sky-50/70 p-2">
                      <div className="mb-1.5 h-1 w-6 rounded-full bg-sky-200" />
                      <div className="flex size-12 items-center justify-center rounded-xl border border-dashed border-[#1d6ef5]/50 bg-white text-[#1d6ef5]">
                        <svg viewBox="0 0 24 24" className="size-6 fill-none stroke-current" strokeWidth="1.7">
                          <path d="M12 3 5 7v10l7 4 7-4V7l-7-4Z" strokeLinejoin="round" />
                          <path d="M12 12 5 7M12 12l7-5M12 12v9" strokeLinejoin="round" />
                        </svg>
                      </div>
                    </div>
                  </div>
                </div>

                {/* 3D Model Readiness Progress */}
                <div className="mt-5 border-t border-slate-100 pt-4">
                  <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
                    <span>3D Model Readiness</span>
                    <span className={photos.length >= 4 ? 'text-emerald-600' : 'text-[#1d6ef5]'}>
                      {readinessPct}%
                    </span>
                  </div>
                  <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        photos.length >= 4 ? 'bg-emerald-500' : 'bg-[#1d6ef5]'
                      }`}
                      style={{ width: `${readinessPct}%` }}
                    />
                  </div>
                </div>

                {scannerOpen && (
                  <div className="mt-4 space-y-3 border-t border-slate-100 pt-4">
                    {scannerReady ? (
                      <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-black">
                        <video
                          ref={videoRef}
                          autoPlay
                          playsInline
                          muted
                          className="h-56 w-full object-cover"
                        />
                        <div className="pointer-events-none absolute inset-4 rounded-xl border border-dashed border-sky-400/80" />
                        <span className="pointer-events-none absolute top-3 left-3 rounded-full bg-black/65 px-2.5 py-1 text-[11px] font-medium text-sky-300">
                          3D Scan Active • {scanCount} captured
                        </span>
                      </div>
                    ) : (
                      <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 text-xs text-slate-600">
                        {scannerError || 'Initializing camera...'}
                      </div>
                    )}

                    <div className="flex flex-wrap items-center gap-2.5">
                      {scannerReady && (
                        <button
                          type="button"
                          onClick={captureScannerFrame}
                          className="flex-1 cursor-pointer rounded-full bg-ink px-5 py-2.5 text-xs font-bold text-white transition hover:bg-sky-900"
                        >
                          Capture 3D Scan Frame
                        </button>
                      )}
                      <label className="cursor-pointer rounded-full border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50">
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

            {/* Right Column: Property Details Card */}
            <section className="space-y-4 rounded-3xl border border-slate-200/70 bg-white p-6 shadow-xl shadow-sky-950/5 sm:p-7">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
                <div className="flex items-center gap-2.5">
                  <span className="flex size-9 items-center justify-center rounded-xl bg-sky-50 text-[#1d6ef5]">
                    <svg viewBox="0 0 24 24" className="size-5 fill-none stroke-current" strokeWidth="1.9" aria-hidden="true">
                      <rect x="5" y="3" width="14" height="18" rx="2" />
                      <path d="M9 8h6M9 12h6M9 16h4" strokeLinecap="round" />
                    </svg>
                  </span>
                  <h2 className="text-lg font-bold tracking-tight text-slate-900">Property Details</h2>
                </div>
                <a
                  href="/properties"
                  className="rounded-full border border-slate-200 bg-slate-50 px-3.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-900 hover:text-white"
                >
                  ← Back to Properties
                </a>
              </div>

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

              <div className="grid gap-3.5 sm:grid-cols-2">
                <label className="block text-xs font-semibold text-slate-700 sm:col-span-2">
                  Property Name / Title <span className="text-rose-500">*</span>
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g. 3 BHK Sea-Facing Residence"
                    maxLength={120}
                    required
                    className="mt-1.5 block w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-normal text-slate-900 placeholder:text-slate-400 focus:border-[#1d6ef5] focus:outline-none"
                  />
                </label>

                <div className="block text-xs font-semibold text-slate-700">
                  <span>
                    Listing Type <span className="text-rose-500">*</span>
                  </span>
                  <ModernSelect
                    value={category}
                    onChange={setCategory}
                    options={categoryOptions}
                    ariaLabel="Listing Type"
                    className="mt-1.5"
                    buttonClassName="rounded-xl border-slate-200 py-2.5"
                  />
                </div>

                <div className="block text-xs font-semibold text-slate-700">
                  <span>
                    Furnishing <span className="text-rose-500">*</span>
                  </span>
                  <ModernSelect
                    value={furnishing}
                    onChange={setFurnishing}
                    options={furnishingOptions}
                    ariaLabel="Furnishing"
                    className="mt-1.5"
                    buttonClassName="rounded-xl border-slate-200 py-2.5"
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 sm:col-span-2">
                  <span className="text-xs font-semibold text-slate-700">
                    Property Address <span className="text-rose-500">*</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => setMapPickerOpen(true)}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-sky-200 bg-sky-50 px-3 py-1 text-xs font-semibold text-[#1d6ef5] transition hover:bg-sky-100"
                  >
                    <svg viewBox="0 0 24 24" className="size-3.5 fill-none stroke-current" strokeWidth="2" aria-hidden="true">
                      <path d="M12 21s-6-5.2-6-10a6 6 0 1 1 12 0c0 4.8-6 10-6 10Z" />
                      <circle cx="12" cy="11" r="2.2" />
                    </svg>
                    {coordinates ? 'Map Location Pinned ✓' : 'Add Location Using Map'}
                  </button>
                </div>

                <label className="block text-xs font-semibold text-slate-700">
                  City <span className="text-rose-500">*</span>
                  <input
                    type="text"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="e.g. Mumbai"
                    maxLength={60}
                    required
                    className="mt-1.5 block w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-normal text-slate-900 placeholder:text-slate-400 focus:border-[#1d6ef5] focus:outline-none"
                  />
                </label>

                <label className="block text-xs font-semibold text-slate-700">
                  Locality <span className="text-rose-500">*</span>
                  <input
                    type="text"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="e.g. Bandra West"
                    maxLength={140}
                    required
                    className="mt-1.5 block w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-normal text-slate-900 placeholder:text-slate-400 focus:border-[#1d6ef5] focus:outline-none"
                  />
                </label>

                <label className="block text-xs font-semibold text-slate-700">
                  Price <span className="text-rose-500">*</span>
                  <input
                    type="text"
                    value={priceLabel}
                    onChange={(e) => setPriceLabel(e.target.value)}
                    placeholder="e.g. 10000000 or 5000000"
                    maxLength={40}
                    required
                    className="mt-1.5 block w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-normal text-slate-900 placeholder:text-slate-400 focus:border-[#1d6ef5] focus:outline-none"
                  />
                  {priceLabel.trim() && (
                    <span className="mt-1 inline-block text-[11px] font-semibold text-[#1d6ef5]">
                      Display: {formatIndianPrice(priceLabel, category)}
                    </span>
                  )}
                </label>

                <label className="block text-xs font-semibold text-slate-700">
                  Configuration <span className="text-rose-500">*</span>
                  <input
                    type="text"
                    value={beds}
                    onChange={(e) => setBeds(e.target.value)}
                    placeholder="e.g. 3 BHK"
                    maxLength={30}
                    required
                    className="mt-1.5 block w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-normal text-slate-900 placeholder:text-slate-400 focus:border-[#1d6ef5] focus:outline-none"
                  />
                </label>

                <label className="block text-xs font-semibold text-slate-700 sm:col-span-2">
                  Carpet / Built-up Area
                  <input
                    type="text"
                    value={area}
                    onChange={(e) => setArea(e.target.value)}
                    placeholder="e.g. 1450"
                    maxLength={30}
                    required
                    className="mt-1.5 block w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-normal text-slate-900 placeholder:text-slate-400 focus:border-[#1d6ef5] focus:outline-none"
                  />
                  {area.trim() && (
                    <span className="mt-1 inline-block text-[11px] font-semibold text-[#1d6ef5]">
                      Display: {formatAreaSqFt(area)}
                    </span>
                  )}
                </label>
              </div>

              <div>
                <p className="text-xs font-semibold text-slate-700">Amenities</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {amenityChoices.map(({ label, icon }) => {
                    const active = highlights.includes(label)
                    return (
                      <button
                        key={label}
                        type="button"
                        onClick={() => toggleAmenity(label)}
                        className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
                          active
                            ? 'border-[#1d6ef5] bg-sky-50 text-[#1d6ef5]'
                            : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50'
                        }`}
                      >
                        <AmenityIcon type={icon} />
                        {label}
                      </button>
                    )
                  })}
                </div>
              </div>

              <label className="block text-xs font-semibold text-slate-700">
                Description
                <div className="relative mt-1.5">
                  <textarea
                    rows={3}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Describe natural light, floor, facing, and nearby landmarks..."
                    maxLength={500}
                    required
                    className="block w-full resize-none rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 pb-7 text-sm font-normal text-slate-900 placeholder:text-slate-400 focus:border-[#1d6ef5] focus:outline-none"
                  />
                  <span className="pointer-events-none absolute right-3 bottom-2 text-[11px] font-medium text-slate-400">
                    {description.length} / 500
                  </span>
                </div>
              </label>

              {error && (
                <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-xs font-medium text-red-700">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={pending}
                className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#1d6ef5] px-6 py-3.5 text-sm font-semibold text-white shadow-md shadow-blue-500/25 transition hover:bg-blue-700 disabled:opacity-60"
              >
                <svg viewBox="0 0 24 24" className="size-4 fill-none stroke-current" strokeWidth="2" aria-hidden="true">
                  <path d="M22 2 11 13M22 2l-7 20-4-9-9-4 20-7Z" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                {pending ? 'Uploading & Publishing Property...' : 'Publish Property FREE'}
              </button>
            </section>
          </form>
        )}
      </div>

      {mapPickerOpen && (
        <MapLocationPickerModal
          initialCoordinates={coordinates}
          onClose={() => setMapPickerOpen(false)}
          onConfirm={(picked) => {
            if (picked.city) setCity(picked.city)
            if (picked.locality) setLocation(picked.locality)
            setCoordinates({
              lat: picked.lat,
              lng: picked.lng,
              formattedAddress: picked.formattedAddress,
            })
            setMapPickerOpen(false)
          }}
        />
      )}
    </main>
  )
}
