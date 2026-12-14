import livingRoom from '../assets/living-room.jpg'

export default function FindYou() {
  return (
    <section aria-labelledby="find-you-heading"
      className="sticky top-0 isolate flex min-h-dvh flex-col items-center justify-center gap-7 overflow-hidden bg-black px-[6%] py-20 text-center text-white motion-reduce:relative">
      <img src={livingRoom} alt="" loading="lazy" decoding="async"
        className="absolute inset-0 -z-20 size-full object-cover object-[70%_45%]" />
      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-linear-to-b from-black/70 via-black/60 to-black/80" />
      <h2 id="find-you-heading" className="text-[clamp(40px,4.25vw,100px)] leading-[1.04] tracking-[-0.06em] text-balance">
        Find You. We’ll Help You Get There.
      </h2>
      <a href="#support" className="rounded-full bg-sky-100 px-6 py-3 text-sm font-medium text-ink hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white motion-safe:transition-colors motion-safe:duration-300">
        Explore services <span aria-hidden="true">↗</span>
      </a>
    </section>
  )
}
