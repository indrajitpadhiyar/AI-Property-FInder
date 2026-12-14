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
      const observer = new IntersectionObserver(([entry]) => {
        if (entry.isIntersecting) player.play().catch(() => {})
        else player.pause()
      })
      observer.observe(player)

      const timeline = gsap.timeline({
        scrollTrigger: {
          trigger: section.current,
          start: 'top top',
          end: 'bottom bottom',
          scrub: 0.3,
        },
      })
      section.current.querySelectorAll('path').forEach((path, index) => {
        timeline.fromTo(path, { attr: { d: chevron(index, 0) } },
          { attr: { d: chevron(index, 0.19) }, duration: 1, ease: 'power2.out' })
      })
      timeline.from(section.current.querySelector('p'), { opacity: 0, y: 22, duration: 0.8 })
      return () => {
        observer.disconnect()
        player.pause()
      }
    })
    return () => media.revert()
  }, [])

  return (
    <section ref={section} className="h-[280svh] bg-linear-to-b from-[#b9def7] to-[#91cef3] motion-reduce:h-auto">
      <div className="sticky top-0 flex h-svh flex-col items-center justify-center gap-[7svh] px-[6%] text-center">
        <h2 className="text-[clamp(30px,4vw,78px)] leading-none tracking-[-.065em] text-balance">
          This isn’t just about real estate.
        </h2>
        <svg width="0" height="0" className="absolute" aria-hidden="true">
          <defs>
            <clipPath id="city-arrows" clipPathUnits="objectBoundingBox">
              {[0, 1, 2, 3].map(index => <path key={index} d={chevron(index, 0.19)} />)}
            </clipPath>
          </defs>
        </svg>
        <div className="relative aspect-[2.35] w-[min(66vw,100svh)] portrait:w-full overflow-hidden [clip-path:url(#city-arrows)]" aria-hidden="true">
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
