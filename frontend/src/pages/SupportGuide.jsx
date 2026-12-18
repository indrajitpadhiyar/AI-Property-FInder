import { motion, useReducedMotion, useScroll } from 'motion/react'

const steps = [
  {
    title: 'Narrow your search',
    category: 'Property discovery',
    text: 'Start with the things you can’t change about a home. Pick a neighbourhood, a maximum commute and a budget. Then decide which features you could compromise on.',
    tip: 'Try a specific search like “2 BHK flat for rent in Pune, under ₹30,000 a month, near Hinjawadi.” If you see too few options, change one detail at a time.',
  },
  {
    title: 'Compare listings',
    category: 'Your shortlist',
    text: 'Save the links to two or three homes you like. Compare carpet area, floor, parking and move-in dates. Check whether the advertised price includes maintenance and parking.',
    tip: 'If a listing shows two prices or the photos don’t match the description, copy the link and note the discrepancy. Include both in your support request so we can find the exact listing.',
  },
  {
    title: 'Plan a visit',
    category: 'Property viewings',
    text: 'Confirm availability, the meeting point and who will show you around. Visit at a time that reflects your daily routine so you can judge traffic, noise and natural light.',
    tip: 'Walk through each room with the listing open. Check the water pressure, phone signal and included fittings. Ask which repairs will be completed before you move in.',
  },
  {
    title: 'Get help with a service',
    category: 'Beyond the search',
    text: 'For mortgage questions, tell us the city, approximate property price and where you are in the buying process. For property management, describe the home and whether you need help with tenants, rent or repairs.',
    tip: 'Planning construction? Share the plot size, location and project stage. Mention the decision you need help with, such as comparing estimates or planning a timeline.',
  },
  {
    title: 'Report an issue',
    category: 'Account and website',
    text: 'If you can’t sign in or a page won’t load, tell us which page you were on, what you clicked and what happened next. Include your device, browser and the exact error message if you saw one.',
    tip: 'Use an email address you can access. Leave out passwords, one-time codes and bank details. After submitting the form, keep your reference number for follow-up.',
  },
]

export default function SupportGuide() {
  const reduced = useReducedMotion()
  const { scrollYProgress } = useScroll()

  return (
    <div className="min-h-dvh bg-[#f3f3f1] text-black">
      <title>Support guide | LANDHUB</title>
      {!reduced && <motion.div aria-hidden="true" style={{ scaleX: scrollYProgress }} className="fixed inset-x-0 top-0 z-40 h-0.5 origin-left bg-black" />}
      <main className="mx-auto max-w-[1500px] px-[6%] pt-20">
        <div className="py-14 md:py-20">
          <p className="mb-4 text-xs font-medium tracking-[.18em] uppercase">Property support</p>
          <h1 className="text-[clamp(3rem,7vw,7rem)] leading-none font-semibold tracking-[-.075em]">How can we help?</h1>
          <nav aria-label="Guide topics" className="mt-8 flex flex-wrap gap-x-6 gap-y-3 text-sm">
            {steps.map(({ title }, i) => (
              <a key={title} href={`#step-${i + 1}`} className="underline-offset-4 hover:underline">
                <span className="mr-1 text-black/55">0{i + 1}</span> {title}
              </a>
            ))}
          </nav>
        </div>
        {steps.map(({ title, category, text, tip }, i) => (
          <section key={title} id={`step-${i + 1}`} className="grid scroll-mt-28 grid-cols-[24%_1fr] gap-x-[4%] pb-16 md:grid-cols-[30%_1fr] md:pb-28">
            <div aria-hidden="true" className="sticky top-24 self-start">
              <motion.div
                initial={reduced ? false : { y: 42, opacity: 0 }}
                whileInView={{ y: 0, opacity: 1 }}
                viewport={{ once: true }}
                transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
                className="text-[clamp(3rem,17vw,16rem)] leading-[.84] font-bold tracking-[-.095em] md:text-[min(17vw,16rem)]"
              >0{i + 1}</motion.div>
            </div>
            <motion.div
              initial={reduced ? false : { opacity: 0, y: 28 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6 }}
              className="grid content-start gap-6 border-t-[3px] border-black pt-5 lg:grid-cols-[36%_1fr]"
            >
              <div>
                <h2 className="text-3xl leading-none font-semibold tracking-[-.055em] lg:text-[clamp(2rem,2.7vw,3rem)]">{title}</h2>
                <p className="mt-3 text-sm">{category}</p>
              </div>
              <div className="space-y-6 leading-relaxed text-black/70 lg:text-lg">
                <p>{text}</p>
                <p>{tip}</p>
              </div>
            </motion.div>
          </section>
        ))}
        <div className="flex flex-wrap items-center justify-between gap-6 border-t-[3px] border-black py-16">
          <div>
            <h2 className="text-4xl font-semibold tracking-[-.06em] md:text-6xl">Still need help?</h2>
            <p className="mt-2 text-sm text-black/70">Email us at <a href="mailto:landhub.support@gmail.com" className="underline">landhub.support@gmail.com</a> or send a request below.</p>
          </div>
          <a href="/support/form" className="group inline-flex items-center gap-8 rounded-full bg-black px-7 py-4 text-white hover:bg-ink">
            Open support form <span aria-hidden="true" className="text-xl motion-safe:transition-transform motion-safe:group-hover:translate-x-1">→</span>
          </a>
        </div>
      </main>
    </div>
  )
}
