import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'

export default function ModernSelect({
  value,
  onChange,
  options,
  ariaLabel,
  className = '',
  buttonClassName = '',
}) {
  const [open, setOpen] = useState(false)
  const containerRef = useRef(null)
  const reduced = useReducedMotion()
  const activeOption = options.find((opt) => opt.value === value) || options[0]

  useEffect(() => {
    if (!open) return undefined
    function handleOutside(event) {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setOpen(false)
      }
    }
    function handleEscape(event) {
      if (event.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', handleOutside)
    document.addEventListener('keydown', handleEscape)
    return () => {
      document.removeEventListener('mousedown', handleOutside)
      document.removeEventListener('keydown', handleEscape)
    }
  }, [open])

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={ariaLabel}
        className={`flex w-full cursor-pointer items-center justify-between gap-3 border bg-white px-4 py-3 text-sm font-medium text-ink shadow-xs transition ${
          open ? 'border-sky-600 ring-2 ring-sky-600/20' : 'border-ink/20 hover:border-ink/40'
        } ${buttonClassName}`}
      >
        <span>{activeOption?.label}</span>
        <svg
          viewBox="0 0 24 24"
          className={`size-4 shrink-0 fill-none stroke-ink/70 transition-transform duration-200 ${open ? 'rotate-180' : ''}`}
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="m6 9 6 6 6-6" />
        </svg>
      </button>

      <AnimatePresence>
        {open && (
          <motion.ul
            role="listbox"
            initial={reduced ? false : { opacity: 0, y: -6, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduced ? undefined : { opacity: 0, y: -4, scale: 0.97 }}
            transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
            className="absolute right-0 left-0 z-30 mt-2 min-w-48 origin-top rounded-2xl border border-slate-200/80 bg-white/95 p-1.5 shadow-xl shadow-sky-950/12 backdrop-blur-xl"
          >
            {options.map((opt) => {
              const selected = opt.value === value
              return (
                <li key={opt.value} role="option" aria-selected={selected}>
                  <button
                    type="button"
                    onClick={() => {
                      onChange(opt.value)
                      setOpen(false)
                    }}
                    className={`flex w-full cursor-pointer items-center justify-between rounded-xl px-3.5 py-2.5 text-left text-sm transition ${
                      selected
                        ? 'bg-sky-50 font-semibold text-sky-900'
                        : 'text-ink/80 hover:bg-slate-100 hover:text-ink'
                    }`}
                  >
                    <span>{opt.label}</span>
                    {selected && (
                      <svg
                        viewBox="0 0 24 24"
                        className="size-4 shrink-0 fill-none stroke-sky-700"
                        strokeWidth="2.4"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <path d="m5 12 5 5L20 7" />
                      </svg>
                    )}
                  </button>
                </li>
              )
            })}
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  )
}
