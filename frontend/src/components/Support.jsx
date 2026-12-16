import { useRef, useState } from 'react'
import mortgage from '../assets/323780.jpg'
import management from '../assets/1643389.jpg'
import construction from '../assets/8961065.jpg'

const options = [
  {
    title: 'Mortgage Services',
    photo: mortgage,
    detail: 'Compare home loan options, estimate monthly payments and prepare the documents for your application.',
  },
  {
    title: 'Property Management',
    photo: management,
    detail: 'Get help finding tenants, coordinating repairs and keeping track of rent and lease renewals.',
  },
  {
    title: 'Construction and Real Estate Development',
    photo: construction,
    detail: 'Plan a new build with guidance on site selection, project budgets, contractor selection and construction milestones.',
  },
]

export default function Support() {
  const dialog = useRef(null)
  const [selected, setSelected] = useState(null)

  function showDetails(option) {
    setSelected(option)
    dialog.current.showModal()
  }

  return (
    <section id="support" aria-labelledby="support-heading" className="flex min-h-svh flex-col justify-center gap-[clamp(36px,6svh,90px)] bg-black px-[5%] py-[clamp(48px,6svh,96px)] text-white">
      <header className="grid grid-cols-1 gap-7 md:grid-cols-[46%_1fr] md:gap-0">
        <h2 className="text-[clamp(40px,min(5vw,9svh),100px)] leading-[0.95] tracking-[-0.065em]" id="support-heading">
          Support<br />Beyond Buying<br />and Selling
        </h2>
        <div className="support-stack gap-6">
          <p className="max-w-[39ch] text-[clamp(17px,1.55vw,34px)] leading-[1.15] tracking-tight">
            The real estate market never stands still. From financing your first home to managing a rental or building from scratch, LANDHUB can help.
          </p>
          <button type="button" onClick={() => showDetails(null)} className="support-pill bg-[#dff5ff] text-black hover:bg-white">
            Explore services ↗
          </button>
        </div>
      </header>
      <div className="flex flex-col gap-3.5 md:flex-row md:gap-[1.25vw]">
        {options.map(option => (
          <button key={option.title} type="button" onClick={() => showDetails(option)}
            className="support-stack group relative isolate h-[300px] min-w-0 flex-none cursor-pointer overflow-hidden p-6 text-left
              transition-[flex-grow] duration-700 ease-[cubic-bezier(.22,1,.36,1)] motion-reduce:transition-none
              md:h-[clamp(340px,min(30vw,52svh),680px)] md:flex-1 md:p-[2.5vw] md:hover:grow-[1.4] md:focus-visible:grow-[1.4]">
            <img className="absolute top-0 left-1/2 -z-2 h-full w-full max-w-none -translate-x-1/2 object-cover md:w-[37vw]" src={option.photo} alt="" loading="lazy" />
            <span className="absolute inset-0 -z-1 bg-[linear-gradient(#000a,#0002,#0009)]" />
            <span className="max-w-[11ch] text-[32px] leading-none tracking-[-0.055em] md:text-[clamp(24px,2.65vw,60px)]">{option.title}</span>
            <span className="support-pill border border-[#fffd] group-hover:bg-white group-hover:text-black group-focus-visible:bg-white group-focus-visible:text-black">Learn More ↗</span>
          </button>
        ))}
      </div>
      <dialog className="m-auto max-h-[85svh] w-[min(90vw,32rem)] rounded-2xl bg-[#f0f9ff] p-8 text-ink backdrop:bg-[#000b]" ref={dialog} aria-label={selected?.title ?? 'Support services'}>
        {(selected ? [selected] : options).map(option => (
          <div className="mb-6" key={option.title}>
            <h3 className="mb-2 text-2xl leading-[1.1]">{option.title}</h3>
            <p>{option.detail}</p>
          </div>
        ))}
        <form method="dialog"><button className="support-pill bg-ink text-white">Close</button></form>
      </dialog>
    </section>
  )
}
