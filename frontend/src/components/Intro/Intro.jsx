import { useCallback, useEffect, useRef, useState } from 'react'
import { motion } from 'motion/react'
import landhubLogo from '../../assets/images/HeroSectionAssets/Screenshot 2026-12-14 133528.png'

const EASE = [0.22, 1, 0.36, 1]
const INTRO_DURATION_MS = 2800

/**
 * Full-screen animated LANDHUB emblem intro on a morning-sky backdrop.
 * Reveals the horizon, rises the skyline & gold arch, draws LANDHUB,
 * then dissolves smoothly into HeroSection via React state.
 */
export default function Intro({ onComplete }) {
  const completedRef = useRef(false)
  const onCompleteRef = useRef(onComplete)
  const [exiting, setExiting] = useState(false)

  useEffect(() => {
    onCompleteRef.current = onComplete
  }, [onComplete])

  const completeOnce = useCallback(() => {
    if (completedRef.current) return
    completedRef.current = true
    onCompleteRef.current()
  }, [])

  const startExit = useCallback(() => {
    if (completedRef.current) return
    setExiting(true)
  }, [])

  useEffect(() => {
    const timer = window.setTimeout(startExit, INTRO_DURATION_MS)
    return () => window.clearTimeout(timer)
  }, [startExit])

  return (
    <section
      className="fixed inset-0 z-50 flex h-dvh w-full items-center justify-center overflow-hidden bg-[radial-gradient(circle_at_50%_45%,#ffffff_0%,#eef7ff_50%,#cfeaff_100%)]"
      aria-label="LANDHUB intro"
    >
      {/* Match HeroSection's sky gradient underneath so the handoff is seamless. */}
      <motion.div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_5%_105%,#ffd8b9,transparent_50%),linear-gradient(165deg,#35b9fa,#91d3ff_52%,#f2f7ff)]"
        initial={{ opacity: 0 }}
        animate={{ opacity: exiting ? 1 : 0 }}
        transition={{ duration: 0.55, ease: 'easeInOut' }}
      />

      <motion.div
        className="relative z-10 flex flex-col items-center px-6"
        initial={{ opacity: 1, scale: 1, y: 0 }}
        animate={exiting ? { opacity: 0, scale: 1.04, y: -10 } : { opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.5, ease: 'easeInOut' }}
        onAnimationComplete={() => {
          if (exiting) completeOnce()
        }}
      >
        {/* Subtle warm golden ambient glow behind the emblem */}
        <motion.div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-4 top-[42%] h-36 -translate-y-1/2 rounded-full bg-[radial-gradient(ellipse_at_center,rgba(217,164,92,0.22)_0%,transparent_72%)] blur-xl"
          initial={{ opacity: 0, scale: 0.7 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.35, duration: 0.9, ease: EASE }}
        />

        {/* 3-stage PNG emblem reveal: horizon -> rising skyline & arch -> LANDHUB */}
        <div className="relative w-[min(78vw,430px)] select-none">
          <img src={landhubLogo} alt="LANDHUB" className="invisible block h-auto w-full" />

          {/* Step 1: Curved horizon arc sweeps outward from center */}
          <motion.img
            src={landhubLogo}
            alt=""
            aria-hidden="true"
            className="absolute inset-0 h-full w-full object-contain drop-shadow-[0_6px_18px_rgba(8,21,34,0.1)]"
            initial={{ clipPath: 'inset(50.2% 50% 36.5% 50%)', opacity: 0 }}
            animate={{ clipPath: 'inset(50.2% 0% 36.5% 0%)', opacity: 1 }}
            transition={{
              clipPath: { delay: 0.08, duration: 0.55, ease: EASE },
              opacity: { delay: 0.08, duration: 0.2 },
            }}
          />

          {/* Step 2: Buildings, 4-pane window & gold arch rise from the horizon */}
          <motion.img
            src={landhubLogo}
            alt=""
            aria-hidden="true"
            className="absolute inset-0 h-full w-full object-contain drop-shadow-[0_8px_22px_rgba(8,21,34,0.1)]"
            initial={{ clipPath: 'inset(49.8% 0% 49.8% 0%)', opacity: 0, y: 10 }}
            animate={{ clipPath: 'inset(0% 0% 49.8% 0%)', opacity: 1, y: 0 }}
            transition={{
              clipPath: { delay: 0.38, duration: 0.75, ease: EASE },
              opacity: { delay: 0.38, duration: 0.25 },
              y: { delay: 0.38, duration: 0.7, ease: EASE },
            }}
          />

          {/* Step 3: LANDHUB wordmark sweeps left to right beneath the horizon */}
          <motion.img
            src={landhubLogo}
            alt=""
            aria-hidden="true"
            className="absolute inset-0 h-full w-full object-contain drop-shadow-[0_8px_20px_rgba(8,21,34,0.12)]"
            initial={{ clipPath: 'inset(63.5% 100% 0% 0%)', opacity: 0, y: 8 }}
            animate={{ clipPath: 'inset(63.5% 0% 0% 0%)', opacity: 1, y: 0 }}
            transition={{
              clipPath: { delay: 0.85, duration: 0.65, ease: EASE },
              opacity: { delay: 0.85, duration: 0.25 },
              y: { delay: 0.85, duration: 0.6, ease: EASE },
            }}
          />
        </div>

        {/* Step 4: Gold accent rule expanding underneath */}
        <motion.span
          aria-hidden="true"
          className="mt-3 h-[2px] w-[clamp(100px,22vw,200px)] origin-center rounded-full bg-gradient-to-r from-transparent via-[#c79348] to-transparent"
          initial={{ scaleX: 0, opacity: 0 }}
          animate={{ scaleX: 1, opacity: 0.85 }}
          transition={{ delay: 1.25, duration: 0.5, ease: EASE }}
        />

        {/* Step 5: Tagline fading up below the emblem */}
        <motion.p
          className="mt-4 text-center text-[clamp(13px,1.7vw,18px)] font-medium tracking-[0.04em] text-[#0B2137]/85"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 1.45, duration: 0.55, ease: EASE }}
        >
          Where Every Address Tells a <span className="font-semibold text-[#B5823B]">Story.</span>
        </motion.p>
      </motion.div>
      

      <button
        type="button"
        onClick={startExit}
        aria-label="Skip intro"
        className="absolute right-[6vw] bottom-[5vh] z-20 inline-flex cursor-pointer items-center gap-3 rounded-full bg-ink/85 px-5 py-2.5 text-sm font-medium text-white backdrop-blur-md transition hover:bg-ink"
      >
        Skip <span aria-hidden="true">→</span>
      </button>
    </section>
  )
}
