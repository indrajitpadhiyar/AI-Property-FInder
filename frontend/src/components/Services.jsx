import { useState } from 'react'
import street from '../assets/images/other/Sunny Mumbai Street Scene with CST Station.png'
import tower from '../assets/images/HeroSectionAssets/Modern Glass-Fronted High-Rise Cutout.png'

const services = [
  {
    name: 'Buy',
    description: 'Explore homes in your budget, compare neighbourhoods and shortlist the places you want to see in person.',
    image: street,
    position: 'center 52%',
    href: '/properties?category=Buy',
  },
  {
    name: 'Sell',
    description: 'Compare similar listings, set your asking price and show buyers what makes your home special.',
    image: tower,
    position: 'center 36%',
    href: '/properties?category=Sell',
  },
  {
    name: 'Rent',
    description: 'Find rentals near your daily stops. Compare monthly rent, deposits and move-in dates side by side.',
    image: street,
    position: 'center 78%',
    href: '/properties?category=Rent',
  },
]

export default function Services() {
  const [active, setActive] = useState(null)

  return (
    <section id="services" aria-labelledby="services-title" className="bg-black text-white">
      <header className="grid grid-cols-[45%_1fr] px-[8%] py-[8vw] max-sm:grid-cols-1 max-sm:gap-6 max-sm:py-14">
        <p className="text-sm font-semibold">Services</p>
        <h2 id="services-title" className="text-[clamp(36px,4.2vw,88px)] leading-[0.98] tracking-[-0.06em]">
          How LANDHUB<br />Can Help You
        </h2>
      </header>
      {services.map(({ name, description, image, position, href }, index) => (
        <a
          key={name}
          href={href}
          aria-pressed={active === name}
          onPointerEnter={event => {
            if (event.pointerType === 'mouse') setActive(name)
          }}
          onPointerLeave={event => {
            if (event.pointerType === 'mouse') setActive(null)
          }}
          onFocus={() => setActive(name)}
          onBlur={() => setActive((current) => (current === name ? null : current))}
          onClick={() => setActive(name)}
          className="group relative isolate grid w-full cursor-pointer grid-cols-[8%_37%_1fr_12%] items-center border-t border-white/25 px-[8%] py-[3.5vw] text-left focus-visible:outline-2 focus-visible:-outline-offset-4 max-sm:grid-cols-[14%_1fr_15%] max-sm:gap-y-4 max-sm:py-8"
        >
          <span className="absolute inset-0 -z-20 overflow-hidden [clip-path:inset(0_50%)] group-aria-pressed:[clip-path:inset(0_0%)] transition-[clip-path] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none">
            <img src={image} alt="" style={{ objectPosition: position }}
              className="size-full bg-sky-200 object-cover opacity-0 transition-[opacity,scale] duration-[550ms,1200ms] ease-[cubic-bezier(0.22,1,0.36,1)] group-aria-pressed:opacity-100 motion-safe:group-hover:scale-105 motion-safe:group-focus-visible:scale-105 motion-reduce:transition-none" />
          </span>
          <span className="absolute inset-0 -z-10 bg-linear-to-r from-black/80 via-black/40 to-black/55" />
          <span className="grid size-[clamp(26px,2.9vw,60px)] place-items-center rounded-full border text-[clamp(13px,1.3vw,26px)]">
            {index + 1}
          </span>
          <span className="max-w-[24ch] pr-4 text-[clamp(14px,1.25vw,24px)] leading-snug max-sm:col-span-2 max-sm:col-start-2 max-sm:row-start-2 max-sm:max-w-[34ch]">
            {description}
          </span>
          <span className="relative justify-self-start text-[clamp(68px,12vw,250px)] leading-none tracking-[-0.075em]">
            {name}
            <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-[0.045em] origin-left scale-x-0 bg-current transition-transform duration-500 ease-out group-aria-pressed:scale-x-100 group-aria-pressed:delay-100 motion-reduce:transition-none" />
          </span>
          <svg viewBox="0 0 48 48" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="3"
            className="w-full text-sky-100 opacity-0 transition-opacity group-aria-pressed:opacity-100 motion-reduce:transition-none">
            <path d="M3 24h40M24 5l19 19-19 19" />
          </svg>
        </a>
      ))}
    </section>
  )
}
