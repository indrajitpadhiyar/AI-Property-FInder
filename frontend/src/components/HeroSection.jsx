import { useLayoutEffect, useRef } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import clouds from '../assets/images/HeroSectionAssets/Fluffy Panoramic Cumulus Cloud Cutout.png'
import building from '../assets/images/HeroSectionAssets/Modern_Luxury_Residence_with_Lush_Gardens.png'
import WhyFind from './WhyFind'


gsap.registerPlugin(ScrollTrigger)

// LANDHUB letters share the same geometry for the reveal, outline and footer.
const titlePaths = [
  'M6 42H30V129H68V150H6Z',
  'M71 150L99 42H129L157 150H132L128 130H99L95 150Z M104 110H123L113.5 68Z',
  'M163 42H187L219 103V42H242V150H218L186 89V150H163Z',
  'M252 42H287Q332 42 332 96T287 150H252Z M276 63V129H286Q308 129 308 96T286 63Z',
  'M341 42H365V84H394V42H418V150H394V106H365V150H341Z',
  'M428 42H452V111Q452 131 468 131T484 111V42H508V111Q508 152 468 152T428 111Z',
  'M518 42H558Q591 42 591 70Q591 87 577 94Q594 100 594 120Q594 150 559 150H518Z M542 62V85H556Q568 85 568 73Q568 62 556 62Z M542 105V130H557Q570 130 570 117Q570 105 557 105Z',
]
const subtitle = 'Property'
const subtitleProps = { x: 300, y: 228, textAnchor: 'middle', fontSize: 80, fontWeight: 700, letterSpacing: -4 }

function HeroSection() {
  const hero = useRef(null)
  const reduced = useReducedMotion()

  useLayoutEffect(() => {
    if (reduced) return
    const context = gsap.context(() => {
      gsap.set('[data-word]', { opacity: 0, y: 8 })
      const wordsTween = gsap.to('[data-word]', {
        opacity: 1,
        y: 0,
        duration: 0.35,
        ease: 'power2.out',
        stagger: 0.03,
        paused: true,
      })
      let wordsRevealed = false

      const timeline = gsap.timeline({
        defaults: { ease: 'none' },
        scrollTrigger: {
          trigger: hero.current,
          start: 'top top',
          end: 'bottom bottom',
          scrub: 0.45,
          invalidateOnRefresh: true,
          onUpdate: () => {
            if (timeline.time() >= 1.46 && !wordsRevealed) {
              wordsRevealed = true
              wordsTween.play()
            } else if (timeline.time() < 1.38 && wordsRevealed) {
              wordsRevealed = false
              wordsTween.reverse()
            }
          },
        },
      })
      timeline
        .to('.intro', { y: () => Math.max(0, window.innerHeight * 0.33 - window.innerWidth * 0.15), duration: 0.32 }, 0)
        .to('.intro', { autoAlpha: 0, duration: 0.09 }, 0.23)
        // Keep both images aligned as the building passes behind the outline.
        .to('.tower', { attr: { y: -235 }, duration: 1 }, 0)
        .to('.wordmark-outline', { opacity: 1, duration: 0.02 }, 0.26)
        .fromTo('.wordmark-outline path', { attr: { 'stroke-dashoffset': 1 } },
          { attr: { 'stroke-dashoffset': 0 }, duration: 0.14, stagger: 0.018 }, 0.26)
        .fromTo('.wordmark-outline tspan', { strokeDashoffset: 360 },
          { strokeDashoffset: 0, duration: 0.12, stagger: 0.016 }, 0.39)
        .to('.brand', { opacity: 1, duration: 0.17 }, 0.57)
        .to('.exterior', { opacity: 0, duration: 0.17 }, 0.57)
        .to('.wordmark-outline', { opacity: 0, duration: 0.16 }, 0.68)
        .to('.clouds', { yPercent: -24, duration: 1 }, 0)
        // Hold the filled letters still while the foreground clouds rise.
        .to('.cloud-bank', { yPercent: -100, duration: 0.54 }, 1.06)
        .fromTo('.cloud-bank img', { xPercent: -5 }, { xPercent: 0, duration: 0.54 }, 1.06)
        .fromTo('.why-find', { autoAlpha: 0, y: 70 }, { autoAlpha: 1, y: 0, duration: 0.16 }, 1.44)
        // Keep Why LANDHUB pinned on screen while its words auto-animate.
        .to({}, { duration: 0.55 }, 1.6)
    }, hero)
    return () => context.revert()
  }, [reduced])

  return (
    <div ref={hero} className="relative h-[460svh] motion-reduce:h-auto" id="home">
      <section className="sticky top-0 h-dvh overflow-hidden bg-[radial-gradient(ellipse_at_5%_105%,#ffd8b9,transparent_50%),linear-gradient(165deg,#35b9fa,#91d3ff_52%,#f2f7ff)] motion-reduce:relative motion-reduce:h-auto motion-reduce:pt-[100dvh]" aria-label="LANDHUB">
        <img className="clouds right-[54%] top-[28%]" src={clouds} alt="" />
        <img className="clouds left-[55%] top-[39%] -scale-x-100" src={clouds} alt="" />
        <div className="intro absolute inset-x-[4%] top-1/4 z-1 text-center portrait:top-[20%] short:top-[20%] motion-reduce:top-[22dvh]">
          <motion.div
            initial={reduced ? false : { opacity: 0, y: 22 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, ease: 'easeOut' }}
          >
            <h1 className="text-[min(7.7vw,12svh)] font-bold leading-none tracking-[-.075em] portrait:text-[13vw] portrait:text-balance short:text-[min(7.7vw,11svh)]">Find What Moves You</h1>
            <p className="mx-auto mt-[2vh] mb-[3vh] max-w-[90%] text-[clamp(15px,1.55vw,23px)] tracking-[-.035em] portrait:max-w-80 short:mt-[1vh] short:mb-[2vh]">Expert agents. Real guidance. A clear path to find what’s next.</p>
            <a className="inline-flex items-center gap-[18px] rounded-full bg-ink px-[22px] py-2.5 text-sm text-white hover:bg-[#18415d] short:px-4 short:py-1.5 motion-reduce:hidden" href="#reveal">Explore LANDHUB <span>↓</span></a>
          </motion.div>
        </div>
        <svg className="pointer-events-none absolute top-1/2 left-1/2 z-2 w-[min(56vw,84svh)] -translate-1/2 overflow-visible portrait:w-[86vw] motion-reduce:top-[50dvh]" viewBox="0 0 600 260" aria-hidden="true">
          <defs>
            <path id="landhub-title" clipRule="evenodd" d={titlePaths.join(' ')} />
            <text id="landhub-subtitle" {...subtitleProps}>{subtitle}</text>
            <clipPath id="letters">
              <use href="#landhub-title" clipRule="evenodd" />
              <use href="#landhub-subtitle" />
            </clipPath>
            <image id="tower" href={building} x="-350" y="-240" width="1300" height="1200" />
          </defs>
          <use href="#tower" className="tower exterior" y="225" />
          <g className="brand opacity-0" clipPath="url(#letters)">
            <rect width="600" height="260" fill="#122b40" />
            <use href="#tower" className="tower" y="225" />
          </g>
          <g className="wordmark-outline stroke-white opacity-0 drop-shadow-[0_1px_2px_#08152280]" fill="none" strokeLinejoin="round">
            {titlePaths.map(d => (
              <path key={d} d={d} pathLength="1" strokeDasharray="1 1" strokeWidth="3.5" />
            ))}
            <text {...subtitleProps} strokeWidth="2" strokeDasharray="360 360">
              {[...subtitle].map((letter, index) =>
                letter === ' ' ? letter : <tspan key={index}>{letter}</tspan>
              )}
            </text>
          </g>
        </svg>
        <div className="cloud-bank pointer-events-none absolute inset-x-0 top-full z-4 h-full bg-[linear-gradient(transparent,white_29%)] after:absolute after:inset-x-0 after:top-[-15%] after:bottom-0 after:bg-[linear-gradient(transparent,white_37%)] motion-reduce:hidden" aria-hidden="true">
          <img className="left-[12%] top-[-9%] -scale-x-100" src={clouds} alt="" />
          <img className="left-1/2 top-[-13%]" src={clouds} alt="" />
          <img className="left-[90%] top-[-7%]" src={clouds} alt="" />
        </div>
        <WhyFind />
      </section>
      <div className="absolute top-[180svh] motion-reduce:hidden" id="reveal" />
    </div>
  )
}

export default HeroSection
