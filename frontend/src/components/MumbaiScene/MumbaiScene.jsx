import { useLayoutEffect, useRef } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import mumbai from '../../assets/images/other/Sunny Mumbai Street Scene with CST Station.png'

gsap.registerPlugin(ScrollTrigger)

export default function MumbaiScene() {
  const frame = useRef(null)

  useLayoutEffect(() => {
    const media = gsap.matchMedia()
    media.add('(prefers-reduced-motion: no-preference)', () => {
      gsap.fromTo(frame.current,
        { '--edge': '0%' },
        {
          '--edge': '125%',
          ease: 'none',
          scrollTrigger: {
            trigger: frame.current,
            start: 'top bottom',
            end: 'bottom 92%',
            scrub: true,
          },
        },
      )
    })
    return () => media.revert()
  }, [])

  return (
    <figure className="bg-[#b9def7] px-[9%] pb-[10svh] compact:px-[7%] motion-reduce:bg-mist">
      <div ref={frame} className="relative mx-auto max-w-[149svh] overflow-hidden rounded-[20px] [--edge:125%]">
        <img
          src={mumbai}
          alt="A sunny street near Chhatrapati Shivaji Maharaj Terminus in Mumbai"
          width="1672"
          height="941"
          className="h-auto w-full"
          style={{ maskImage: 'linear-gradient(black calc(var(--edge) - 16%), transparent var(--edge))' }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 h-1/4 bg-white/90 backdrop-blur-md motion-reduce:hidden"
          style={{
            top: 'calc(var(--edge) - 25%)',
            maskImage: 'linear-gradient(transparent, black 62%, transparent)',
          }}
        />
      </div>
    </figure>
  )
}
