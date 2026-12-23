const newsletterUrl = import.meta.env.VITE_NEWSLETTER_URL
const supportEmail = import.meta.env.VITE_SUPPORT_EMAIL || 'landhub.support@gmail.com'
const facebookUrl = import.meta.env.VITE_FACEBOOK_URL || 'https://www.facebook.com/landhub'
const xUrl = import.meta.env.VITE_X_URL || 'https://x.com/landhub'
const instagramUrl = import.meta.env.VITE_INSTAGRAM_URL || 'https://www.instagram.com/landhub'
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

          {/* About & Contact Content */}
          <div className="mt-10 max-w-xl space-y-4">
            <p className="text-sm leading-relaxed text-white/75 sm:text-base">
              LandHub is India&apos;s AI-powered property discovery and 3D virtual tour platform—helping buyers, renters, and owners connect directly with verified listings, nearby landmark insights, and instant real-time chat.
            </p>
            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-white/80">
              <a href={`mailto:${supportEmail}`} className="hover:text-sky-200">
                Email: {supportEmail}
              </a>
              <a href="/support/form" className="hover:text-sky-200">
                Help Desk &amp; Inquiries →
              </a>
            </div>

            {/* Social Media Links */}
            <div className="pt-2">
              <p className="mb-3 text-xs font-semibold tracking-[0.18em] text-white/55 uppercase">
                Connect With Us
              </p>
              <div className="flex flex-wrap items-center gap-3">
                <a
                  href={facebookUrl}
                  target="_blank"
                  rel="noreferrer"
                  aria-label="LandHub on Facebook"
                  className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/5 px-4 py-2 text-xs font-semibold text-white transition hover:border-sky-300/60 hover:bg-sky-400/15 hover:text-sky-200"
                >
                  <svg viewBox="0 0 24 24" className="size-4 fill-current" aria-hidden="true">
                    <path d="M13.5 22v-8h2.7l.4-3h-3.1V9.1c0-.9.3-1.5 1.6-1.5h1.6V5c-.3 0-1.3-.1-2.4-.1-2.4 0-4 1.4-4 4.1V11H8v3h2.3v8h3.2Z" />
                  </svg>
                  Facebook
                </a>
                <a
                  href={xUrl}
                  target="_blank"
                  rel="noreferrer"
                  aria-label="LandHub on X"
                  className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/5 px-4 py-2 text-xs font-semibold text-white transition hover:border-sky-300/60 hover:bg-sky-400/15 hover:text-sky-200"
                >
                  <svg viewBox="0 0 24 24" className="size-4 fill-current" aria-hidden="true">
                    <path d="M18.2 2.25h3.3l-7.2 8.23L22.8 21.75h-6.64l-5.2-6.8-5.95 6.8H1.7l7.7-8.8L1.2 2.25h6.8l4.7 6.21 5.5-6.21Zm-1.16 17.52h1.83L7.02 4.13H5.06l11.98 15.64Z" />
                  </svg>
                  X (Twitter)
                </a>
                <a
                  href={instagramUrl}
                  target="_blank"
                  rel="noreferrer"
                  aria-label="LandHub on Instagram"
                  className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/5 px-4 py-2 text-xs font-semibold text-white transition hover:border-sky-300/60 hover:bg-sky-400/15 hover:text-sky-200"
                >
                  <svg viewBox="0 0 24 24" className="size-4 fill-none stroke-current" strokeWidth="1.9" aria-hidden="true">
                    <rect x="3" y="3" width="18" height="18" rx="5" />
                    <circle cx="12" cy="12" r="4" />
                    <circle cx="17.5" cy="6.5" r="1" className="fill-current stroke-none" />
                  </svg>
                  Instagram
                </a>
              </div>
            </div>
          </div>
        </div>
        <nav aria-label="Footer" className="flex items-start justify-between gap-6">
          <div className="flex flex-col gap-2 text-[clamp(22px,2vw,42px)] leading-tight tracking-tight [&_a:hover]:text-sky-200">
            <a href="/#home">Home</a>
            <a href="/#services">Services</a>
            <a href="/properties">Properties</a>
            <a href="/post-property">Post Property</a>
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
