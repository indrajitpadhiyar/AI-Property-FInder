export function makeBrokerAvatar(initials, bgHex = '#0f4c81', accentHex = '#7dd3fc') {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${bgHex}"/><stop offset="100%" stop-color="#081522"/></linearGradient></defs><rect width="120" height="120" rx="60" fill="url(#g)"/><circle cx="60" cy="44" r="20" fill="${accentHex}" fill-opacity="0.25"/><path d="M24 106c6-20 20-30 36-30s30 10 36 30" fill="${accentHex}" fill-opacity="0.2"/><text x="60" y="69" text-anchor="middle" font-family="Arial,sans-serif" font-size="36" font-weight="700" fill="#ffffff">${initials}</text></svg>`
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`
}

export const defaultBroker = {
  name: 'LandHub Property Desk',
  role: 'Property Owner',
  photo: makeBrokerAvatar('LH', '#1d6ef5'),
}
