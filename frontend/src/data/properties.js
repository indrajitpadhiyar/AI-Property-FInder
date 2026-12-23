export function makeBrokerAvatar(initials, bgHex = '#0f4c81', accentHex = '#7dd3fc') {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${bgHex}"/><stop offset="100%" stop-color="#081522"/></linearGradient></defs><rect width="120" height="120" rx="60" fill="url(#g)"/><circle cx="60" cy="44" r="20" fill="${accentHex}" fill-opacity="0.25"/><path d="M24 106c6-20 20-30 36-30s30 10 36 30" fill="${accentHex}" fill-opacity="0.2"/><text x="60" y="69" text-anchor="middle" font-family="Arial,sans-serif" font-size="36" font-weight="700" fill="#ffffff">${initials}</text></svg>`
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`
}

export const defaultBroker = {
  name: 'LandHub Property Desk',
  role: 'Property Owner',
  photo: makeBrokerAvatar('LH', '#1d6ef5'),
}

export function parseNumericPrice(input) {
  if (typeof input === 'number' && Number.isFinite(input)) return Math.max(0, Math.round(input))
  const raw = String(input || '').toLowerCase().replace(/,/g, '').trim()
  const match = raw.match(/([0-9]+(?:\.[0-9]+)?)/)
  if (!match) return 0
  const num = Number(match[1])
  if (!Number.isFinite(num)) return 0
  if (raw.includes('cr')) return Math.round(num * 10000000)
  if (raw.includes('lakh') || raw.includes('lac') || /\bl\b/.test(raw)) return Math.round(num * 100000)
  if (/\bk\b/.test(raw)) return Math.round(num * 1000)
  return Math.round(num)
}

function formatCompactDecimal(val) {
  const rounded = Math.round(val * 100) / 100
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(2).replace(/0$/, '')
}

export function formatIndianPrice(input, category = '') {
  const rawStr = String(input ?? '').trim()
  if (!rawStr) return ''
  const amount = parseNumericPrice(input)
  if (!amount) return rawStr

  const isMonthly = /\/\s*mo|per\s*month|monthly/i.test(rawStr) || (category === 'Rent' && amount < 1000000)
  const suffix = isMonthly ? ' / mo' : ''

  if (amount >= 10000000) {
    return `₹${formatCompactDecimal(amount / 10000000)} Cr${suffix}`
  }
  if (amount >= 100000) {
    return `₹${formatCompactDecimal(amount / 100000)} Lakh${suffix}`
  }
  return `₹${amount.toLocaleString('en-IN')}${suffix}`
}

export function formatAreaSqFt(input) {
  const raw = String(input ?? '').trim()
  if (!raw) return ''
  const cleaned = raw.replace(/,/g, '')
  const match = cleaned.match(/([0-9]+(?:\.[0-9]+)?)/)
  if (!match) {
    return /sq\.?\s*ft/i.test(raw) ? raw : `${raw} sq.ft`
  }
  const num = Number(match[1])
  if (!Number.isFinite(num) || num <= 0) return raw
  return `${num.toLocaleString('en-IN')} sq.ft`
}
