import { useEffect, useRef, useState } from 'react'

let leafletPromise = null

function loadLeaflet() {
  if (typeof window === 'undefined') return Promise.reject(new Error('No window'))
  if (window.L) return Promise.resolve(window.L)
  if (leafletPromise) return leafletPromise

  leafletPromise = new Promise((resolve, reject) => {
    if (!document.getElementById('leaflet-css')) {
      const link = document.createElement('link')
      link.id = 'leaflet-css'
      link.rel = 'stylesheet'
      link.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css'
      document.head.appendChild(link)
    }

    const script = document.createElement('script')
    script.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js'
    script.async = true
    script.onload = () => {
      if (window.L) resolve(window.L)
      else reject(new Error('Leaflet failed to initialize'))
    }
    script.onerror = () => reject(new Error('Could not load map library'))
    document.head.appendChild(script)
  })
  return leafletPromise
}

function extractAddressParts(data) {
  const addr = data?.address || {}
  const city =
    addr.city ||
    addr.town ||
    addr.village ||
    addr.state_district ||
    addr.county ||
    addr.state ||
    ''

  const localityParts = [
    addr.house_number && addr.road ? `${addr.house_number} ${addr.road}` : addr.road,
    addr.neighbourhood || addr.suburb || addr.residential || addr.city_district,
  ].filter(Boolean)

  const locality =
    localityParts.join(', ') ||
    data?.name ||
    (data?.display_name ? data.display_name.split(',').slice(0, 2).join(',').trim() : '')

  return {
    city: String(city).trim(),
    locality: String(locality).trim(),
    formattedAddress: String(data?.display_name || '').trim(),
  }
}

export default function MapLocationPickerModal({ initialCoordinates, onConfirm, onClose }) {
  const mapContainerRef = useRef(null)
  const mapInstanceRef = useRef(null)
  const markerRef = useRef(null)

  const defaultLat = initialCoordinates?.lat ?? 20.5937
  const defaultLng = initialCoordinates?.lng ?? 78.9629

  const [searchQuery, setSearchQuery] = useState('')
  const [searchResults, setSearchResults] = useState([])
  const [searching, setSearching] = useState(false)
  const [resolving, setResolving] = useState(false)
  const [locating, setLocating] = useState(false)
  const [mapError, setMapError] = useState('')

  const [selected, setSelected] = useState(() => ({
    lat: initialCoordinates?.lat ?? null,
    lng: initialCoordinates?.lng ?? null,
    city: '',
    locality: '',
    formattedAddress: initialCoordinates?.formattedAddress || '',
  }))

  async function reverseGeocode(lat, lng) {
    setResolving(true)
    setMapError('')
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=jsonv2&addressdetails=1&lat=${encodeURIComponent(
          lat
        )}&lon=${encodeURIComponent(lng)}`
      )
      const data = await res.json()
      const parts = extractAddressParts(data)
      setSelected({
        lat,
        lng,
        city: parts.city,
        locality: parts.locality,
        formattedAddress: parts.formattedAddress,
      })
    } catch {
      setSelected((prev) => ({
        ...prev,
        lat,
        lng,
        formattedAddress: `${lat.toFixed(5)}, ${lng.toFixed(5)}`,
      }))
    } finally {
      setResolving(false)
    }
  }

  function placePin(lat, lng, zoom = 15) {
    const map = mapInstanceRef.current
    const L = window.L
    if (!map || !L) return
    if (markerRef.current) {
      markerRef.current.setLatLng([lat, lng])
    } else {
      markerRef.current = L.marker([lat, lng], { draggable: true }).addTo(map)
      markerRef.current.on('dragend', () => {
        const pos = markerRef.current.getLatLng()
        reverseGeocode(pos.lat, pos.lng)
      })
    }
    map.setView([lat, lng], zoom, { animate: true })
  }

  useEffect(() => {
    let cancelled = false
    loadLeaflet()
      .then((L) => {
        if (cancelled || !mapContainerRef.current || mapInstanceRef.current) return
        const zoom = initialCoordinates?.lat ? 15 : 5
        const map = L.map(mapContainerRef.current).setView([defaultLat, defaultLng], zoom)
        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
          attribution: '&copy; OpenStreetMap contributors',
          maxZoom: 19,
        }).addTo(map)

        mapInstanceRef.current = map

        if (initialCoordinates?.lat && initialCoordinates?.lng) {
          placePin(initialCoordinates.lat, initialCoordinates.lng, 15)
        }

        map.on('click', (e) => {
          placePin(e.latlng.lat, e.latlng.lng, Math.max(map.getZoom(), 15))
          reverseGeocode(e.latlng.lat, e.latlng.lng)
        })
      })
      .catch((err) => {
        if (!cancelled) setMapError(err.message || 'Could not load interactive map.')
      })

    return () => {
      cancelled = true
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove()
        mapInstanceRef.current = null
        markerRef.current = null
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  async function handleSearch(e) {
    e.preventDefault()
    const q = searchQuery.trim()
    if (!q || searching) return
    setSearching(true)
    setMapError('')
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&limit=5&q=${encodeURIComponent(q)}`
      )
      const data = await res.json()
      setSearchResults(Array.isArray(data) ? data : [])
      if (Array.isArray(data) && data.length === 0) {
        setMapError('No matching places found. Try another area or click directly on the map.')
      }
    } catch {
      setMapError('Address search failed. You can click directly on the map to pin the location.')
    } finally {
      setSearching(false)
    }
  }

  function handleSelectResult(item) {
    const lat = Number(item.lat)
    const lng = Number(item.lon)
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return
    const parts = extractAddressParts(item)
    setSelected({
      lat,
      lng,
      city: parts.city,
      locality: parts.locality,
      formattedAddress: parts.formattedAddress,
    })
    setSearchResults([])
    placePin(lat, lng, 16)
  }

  function handleUseCurrentLocation() {
    if (!navigator.geolocation) {
      setMapError('Geolocation is not supported in this browser.')
      return
    }
    setLocating(true)
    setMapError('')
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false)
        const { latitude, longitude } = pos.coords
        placePin(latitude, longitude, 16)
        reverseGeocode(latitude, longitude)
      },
      () => {
        setLocating(false)
        setMapError('Location permission denied. Please search or click on the map.')
      },
      { enableHighAccuracy: true, timeout: 10000 }
    )
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="map-picker-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose?.()
      }}
    >
      <div className="flex max-h-[92dvh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl bg-white text-ink shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <div>
            <h3 id="map-picker-title" className="text-base font-bold text-slate-900">
              Pin Property Location on Map
            </h3>
            <p className="text-xs text-slate-500">
              Search an address, use GPS, or click on the map to auto-fill City &amp; Locality.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close map picker"
            className="flex size-8 cursor-pointer items-center justify-center rounded-full bg-slate-100 text-xs font-bold text-slate-600 hover:bg-slate-200"
          >
            ✕
          </button>
        </div>

        <div className="space-y-3 p-5">
          <div className="flex flex-wrap gap-2">
            <form onSubmit={handleSearch} className="flex min-w-0 flex-1 gap-2">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search area, landmark, or city (e.g. Bandra West, Mumbai)"
                className="min-w-0 flex-1 rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-[#1d6ef5] focus:outline-none"
              />
              <button
                type="submit"
                disabled={searching}
                className="cursor-pointer rounded-xl bg-ink px-4 py-2 text-xs font-semibold text-white hover:bg-sky-900 disabled:opacity-60"
              >
                {searching ? 'Searching...' : 'Search'}
              </button>
            </form>
            <button
              type="button"
              onClick={handleUseCurrentLocation}
              disabled={locating}
              className="cursor-pointer rounded-xl border border-sky-200 bg-sky-50 px-3.5 py-2 text-xs font-semibold text-[#1d6ef5] hover:bg-sky-100 disabled:opacity-60"
            >
              {locating ? 'Locating...' : 'Use Current Location'}
            </button>
          </div>

          {searchResults.length > 0 && (
            <div className="max-h-36 overflow-y-auto rounded-xl border border-slate-200 bg-slate-50 divide-y divide-slate-200/70">
              {searchResults.map((item) => (
                <button
                  key={item.place_id}
                  type="button"
                  onClick={() => handleSelectResult(item)}
                  className="block w-full cursor-pointer px-3.5 py-2 text-left text-xs text-slate-700 hover:bg-sky-50 hover:text-[#1d6ef5]"
                >
                  {item.display_name}
                </button>
              ))}
            </div>
          )}

          {mapError && (
            <p className="rounded-xl bg-rose-50 px-3.5 py-2 text-xs font-medium text-rose-700">
              {mapError}
            </p>
          )}

          <div
            ref={mapContainerRef}
            className="h-64 w-full overflow-hidden rounded-2xl border border-slate-200 bg-slate-100 sm:h-72"
          />

          <div className="rounded-2xl border border-slate-200/80 bg-sky-50/50 p-3.5 text-xs">
            {resolving ? (
              <p className="font-medium text-[#1d6ef5]">Fetching address details...</p>
            ) : selected.lat !== null ? (
              <div className="space-y-1">
                <p className="font-semibold text-slate-900">
                  {selected.city || 'City detected'} {selected.locality ? `• ${selected.locality}` : ''}
                </p>
                <p className="line-clamp-2 text-slate-600">{selected.formattedAddress}</p>
              </div>
            ) : (
              <p className="text-slate-500">Click anywhere on the map or search above to pin your property.</p>
            )}
          </div>
        </div>

        <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 px-5 py-4">
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-full border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={selected.lat === null || resolving}
            onClick={() => onConfirm?.(selected)}
            className="cursor-pointer rounded-full bg-[#1d6ef5] px-5 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
          >
            Confirm Location
          </button>
        </div>
      </div>
    </div>
  )
}
