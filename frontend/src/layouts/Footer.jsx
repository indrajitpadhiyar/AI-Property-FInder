const newsletterUrl = import.meta.env.VITE_NEWSLETTER_URL
const supportEmail = import.meta.env.VITE_SUPPORT_EMAIL || 'landhub.support@gmail.com'
const year = new Date().getFullYear()

export default function Footer({ isHome = true }) {
  return (
    <footer className="relative z-10 flex min-h-dvh flex-col justify-between gap-16 bg-black px-[6%] pt-[clamp(64px,9vh,140px)] pb-7 text-white">
      <div className="grid gap-12 md:grid-cols-[55%_1fr] md:gap-[12%]">
        <div>
          <h2 className="text-[clamp(26px,2.4vw,52px)] leading-tight tracking-[-0.045em]">
            Subscribe to our Newsletter!
          </h2>
          <form action={newsletterUrl} method="post" className="mt-5 flex items-center border-b border-white/60 focus-within:border-sky-200">
            <input name="email" type="email" autoComplete="email" required aria-label="Email address"
              disabled={!newsletterUrl} placeholder="Email address"
              className="min-w-0 flex-1 bg-transparent py-4 text-lg outline-none placeholder:text-white/75" />
            <button type="submit" aria-label="Subscribe" disabled={!newsletterUrl}
              className="cursor-pointer px-2 text-3xl hover:text-sky-200 disabled:cursor-not-allowed">→</button>
          </form>
          {!newsletterUrl && <p className="mt-3 text-sm text-white/65">Newsletter signup coming soon.</p>}
        </div>
        <nav aria-label="Footer" className="flex items-start justify-between gap-6">
          <div className="flex flex-col gap-2 text-[clamp(22px,2vw,42px)] leading-tight tracking-tight [&_a:hover]:text-sky-200">
            <a href="/#home">Home</a>
            <a href="/#services">Services</a>
            <a href="/#resources">Blog &amp; Resources</a>
            <a href="/support">Support Documentation</a>
          </div>
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="shrink-0 cursor-pointer pt-1 text-sm hover:underline"
          >
            Back to top ↑
          </button>
        </nav>
      </div>
      <div>
        <a href="/#home" aria-label="LANDHUB home" className="block w-full md:w-[61%]">
          {isHome ? (
            <svg viewBox="5 41 590 112" aria-hidden="true" className="w-full fill-current">
              <use href="#landhub-title" fillRule="evenodd" />
            </svg>
          ) : (
            <span className="block text-[clamp(3.2rem,11vw,8.5rem)] leading-[0.85] font-black tracking-[-0.09em] [-webkit-text-stroke:1px]">
              LANDHUB
            </span>
          )}
        </a>
        <div className="mt-8 flex flex-wrap justify-between gap-3 border-t border-white/25 pt-5 text-sm text-white/70">
          <span>© {year} LANDHUB. All rights reserved.</span>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
            <a href="/terms-and-conditions" className="hover:text-sky-200">Terms and Conditions</a>
            <a href="/privacy-policy" className="hover:text-sky-200">Privacy Policy</a>
            <a href="/support" className="hover:text-sky-200">Support Documentation</a>
            <a href="/support/form" className="hover:text-sky-200">Contact Support</a>
            <a href={`mailto:${supportEmail}`} className="break-all hover:text-sky-200">{supportEmail}</a>
          </div>
        </div>
      </div>
    </footer>
  )
}
