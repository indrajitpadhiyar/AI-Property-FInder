import { motion, useReducedMotion } from 'motion/react'

const terms = [
  ['Using LANDHUB', 'Use LANDHUB to explore properties, compare listings and ask about real estate services. When you use the site, you agree to follow these terms. If you have a question about them, contact us before you continue.'],
  ['Property listings', 'Prices, availability, photos and floor plans can change. Confirm the address, area, amenities and total cost with the owner or agent. Sending an enquiry through LANDHUB does not reserve a property or lock in a price.'],
  ['Your account', 'Provide accurate details when you register. Keep your password private and use only accounts you have permission to access. If you notice activity you don’t recognise, contact support and leave passwords and verification codes out of your message.'],
  ['Enquiries and visits', 'Give accurate information when requesting a viewing or asking for help. Respect the privacy of owners and occupants. Get permission before visiting a property or sharing photos of its interior.'],
  ['Property services', 'For mortgage, construction or property management enquiries, confirm the scope of work, fees and timelines directly with the provider. Any agreement you make with a provider has its own terms.'],
  ['Responsible use', 'Do not impersonate another person, submit misleading property details, send spam or interfere with the website. Ask for permission before republishing listing photos, descriptions or contact details.'],
]

export default function Terms() {
  const reduced = useReducedMotion()
  return (
    <main className="min-h-dvh bg-linear-to-b from-sky-100 via-sky-50 to-white px-[6%] pt-32 pb-16 sm:pt-40">
      <title>Terms and Conditions | LANDHUB</title>
      <div className="mx-auto max-w-6xl">
        <p className="text-xs font-semibold tracking-[.2em] uppercase">LANDHUB / Website terms</p>
        <h1 className="mt-5 mb-14 text-[clamp(2.7rem,7vw,6.5rem)] leading-none font-semibold tracking-[-.07em]">Terms and Conditions</h1>
        <div className="grid items-start gap-10 lg:grid-cols-[28%_1fr]">
          <nav aria-label="Terms contents" className="rounded-3xl border border-white bg-white/65 p-6 lg:sticky lg:top-28">
            <h2 className="mb-4 text-xl font-semibold tracking-tight">On this page</h2>
            {terms.map(([title], i) => (
              <a key={title} href={`#term-${i + 1}`} className="flex gap-4 py-2 text-sm hover:underline">
                <span className="text-slate-500">0{i + 1}</span>{title}
              </a>
            ))}
          </nav>
          <div>
            {terms.map(([title, body], i) => (
              <motion.section key={title} id={`term-${i + 1}`}
                initial={reduced ? false : { opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}
                transition={{ duration: 0.45 }}
                className="grid scroll-mt-28 grid-cols-[auto_1fr] gap-5 border-t border-ink/30 pt-6 pb-12 sm:gap-10">
                <span aria-hidden="true" className="text-3xl font-semibold tracking-tighter sm:text-5xl">0{i + 1}</span>
                <div>
                  <h2 className="mb-3 text-2xl font-semibold tracking-tight sm:text-3xl">{title}</h2>
                  <p className="leading-7 text-slate-700">{body}</p>
                </div>
              </motion.section>
            ))}
            <div className="flex flex-wrap items-center justify-between gap-5 rounded-3xl bg-ink p-8 text-white">
              <div>
                <h2 className="text-2xl tracking-tight">Questions about these terms?</h2>
                <p className="mt-1 text-sm text-sky-100">Email us at landhub.support@gmail.com</p>
              </div>
              <a href="/support/form" className="support-pill bg-sky-100 text-ink hover:bg-white">Contact support ↗</a>
            </div>
          </div>
        </div>
      </div>
    </main>
  )
}
