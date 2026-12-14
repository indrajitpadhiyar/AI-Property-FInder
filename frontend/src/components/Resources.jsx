import { useLayoutEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import bridge from '../assets/brooklyn-bridge.jpg'

const articles = [
  {
    title: 'How to Read an NYC Market Report',
    summary: 'What can a citywide median tell you about a two-bedroom in Brooklyn? Start with three questions.',
    paragraphs: [
      'Which homes are included? Narrow the comparison to the neighbourhood, building type and bedroom count you have in mind. A quarter with more luxury sales can push the citywide median up even if similar apartments on your block sold for the same price.',
      'Are you looking at asking prices or closed sales? A listing tells you what the seller hopes to get. A closing tells you what someone agreed to pay, often weeks earlier.',
      'How many homes changed hands? If the report covers only a handful of sales, look at individual listings and compare the same quarter last year before drawing a conclusion.',
    ],
  },
  {
    title: 'A Better Weekend Walkthrough',
    summary: 'A short checklist for your next open house.',
    paragraphs: [
      'Try the route from the nearest station with a grocery bag in hand. Notice the stairs, crossings and the distance from the building entrance to the lift.',
      'Inside, pause for a minute with the windows open, then closed. Note street noise, natural light and where your largest piece of furniture would fit. Take the same notes at each visit so you can compare homes later.',
    ],
  },
  {
    title: 'Choosing a Neighbourhood',
    summary: 'Use an ordinary weekday to test a potential move.',
    paragraphs: [
      'Map the places you visit in a typical week. Pick two destinations besides work and try the journey from each shortlisted address.',
      'Return at the time you usually get home. Check which shops are open and how often your bus runs. Write down one thing that felt easier and one thing you would miss about your current neighbourhood.',
    ],
  },
]

export default function Resources() {
  const section = useRef(null)
  const dialog = useRef(null)
  const [article, setArticle] = useState(articles[0])
  const [expanded, setExpanded] = useState(false)

  useLayoutEffect(() => {
    const media = gsap.matchMedia()
    media.add('(prefers-reduced-motion: no-preference)', () => {
      const root = section.current
      const animate = (target, from) => gsap.from(target, {
        ...from, ease: 'power2.out', duration: 0.9,
        scrollTrigger: { trigger: target, start: 'top 92%', once: true },
      })
      animate(root.querySelector('header'), { opacity: 0, y: 30 })
      animate(root.querySelector('article'), { opacity: 0, y: 40 })
      animate(root.querySelector('figure'), { clipPath: 'inset(0 100% 0 0)' })
    })
    return () => media.revert()
  }, [])

  function openArticle(item) {
    setArticle(item)
    dialog.current.showModal()
  }

  return (
    <section id="resources" className="bg-[#a8dafa] px-[7%] py-[clamp(60px,8vw,150px)] text-ink" ref={section} aria-labelledby="resources-heading">
      <header className="resources-grid">
        <h2 id="resources-heading" className="text-[clamp(48px,5.1vw,104px)] leading-[0.94] tracking-[-0.065em]">
          Blog <span className="text-[#385f78]">&amp;<br />Resources</span>
        </h2>
        <div>
          <p className="max-w-[36ch] text-[clamp(18px,1.8vw,36px)] leading-[1.14] tracking-[-0.035em]">
            Explore neighbourhoods, make sense of market reports and get more out of your next home visit.
          </p>
          <button className="resources-pill" aria-controls="more-guides" aria-expanded={expanded}
            onClick={() => setExpanded(!expanded)}>
            {expanded ? 'Show less ↑' : 'View all articles ↓'}
          </button>
        </div>
      </header>
      <article className="resources-grid group relative mt-[clamp(60px,8vw,150px)]">
        <div className="flex flex-col items-start justify-between gap-6">
          <small className="text-[15px]">Featured guide</small>
          <div>
            <h3 className="resources-title text-[clamp(30px,3.1vw,64px)]">{articles[0].title}</h3>
            <p className="mt-4 max-w-[39ch] text-[clamp(16px,1.25vw,24px)] leading-[1.3]">{articles[0].summary}</p>
          </div>
          <button className="cursor-pointer border-b pb-1 after:absolute after:inset-0 after:z-1" onClick={() => openArticle(articles[0])}>Read article ↗</button>
        </div>
        <figure className="overflow-hidden max-md:row-start-1 max-md:min-h-0 md:min-h-80">
          <img src={bridge} alt="Brooklyn Bridge and the Manhattan skyline across the East River" loading="lazy"
            className="size-full object-cover motion-safe:transition-transform motion-safe:duration-[850ms] motion-safe:ease-[cubic-bezier(.22,1,.36,1)] motion-safe:group-hover:scale-[1.045] motion-safe:group-focus-within:scale-[1.045]" />
        </figure>
      </article>
      <div id="more-guides" className="mt-12" hidden={!expanded}>
        {articles.slice(1).map(item => (
          <button key={item.title} onClick={() => openArticle(item)}
            className="resources-grid w-full cursor-pointer items-center border-t border-ink/33 py-7 text-left hover:underline">
            <span className="text-[clamp(22px,2vw,40px)] tracking-[-0.04em]">{item.title}</span>
            <span>{item.summary} ↗</span>
          </button>
        ))}
      </div>
      <dialog ref={dialog} aria-labelledby="guide-title" data-lenis-prevent=""
        className="m-auto max-h-[85svh] w-[min(92vw,640px)] bg-[#eff9ff] p-[clamp(24px,4vw,48px)] text-inherit backdrop:bg-ink/67">
        <h3 id="guide-title" className="resources-title text-[36px]">{article.title}</h3>
        {article.paragraphs.map(text => <p className="mt-5" key={text}>{text}</p>)}
        <form method="dialog"><button className="resources-pill">Close</button></form>
      </dialog>
    </section>
  )
}
