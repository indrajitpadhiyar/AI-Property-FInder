import { useState } from 'react'
import photo from '../assets/1643389.jpg'
import { apiUrl } from '../lib/auth'

const field = 'mt-2 block w-full rounded-xl border border-ink/20 bg-white px-4 py-3 text-base font-normal focus:outline-2 focus:outline-sky-700'

export default function SupportPage({ session }) {
  const [pending, setPending] = useState(false)
  const [status, setStatus] = useState('')

  async function submit(event) {
    event.preventDefault()
    const form = event.currentTarget
    setPending(true)
    setStatus('')
    try {
      const response = await fetch(apiUrl('/api/support'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(Object.fromEntries(new FormData(form))),
      })
      if (response.status === 429) return setStatus('Too many requests. Please try again in 15 minutes.')
      if (response.status === 400) return setStatus('Check your email and fill in every field.')
      if (response.status !== 201) throw new Error('Submission failed')
      const { id } = await response.json()
      form.reset()
      setStatus('Request received. Your reference number is ' + id + '.')
    } catch {
      setStatus('We couldn’t confirm your request. Please try again later.')
    } finally {
      setPending(false)
    }
  }

  return (
    <main className="min-h-dvh bg-sky-50 px-[5%] pb-12">
      <title>Support form | LANDHUB</title>
      <div className="mx-auto max-w-6xl pt-28 pb-5">
        <a href="/support" className="text-sm hover:underline">&larr; Back to guide</a>
      </div>
      <div className="mx-auto grid max-w-6xl overflow-hidden rounded-3xl bg-white shadow-xl shadow-sky-950/5 md:grid-cols-[45%_1fr]">
        <aside className="flex flex-col bg-ink text-white">
          <div className="space-y-6 p-7 lg:p-12">
            <p className="text-sm tracking-widest text-sky-200 uppercase">Landhub support</p>
            <h1 className="text-5xl leading-none tracking-[-0.055em] lg:text-7xl">How can we help?</h1>
            <p className="leading-relaxed text-sky-50">Ask about a listing, get help with your account or tell us which property service you’re interested in.</p>
            <div className="border-t border-white/20 pt-5">
              <h2 className="text-xl">What to include</h2>
              <p className="mt-2 text-white/80">For a property question, include the listing link or address. For a technical issue, describe what happened and any error you saw.</p>
            </div>
          </div>
          <img src={photo} alt="" className="hidden h-44 w-full grow object-cover md:block" />
        </aside>
        <form onSubmit={submit} className="self-center p-7 lg:p-12">
          <h2 className="text-3xl tracking-tight">Send a request</h2>
          <p className="mt-2 text-sm text-ink/70">All fields are required. Use an email where we can reach you.</p>
          <fieldset disabled={pending} className="mt-7 grid gap-5 text-sm font-medium">
            <label>Full name<input className={field} name="name" defaultValue={session?.user?.username || ''} autoComplete="name" maxLength={100} required /></label>
            <label>Email address<input className={field} type="email" name="email" defaultValue={session?.user?.email || ''} autoComplete="email" maxLength={254} required /></label>
            <label>Subject<input className={field} name="subject" maxLength={150} required /></label>
            <label>Message<textarea className={field} name="message" rows={5} maxLength={2000} required placeholder="Please leave out passwords and payment details." /></label>
            <button className="cursor-pointer rounded-full bg-ink px-6 py-4 text-white hover:bg-sky-900 disabled:opacity-60">{pending ? 'Sending…' : 'Send request ↗'}</button>
          </fieldset>
          <p role="status" className="mt-3 break-words text-sm">{status}</p>
        </form>
      </div>
    </main>
  )
}
