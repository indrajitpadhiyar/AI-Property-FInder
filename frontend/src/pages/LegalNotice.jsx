import { motion, useReducedMotion } from 'motion/react'

const supportEmail = import.meta.env.VITE_SUPPORT_EMAIL || 'landhub.support@gmail.com'

const sections = [
  [
    'Information we collect',
    'When you create an account or sign in with Google, we collect your username, email address, and (for Google sign-in) your Google account identifier and profile photo. When you submit a support request, we collect the name, email, subject, and message you provide.',
  ],
  [
    'How we use your information',
    'We use your account information to authenticate your session, personalize your experience across LANDHUB, and respond to property or technical support enquiries. We do not sell your personal information to third parties.',
  ],
  [
    'Google Sign-In & third-party auth',
    'If you choose Continue with Google, LANDHUB receives your verified email address, display name, and profile picture from Google OAuth 2.0 solely to create or link your LANDHUB account. You can manage or set a local password anytime from your Account page.',
  ],
  [
    'Data security & retention',
    'Local passwords are hashed with scrypt and a per-user salt before storage. Authentication tokens expire automatically after 1 hour. We retain your account and support records only as long as needed to provide the service.',
  ],
  [
    'Your choices & contact',
    `You can update your username or password from your Account page, or request account deletion and privacy assistance by emailing ${supportEmail}.`,
  ],
]

export default function LegalNotice() {
  const reduced = useReducedMotion()

  return (
    <main className="min-h-dvh bg-linear-to-b from-sky-100 via-sky-50 to-white px-[6%] pt-32 pb-16 sm:pt-40">
      <title>Privacy Policy | LANDHUB</title>
      <div className="mx-auto max-w-6xl">
        <p className="text-xs font-semibold tracking-[.2em] uppercase">LANDHUB / Privacy</p>
        <h1 className="mt-5 mb-14 text-[clamp(2.7rem,7vw,6.5rem)] leading-none font-semibold tracking-[-.07em]">
          Privacy Policy
        </h1>
        <div className="grid items-start gap-10 lg:grid-cols-[28%_1fr]">
          <nav aria-label="Privacy policy contents" className="rounded-3xl border border-white bg-white/65 p-6 lg:sticky lg:top-28">
            <h2 className="mb-4 text-xl font-semibold tracking-tight">On this page</h2>
            {sections.map(([title], i) => (
              <a key={title} href={`#privacy-${i + 1}`} className="flex gap-4 py-2 text-sm hover:underline">
                <span className="text-slate-500">0{i + 1}</span>
                {title}
              </a>
            ))}
          </nav>
          <div>
            {sections.map(([title, body], i) => (
              <motion.section
                key={title}
                id={`privacy-${i + 1}`}
                initial={reduced ? false : { opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.45 }}
                className="grid scroll-mt-28 grid-cols-[auto_1fr] gap-5 border-t border-ink/30 pt-6 pb-12 sm:gap-10"
              >
                <span aria-hidden="true" className="text-3xl font-semibold tracking-tighter sm:text-5xl">
                  0{i + 1}
                </span>
                <div>
                  <h2 className="mb-3 text-2xl font-semibold tracking-tight sm:text-3xl">{title}</h2>
                  <p className="leading-7 text-slate-700">{body}</p>
                </div>
              </motion.section>
            ))}
            <div className="flex flex-wrap items-center justify-between gap-5 rounded-3xl bg-ink p-8 text-white">
              <div>
                <h2 className="text-2xl tracking-tight">Privacy questions or data requests?</h2>
                <p className="mt-1 text-sm text-sky-100">Reach us at {supportEmail}</p>
              </div>
              <a href="/support/form" className="support-pill bg-sky-100 text-ink hover:bg-white">
                Contact support ↗
              </a>
            </div>
          </div>
        </div>
      </div>
    </main>
  )
}
