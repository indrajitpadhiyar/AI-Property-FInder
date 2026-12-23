import img1 from '../assets/323780.jpg'
import img2 from '../assets/1643389.jpg'
import img3 from '../assets/8961065.jpg'
import img4 from '../assets/living-room.jpg'
import img5 from '../assets/guide-4231428.jpg'
import img6 from '../assets/guide-4569338.jpg'

export function makeBrokerAvatar(initials, bgHex = '#0f4c81', accentHex = '#7dd3fc') {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${bgHex}"/><stop offset="100%" stop-color="#081522"/></linearGradient></defs><rect width="120" height="120" rx="60" fill="url(#g)"/><circle cx="60" cy="44" r="20" fill="${accentHex}" fill-opacity="0.25"/><path d="M24 106c6-20 20-30 36-30s30 10 36 30" fill="${accentHex}" fill-opacity="0.2"/><text x="60" y="69" text-anchor="middle" font-family="Arial,sans-serif" font-size="36" font-weight="700" fill="#ffffff">${initials}</text></svg>`
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`
}

export const defaultBroker = {
  name: 'LandHub Property Desk',
  role: 'Verified Property Advisor',
  photo: makeBrokerAvatar('LH', '#1d6ef5'),
}

export const featuredDetailProperties = [
  {
    id: 'aurora-villa',
    title: 'Aurora Villa',
    location: 'Beverly Hills, CA',
    city: 'Beverly Hills',
    category: 'Villa',
    priceValue: 4850000,
    priceLabel: '$4,850,000',
    beds: '5 Beds',
    area: '6,820 sq.ft',
    furnishing: 'Fully Furnished',
    image: img2,
    broker: {
      name: 'Elena Marchetti',
      role: 'Luxury Estates Director',
      photo: makeBrokerAvatar('EM', '#1d6ef5', '#bfdbfe'),
    },
  },
]

export const propertyCatalog = [
  {
    id: 'lh-101',
    title: 'Sea-View Sky Residence',
    location: 'Worli, Mumbai',
    city: 'Mumbai',
    category: 'Buy',
    priceValue: 48500000,
    priceLabel: '₹4.85 Cr',
    beds: '3 BHK',
    area: '1,840 sq.ft',
    furnishing: 'Semi-Furnished',
    image: img1,
    broker: {
      name: 'Aarav Mehta',
      role: 'Senior Luxury Advisor • Mumbai',
      photo: makeBrokerAvatar('AM', '#0f4c81', '#bae6fd'),
    },
    highlights: ['24x7 Security', 'Covered Parking', 'Clubhouse & Pool', 'Sea Facing Balcony'],
    description:
      'Spacious high-floor residence overlooking the Arabian Sea with floor-to-ceiling glazing, modular kitchen, and two dedicated parking bays.',
  },
  {
    id: 'lh-102',
    title: 'Garden Courtyard Villa',
    location: 'Baner, Pune',
    city: 'Pune',
    category: 'Villa',
    priceValue: 32000000,
    priceLabel: '₹3.20 Cr',
    beds: '4 BHK',
    area: '2,950 sq.ft',
    furnishing: 'Furnished',
    image: img2,
    broker: {
      name: 'Priya Deshmukh',
      role: 'Villa & Estate Specialist • Pune',
      photo: makeBrokerAvatar('PD', '#0f766e', '#99f6e4'),
    },
    highlights: ['Private Lawn', 'Solar Backup', 'Gated Community', 'Home Office'],
    description:
      'Contemporary independent villa with landscaped private garden, double-height living room, and quick access to Hinjawadi IT Park.',
  },
  {
    id: 'lh-103',
    title: 'Tech Corridor Smart Flat',
    location: 'Indiranagar, Bengaluru',
    city: 'Bengaluru',
    category: 'Rent',
    priceValue: 68000,
    priceLabel: '₹68,000 / mo',
    beds: '2 BHK',
    area: '1,260 sq.ft',
    furnishing: 'Fully Furnished',
    image: img4,
    broker: {
      name: 'Rohan Nair',
      role: 'Residential Leasing Expert • Bengaluru',
      photo: makeBrokerAvatar('RN', '#1d4ed8', '#bfdbfe'),
    },
    highlights: ['Metro 400m', 'Power Backup', 'Gym Access', 'Pet Friendly'],
    description:
      'Bright move-in-ready apartment near 100 Feet Road with smart locks, workspace nook, and quiet tree-lined street views.',
  },
  {
    id: 'lh-104',
    title: 'Grade-A Business Suite',
    location: 'Cyber City, Gurugram',
    city: 'Gurugram',
    category: 'Commercial',
    priceValue: 195000,
    priceLabel: '₹1.95 L / mo',
    beds: '28 Seats',
    area: '2,400 sq.ft',
    furnishing: 'Plug & Play',
    image: img3,
    broker: {
      name: 'Kabir Malhotra',
      role: 'Commercial Spaces Lead • Gurugram',
      photo: makeBrokerAvatar('KM', '#4338ca', '#c7d2fe'),
    },
    highlights: ['Conference Room', '100% DG Backup', 'LEED Certified', 'Rapid Metro'],
    description:
      'Ready-to-move corporate office floor with reception, two glass-partitioned cabins, server room, and pantry.',
  },
  {
    id: 'lh-105',
    title: 'Lakefront Minimalist Penthouse',
    location: 'Jubilee Hills, Hyderabad',
    city: 'Hyderabad',
    category: 'Buy',
    priceValue: 56000000,
    priceLabel: '₹5.60 Cr',
    beds: '4 BHK',
    area: '3,420 sq.ft',
    furnishing: 'Fully Furnished',
    image: img5,
    broker: {
      name: 'Ananya Reddy',
      role: 'Prime Properties Advisor • Hyderabad',
      photo: makeBrokerAvatar('AR', '#9d174d', '#fbcfe8'),
    },
    highlights: ['Private Terrace', 'Concierge', 'EV Charging', 'Smart Lighting'],
    description:
      'Corner penthouse featuring wraparound deck, Italian marble flooring, private elevator lobby, and panoramic city views.',
  },
  {
    id: 'lh-106',
    title: 'Sunlit Family Apartment',
    location: 'SG Highway, Ahmedabad',
    city: 'Ahmedabad',
    category: 'Rent',
    priceValue: 42000,
    priceLabel: '₹42,000 / mo',
    beds: '3 BHK',
    area: '1,680 sq.ft',
    furnishing: 'Semi-Furnished',
    image: img6,
    broker: {
      name: 'Devansh Patel',
      role: 'Family Homes Specialist • Ahmedabad',
      photo: makeBrokerAvatar('DP', '#b45309', '#fde68a'),
    },
    highlights: ['Kids Play Area', '2 Car Parks', 'Walking Track', '24x7 Water'],
    description:
      'Well-ventilated east-facing apartment in a peaceful family society close to top schools, hospitals, and retail.',
  },
]
