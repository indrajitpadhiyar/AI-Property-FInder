import { useLayoutEffect, useRef } from 'react'
import gsap from 'gsap'
import city from '../../assets/videos/From Klickpin.com- Need fresh inspiration Copy these cozy weekly reset ideas that turn ordinary ideas into scroll-stopping inspiration with practi.mp4'

// Each chevron shares the same view of the city.
function chevron(index, width) {
  const x = index * 0.23
  return `M${x} 0 h${width} l0.12 0.5 -0.12 0.5 h-${width} l0.12 -0.5 Z`
}

export default function NextMove() {
  const section = useRef(null)
  const video = useRef(null)

  useLayoutEffect(() => {
    const media = gsap.matchMedia()
    media.add('(prefers-reduced-motion: no-preference)', () => {
      const player = video.current
      const timeline = gsap.timeline({ paused: true, defaults: { ease: 'sine.inOut' } })
      timeline.from(section.current.querySelector('h2'), { opacity: 0, duration: 0.32 })
      const arrows = section.current.querySelectorAll('mask path')
      const duration = 0.36
      section.current.querySelectorAll('linearGradient').forEach((gradient, index) => {
        timeline.fromTo(gradient, { attr: { x1: '-35%', x2: '0%' } }, {
          attr: { x1: '100%', x2: '135%' },
          duration,
          ease: 'none',
        }, index === 0 ? '>' : '-=0.1')
        timeline.fromTo(arrows[index], { opacity: 0 }, { opacity: 1, duration, ease: 'power2.out' }, '<')
        timeline.fromTo(arrows[index], { scale: 0.92, transformOrigin: '50% 50%' }, {
          scale: 1,
          duration,
          ease: 'back.out(1.4)',
        }, '<')
      })
      timeline.from(section.current.querySelector('p'), { opacity: 0, y: 22, duration: 0.45 })

      const observer = new IntersectionObserver(([entry]) => {
        if (entry.isIntersecting) {
          timeline.play()
          player.play().catch(() => {})
        } else {
          player.pause()
        }
      })
      observer.observe(player.parentElement)

      return () => {
        observer.disconnect()
        player.pause()
      }
    })
    return () => media.revert()
  }, [])

  return (
    <section ref={section} className="bg-white">
      <div className="flex min-h-svh flex-col items-center justify-center gap-[7svh] px-[6%] text-center">
        <h2 className="text-[clamp(30px,4vw,78px)] leading-none tracking-[-.065em] text-balance">
          This isn’t just about real estate.
        </h2>
        <svg width="0" height="0" className="absolute" aria-hidden="true">
          <defs>
            {[0, 1, 2, 3].map(index => (
              <linearGradient key={index} id={`arrow-fade-${index}`} x1="100%" x2="200%" y1="0%" y2="0%">
                <stop offset="0%" stopColor="white" />
                <stop offset="25%" stopColor="white" stopOpacity="0.85" />
                <stop offset="75%" stopColor="white" stopOpacity="0.15" />
                <stop offset="100%" stopColor="white" stopOpacity="0" />
              </linearGradient>
            ))}
            <mask id="city-arrows" maskContentUnits="objectBoundingBox">
              {[0, 1, 2, 3].map(index => <path key={index} fill={`url(#arrow-fade-${index})`} d={chevron(index, 0.19)} />)}
            </mask>
          </defs>
        </svg>
        <div className="relative aspect-[2.35] w-[min(66vw,100svh)] portrait:w-full overflow-hidden [mask-image:url(#city-arrows)]" aria-hidden="true">
          {/* The source footage is stored sideways. */}
          <video ref={video} src={city} muted loop playsInline preload="metadata"
            className="absolute top-1/2 left-1/2 w-[56.25%] max-w-none -translate-1/2 -translate-y-1/2 -rotate-90" />
        </div>
        <p className="max-w-[31ch] text-[clamp(16px,1.55vw,32px)] leading-[1.16] tracking-[-.035em] text-balance">
          It’s about identity. Progress. Getting unstuck. You’re not just looking for a place.
          You’re looking for momentum. That’s what we help you find.
        </p>
      </div>
    </section>
  )
}
