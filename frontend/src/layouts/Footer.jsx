import { useRef } from 'react'

const newsletterUrl = import.meta.env.VITE_NEWSLETTER_URL
const supportEmail = import.meta.env.VITE_SUPPORT_EMAIL || 'support@landhub.example'
const year = new Date().getFullYear()

function PolicyDialog({ title, children }) {
  const dialog = useRef(null)
  return (
    <>
      <button type="button" aria-haspopup="dialog" className="cursor-pointer hover:text-sky-200"
        onClick={() => dialog.current.showModal()}>{title}</button>
      <dialog ref={dialog} aria-label={title} data-lenis-prevent
        className="m-auto max-h-[85svh] w-[min(90vw,32rem)] space-y-5 rounded-2xl bg-sky-50 p-8 text-base text-ink backdrop:bg-black/70">
        <h2 className="text-3xl tracking-tight">{title}</h2>
        {children}
        <a className="block break-all underline" href={`mailto:${supportEmail}`}>{supportEmail}</a>
        <form method="dialog"><button className="support-pill bg-ink text-white">Close</button></form>
      </dialog>
    </>
  )
}

export default function Footer() {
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
            <a href="#home">Home</a>
            <a href="#services">Services</a>
            <a href="#resources">Blog &amp; Resources</a>
          </div>
          <a href="#home" className="shrink-0 pt-1 text-sm hover:underline">Back to top ↑</a>
        </nav>
      </div>
      <div>
        <a href="#home" aria-label="LANDHUB home" className="block w-full md:w-[61%]">
          <svg viewBox="5 41 590 112" aria-hidden="true" className="w-full fill-current">
            <use href="#landhub-title" fillRule="evenodd" />
          </svg>
        </a>
        <div className="mt-8 flex flex-wrap justify-between gap-3 border-t border-white/25 pt-5 text-sm text-white/70">
          <span>© {year} LANDHUB. All rights reserved.</span>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
            <PolicyDialog title="Terms and Conditions">
              <p>Use LANDHUB to explore homes and services. Prices and availability can change. Confirm details with the owner or agent before making a commitment.</p>
              <p>Keep your login details private and use only accounts you have permission to access. Contact support with questions about these terms.</p>
            </PolicyDialog>
            <a href="#support" className="hover:text-sky-200">Support</a>
            <PolicyDialog title="Privacy Policy">
              <p>When you sign in, LANDHUB sends your login details to its authentication service to verify your account.</p>
              <p>When newsletter signup is available, subscribing sends your email address to the newsletter service. For privacy questions or requests about your information, email support.</p>
            </PolicyDialog>
            <a href={`mailto:${supportEmail}`} className="break-all hover:text-sky-200">{supportEmail}</a>
          </div>
        </div>
      </div>
    </footer>
  )
}
