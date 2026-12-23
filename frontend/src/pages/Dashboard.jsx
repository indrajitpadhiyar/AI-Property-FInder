import residence from '../assets/images/HeroSectionAssets/Modern_Luxury_Residence_with_Lush_Gardens.png'

const paths = {
  home: 'M2 11 12 2l10 9M4 9v12h6v-7h4v7h6V9',
  chart: 'M4 21v-7h2v7zM11 21V8h2v13zM18 21V2h2v19z',
  email: 'M2 5h20v14H2zM2 5l10 8 10-8',
  shield: 'M12 2 3 6v6q0 6 9 10 9-4 9-10V6zM8 12l3 3 5-6',
  bolt: 'M14 1 4 14h7l-1 9 10-13h-7z',
  plus: 'M4 12h16M12 4v16',
  search: 'M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0ZM15 15l6 6',
  layers: 'M2 7l10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5',
  clock: 'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0ZM12 6v6l4 2',
  help: 'M3 16v-5a9 9 0 0 1 18 0v6q0 5-8 5M3 11h4v7H3zM21 11h-4v7h4z',
  link: 'M14 4h6v6M20 4l-9 9M10 5H4v15h15v-6',
  next: 'M9 5l7 7-7 7',
}

function Icon({ name, className = 'size-5' }) {
  if (name === 'google') return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
              <path fill="#EA4335" d="M12 10.2v3.9h5.4c-.2 1.2-.9 2.3-2 3l3.2 2.5c1.9-1.7 3-4.3 3-7.4 0-.7-.1-1.4-.2-2H12Z" />
              <path fill="#34A853" d="M12 22c2.7 0 5-.9 6.6-2.4l-3.2-2.5c-.9.6-2 .9-3.4.9-2.6 0-4.8-1.8-5.6-4.2l-3.3 2.5C4.8 19.8 8.1 22 12 22Z" />
              <path fill="#FBBC05" d="M6.4 13.8c-.2-.6-.3-1.2-.3-1.8s.1-1.2.3-1.8L3.1 7.7C2.4 9 2 10.5 2 12s.4 3 1.1 4.3l3.3-2.5Z" />
              <path fill="#4285F4" d="M12 6c1.5 0 2.8.5 3.8 1.5l2.8-2.8C17 3.1 14.7 2 12 2 8.1 2 4.8 4.2 3.1 7.7l3.3 2.5C7.2 7.8 9.4 6 12 6Z" />
    </svg>
  )
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d={paths[name]} />
    </svg>
  )
}

function Badge({ name }) {
  return <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-blue-50 text-blue-600 xl:size-12"><Icon name={name} className="size-7" /></span>
}

export default function Dashboard({ user, savedCount = 0, inquiryCount = 0, selectTab }) {
  const google = user.authProvider === 'google'
  const actions = [
    ['plus', 'Post a Property', '/post-property'],
    ['search', 'Browse Properties', '/properties'],
    ['layers', 'Manage My Properties'],
  ]
  return (
    <div className="grid min-w-0 grid-cols-1 gap-4 xl:gap-5">
      <div className="account-card relative isolate flex min-h-40 flex-wrap items-center justify-between gap-4 overflow-hidden bg-linear-to-br from-white from-35% to-blue-50 p-6 xl:px-10 xl:py-8">
        <img src={residence} alt="" className="absolute top-2 right-[18%] -z-10 hidden w-[36%] mask-x-from-50% opacity-80 sm:block" />
        <div className="min-w-0 wrap-anywhere sm:max-w-[52%]">
          <p className="font-bold text-blue-600">WELCOME BACK &#128075;</p>
          <h1 className="my-1 text-3xl font-bold tracking-tight xl:text-4xl">{user.username}</h1>
          <p className="text-slate-600">{user.email}</p>
        </div>
        <a href="/post-property" className="rounded-full bg-blue-600 px-5 py-3 font-semibold text-white hover:bg-blue-700">+ Post Property FREE</a>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        {['Saved Properties', 'Active Inquiries'].map((label, index) => (
          <button key={label} onClick={() => selectTab(index ? 'inquiries' : 'saved')} className="account-card flex cursor-pointer items-center gap-4 p-4 text-left hover:bg-blue-50 xl:p-6">
            <Badge name={index ? 'chart' : 'home'} />
            <span className="text-sm text-slate-600">{label}<strong className="mt-1 block text-3xl text-slate-950">{index ? inquiryCount : savedCount}</strong></span>
          </button>
        ))}
        <div className="account-card flex flex-wrap items-center gap-3 p-4 xl:p-5">
          <Badge name={google ? 'google' : 'email'} />
          <p className="text-sm text-slate-600">Sign-in Method<strong className="mt-1 block text-xl text-slate-950">{google ? 'Google' : 'Email'}</strong></p>
          <span className="rounded-full bg-green-100 px-2 py-1 text-xs text-green-800 xl:ml-auto">Connected</span>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-[1.7fr_1fr]">
        <div className="account-card flex flex-col justify-between gap-7 p-5 xl:p-6">
          <div className="flex flex-wrap items-center gap-3">
            <Badge name="shield" />
            <div className="grow">
              <h2 className="text-lg font-bold">Account Status</h2>
              <p className="text-sm text-slate-600">Your account is active.</p>
            </div>
            <button className="account-pill" onClick={() => selectTab('verification')}>View Verification</button>
          </div>
          <ol className="relative mb-2 grid grid-cols-3 text-center text-xs before:absolute before:inset-x-1/6 before:top-3 before:h-0.5 before:bg-slate-300 sm:text-sm">
            {[google ? 'Email Verified' : 'Email Active', 'Phone (Optional)', 'ID Verification'].map((label, i) => (
              <li key={label} className="relative">
                <span className={i ? 'account-step border-slate-300 bg-white' : 'account-step border-green-500 bg-green-500 text-white'}>{!i && <>&#10003;</>}</span>
                {label}
              </li>
            ))}
          </ol>
        </div>
        <div className="account-card px-5 py-4">
          <h2 className="mb-1 flex items-center gap-3 text-lg font-bold"><Icon name="bolt" className="size-6 text-blue-600" />Quick Actions</h2>
          {actions.map(([icon, label, href]) => {
            const Tag = href ? 'a' : 'button'
            return (
              <Tag key={label} href={href} onClick={href ? undefined : () => selectTab('properties')} className="flex w-full cursor-pointer items-center gap-3 border-b border-slate-100 py-3 text-left text-sm font-medium last:border-0 hover:text-blue-600 xl:gap-6 xl:px-3">
                <Icon name={icon} />{label}<Icon name="next" className="ml-auto size-4" />
              </Tag>
            )
          })}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-[1.3fr_1fr]">
        <div className="account-card p-5 text-center">
          <h2 className="flex items-center gap-4 text-lg font-bold"><Icon name="clock" />Recent Activity</h2>
          <div className="mx-auto my-4 grid h-14 w-24 place-items-center rounded-full bg-blue-50">
            <Icon name="home" className="size-11 text-blue-300" />
          </div>
          <p className="font-semibold">No recent activity yet.</p>
          <p className="mt-1 text-sm text-slate-600">Your property views, inquiries and bids will appear here.</p>
        </div>
        <div className="account-card relative isolate p-5 xl:px-9">
          <h2 className="flex items-center gap-4 text-lg font-bold"><Icon name="help" className="size-6" />Need Help?</h2>
          <p className="ml-10 text-sm text-slate-600">Get support, report an issue or ask anything.</p>
          <a href="/support/form" className="account-pill mt-10">Contact Support <Icon name="link" className="size-4" /></a>
          <svg viewBox="0 0 130 90" aria-hidden="true" className="absolute right-5 bottom-5 -z-10 w-1/4 text-blue-100" fill="currentColor">
            <path d="M60 4h46q20 0 20 20v22q0 20-20 20H83L66 82V66h-6q-22 0-22-20V24Q38 4 60 4M14 54h10q13 0 13 13T24 80h-5l-7 7v-7Q1 80 1 67t13-13"/>
            <path d="M62 28h40v12H62" stroke="#90bbff" strokeWidth="5" strokeLinecap="round"/>
          </svg>
        </div>
      </div>
    </div>
  )
}
