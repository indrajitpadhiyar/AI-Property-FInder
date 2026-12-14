import './Support.css'
import { useRef, useState } from 'react'
import mortgage from '../../assets/323780.jpg'
import management from '../../assets/1643389.jpg'
import construction from '../../assets/8961065.jpg'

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
    <section id="support" aria-labelledby="support-heading" className="support">
      <header>
        <h2 id="support-heading">
          Support<br />Beyond Buying<br />and Selling
        </h2>
        <div>
          <p>
            The real estate market never stands still. From financing your first home to managing a rental or building from scratch, FIND can help.
          </p>
          <button type="button" onClick={() => showDetails(null)} className="support-action">
            Explore services ↗
          </button>
        </div>
      </header>
      <div className="support-cards">
        {options.map(option => (
          <button key={option.title} type="button" onClick={() => showDetails(option)}
            className="support-card">
            <img src={option.photo} alt="" loading="lazy" />
            <span className="support-shade" />
            <span className="support-title">{option.title}</span>
            <span className="support-more">Learn More ↗</span>
          </button>
        ))}
      </div>
      <dialog ref={dialog} aria-label={selected?.title ?? 'Support services'}>
        {(selected ? [selected] : options).map(option => (
          <div key={option.title}>
            <h3>{option.title}</h3>
            <p>{option.detail}</p>
          </div>
        ))}
        <form method="dialog"><button className="support-action">Close</button></form>
      </dialog>
    </section>
  )
}
