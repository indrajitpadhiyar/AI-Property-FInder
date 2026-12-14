import { useRef, useState } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import house from '../assets/323780.jpg'
import neighbourhood from '../assets/1643389.jpg'
import bridge from '../assets/brooklyn-bridge.jpg'
import livingRoom from '../assets/guide-5825527.jpg'
import office from '../assets/guide-4231428.jpg'
import boxes from '../assets/guide-4569338.jpg'

const guides = [
  {
    title: 'Will Your Sofa Fit?',
    image: livingRoom,
    alt: 'Blue sofa and armchair arranged around a glass coffee table',
    summary: 'Check the route from the front door to the living room before you move.',
    paragraphs: [
      'Measure the sofa at its widest, deepest and tallest points. If the legs come off, write down the height with and without them. A photo of the measurements on your phone makes them easy to check during a viewing.',
      'Follow the delivery route. Measure the lift opening and cabin, the narrowest doorway and the space opposite any tight turn. A wide doorway can still be tricky if it opens directly onto a short landing.',
      'Mark the sofa footprint with removable tape or sheets of newspaper. Walk from the entrance to the window and open the balcony door. If the route feels cramped, try the opposite wall.',
    ],
  },
  {
    title: 'Finding a Quiet Work Corner',
    image: office,
    alt: 'Home office desk beside a window and indoor plants',
    summary: 'Test light, noise and desk space during a viewing.',
    paragraphs: [
      'Stand where you would put your desk and face the direction you would work. Hold your phone at screen height with the display off. If you see a bright window reflected in it, try turning the desk sideways.',
      'Spend a minute listening with the door closed. Then open it and check how much sound travels from the kitchen or hallway. If you share the space, ask someone to talk from the next room.',
      'Leave room to pull out your chair and check where the nearest outlet is. Before you leave, use the front camera to see what would appear behind you on a video call.',
    ],
  },
  {
    title: 'The First Box to Unpack',
    image: boxes,
    alt: 'Cardboard moving boxes in a sunlit room',
    summary: 'Pack for your first evening and next morning in a new home.',
    paragraphs: [
      'Start with bedtime. Pack sheets, a towel, toiletries, a phone charger and a change of clothes together. Add a small bag for the screws and tools you need to assemble the bed.',
      'Think through breakfast. Set aside a mug, a spoon and whatever you need for your usual morning drink. If the kitchen is still in boxes, you can start the day without a search.',
      'Write “Open first” on the top and two sides of the box. Keep it with you during the move and put it in the bedroom as soon as you arrive.',
    ],
  },
]

const articles = [
  {
    image: bridge,
    alt: 'Brooklyn Bridge and the Manhattan skyline',
    title: 'How to Read an NYC Market Report',
    summary: 'What can a citywide median tell you about a two-bedroom in Brooklyn? Start with three questions.',
    paragraphs: [
      'Which homes are included? Narrow the comparison to the neighbourhood, building type and bedroom count you have in mind. A quarter with more luxury sales can push the citywide median up even if similar apartments on your block sold for the same price.',
      'Are you looking at asking prices or closed sales? A listing tells you what the seller hopes to get. A closing tells you what someone agreed to pay, often weeks earlier.',
      'How many homes changed hands? If the report covers only a handful of sales, look at individual listings and compare the same quarter last year before drawing a conclusion.',
    ],
  },
  {
    image: house,
    alt: 'A contemporary home with large windows',
    title: 'A Better Weekend Walkthrough',
    summary: 'A short checklist for your next open house.',
    paragraphs: [
      'Try the route from the nearest station with a grocery bag in hand. Notice the stairs, crossings and the distance from the building entrance to the lift.',
      'Inside, pause for a minute with the windows open, then closed. Note street noise, natural light and where your largest piece of furniture would fit. Take the same notes at each visit so you can compare homes later.',
    ],
  },
  {
    image: neighbourhood,
    alt: 'Homes on a tree-lined lawn',
    title: 'Choosing a Neighbourhood',
    summary: 'Use an ordinary weekday to test a potential move.',
    paragraphs: [
      'Map the places you visit in a typical week. Pick two destinations besides work and try the journey from each shortlisted address.',
      'Return at the time you usually get home. Check which shops are open and how often your bus runs. Write down one thing that felt easier and one thing you would miss about your current neighbourhood.',
    ],
  },
]

const library = [articles[1], articles[2], articles[0], ...guides]

// Offsets are relative to the card dimensions.
const positions = [
  [0, 0, 0],
  [41, -46, 6],
  [80, -85, 12],
  [105, 0, 5],
  [75, 83, -10],
  [37, 44, -7],
]

export default function Resources() {
  const reduced = useReducedMotion()
  const dialog = useRef(null)
  const [current, setCurrent] = useState(0)
  const [article, setArticle] = useState(null)
  const [query, setQuery] = useState('')
  const [saved, setSaved] = useState([])
  const [onlySaved, setOnlySaved] = useState(false)
  const matches = library.filter(item =>
    (!onlySaved || saved.includes(item)) &&
    [item.title, item.summary].join(' ').toLowerCase().includes(query.trim().toLowerCase())
  )

  function openLibrary(savedOnly = false) {
    setOnlySaved(savedOnly)
    setQuery('')
    setArticle(null)
    dialog.current.showModal()
  }

  function read(item) {
    setArticle(item)
    dialog.current.scrollTop = 0
    dialog.current.showModal()
  }

  function turn(step) {
    setCurrent(index => (index + step + library.length) % library.length)
  }

  return (
    <section id="resources" aria-labelledby="resources-heading"
      className="relative isolate grid overflow-hidden bg-[#f9f8f0] text-[#10112b] md:min-h-[min(100svh,72vw)] md:grid-cols-[46%_54%]">
      <motion.header className="z-10 flex flex-col items-start justify-center px-[7vw] py-12 md:py-[6vw] md:pr-0"
        initial={reduced ? false : { opacity: 0, y: 32 }} whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }} transition={{ duration: 0.65 }}>
        <div className="mb-10 flex gap-2 text-sm md:mb-[4vw]">
          <button className="cursor-pointer rounded-full border border-black/15 px-4 py-1.5 hover:bg-white" onClick={() => openLibrary()}>All articles</button>
          <button className="cursor-pointer rounded-full border border-black/15 px-4 py-1.5 hover:bg-white" onClick={() => openLibrary(true)}>Saved ({saved.length})</button>
        </div>
        <h2 id="resources-heading" className="mb-5 text-xs font-semibold tracking-[0.24em] uppercase">Blog &amp; Resources</h2>
        <p className="text-[clamp(62px,7.8vw,160px)] leading-[0.94] tracking-[-0.078em]">
          Homes.<br />Tours.<br />Moves.<br />Places.
        </p>
        <p className="mt-6 max-w-[31ch] text-[clamp(16px,1.35vw,26px)] leading-snug text-black/70">
          From your first viewing to your first night in a new home, find a guide for every step.
        </p>
        <div className="mt-7 flex items-center gap-2">
          <button onClick={() => openLibrary()} className="flex cursor-pointer items-center gap-8 rounded-full border border-black/20 px-5 py-3 text-sm hover:bg-white">
            Search guides
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <circle cx="10" cy="10" r="7" /><path d="m15 15 6 6" />
            </svg>
          </button>
          {[-1, 1].map(step => (
            <button key={step} aria-label={step < 0 ? 'Previous guide' : 'Next guide'} onClick={() => turn(step)}
              className="size-11 cursor-pointer rounded-full bg-white text-xl shadow-sm transition-colors hover:bg-sky-100">
              {step < 0 ? '←' : '→'}
            </button>
          ))}
        </div>
      </motion.header>

      <motion.div className="relative h-[92vw] overflow-hidden md:h-auto md:overflow-visible"
        initial={reduced ? false : { opacity: 0, x: '24%', rotate: 6 }}
        whileInView={{ opacity: 1, x: 0, rotate: 0 }} viewport={{ once: true, amount: 0.2 }}
        transition={{ duration: 1, ease: [0.22, 1, 0.36, 1] }}>
        {library.map((item, index) => {
          const slot = (index - current + library.length) % library.length
          const [x, y, rotate] = positions[slot]
          const front = slot === 0
          const liked = saved.includes(item)
          return (
            <motion.article key={item.title} initial={false}
              animate={{ x: x + '%', y: y + '%', rotate }}
              transition={{ duration: reduced ? 0 : 0.72, ease: [0.22, 1, 0.36, 1] }}
              style={{ zIndex: 6 - Math.min(slot, library.length - slot) }}
              className="group absolute top-1/2 left-[5%] w-[65%] -translate-y-1/2 rounded-[1.3em] bg-white p-[1.5%] shadow-[0_14px_55px_#1916321a] md:left-0 md:w-[62%]">
              <button tabIndex={front ? 0 : -1} onClick={() => front ? read(item) : setCurrent(index)}
                className="block w-full cursor-pointer rounded-xl text-left">
                <span className="block aspect-[1.95] overflow-hidden rounded-xl">
                  <img src={item.image} alt={item.alt} loading="lazy" className="size-full object-cover motion-safe:transition-transform motion-safe:duration-700 motion-safe:group-hover:scale-105" />
                </span>
                <span className="block px-[4%] py-[5%] pr-10">
                  <span className="block text-[clamp(17px,1.75vw,36px)] leading-tight font-semibold tracking-[-0.045em]">{item.title}</span>
                  <span className="mt-3 block text-[clamp(12px,1vw,20px)] text-black/65">{front ? 'Read article ↗' : 'View guide'}</span>
                </span>
              </button>
              <button aria-label={'Save ' + item.title} aria-pressed={liked} tabIndex={front ? 0 : -1}
                onClick={() => setSaved(liked ? saved.filter(entry => entry !== item) : [...saved, item])}
                className="absolute right-[5%] bottom-[8%] grid size-8 cursor-pointer place-items-center rounded-full bg-indigo-50 text-xl text-indigo-600 hover:bg-indigo-100">
                {liked ? '♥' : '♡'}
              </button>
            </motion.article>
          )
        })}
      </motion.div>
      <dialog ref={dialog} aria-label={article?.title ?? 'Article library'} data-lenis-prevent=""
        className="m-auto max-h-[85svh] w-[min(92vw,640px)] rounded-3xl bg-[#f9f8f0] p-6 text-inherit backdrop:bg-ink/60 sm:p-10">
        <form method="dialog" className="mb-5 flex justify-end"><button className="cursor-pointer underline">Close ×</button></form>
        {article ? (
          <>
            <h3 className="resources-title text-4xl">{article.title}</h3>
            <img src={article.image} alt={article.alt} className="mt-5 aspect-video w-full rounded-xl object-cover" />
            {article.paragraphs.map(text => <p className="mt-5" key={text}>{text}</p>)}
            <button className="resources-pill" onClick={() => openLibrary()}>All articles</button>
          </>
        ) : (
          <>
            <h3 className="resources-title text-4xl">{onlySaved ? 'Saved guides' : 'All articles'}</h3>
            <input type="search" aria-label="Search guides" placeholder="Search guides" value={query} onChange={e => setQuery(e.target.value)}
              className="my-5 w-full rounded-full border border-black/25 bg-white px-5 py-3" />
            {matches.map(item => (
              <button key={item.title} onClick={() => read(item)} className="flex w-full cursor-pointer items-center gap-4 border-t border-black/15 py-4 text-left hover:underline">
                <img src={item.image} alt="" className="size-16 rounded-lg object-cover" />
                <span><strong className="block">{item.title}</strong>{item.summary}</span>
              </button>
            ))}
            {!matches.length && <p>{onlySaved && !saved.length ? 'Tap the heart on a guide to save it here.' : 'No matching guides.'}</p>}
          </>
        )}
      </dialog>
    </section>
  )
}
