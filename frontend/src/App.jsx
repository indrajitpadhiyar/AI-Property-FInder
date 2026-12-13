import { useEffect } from 'react'
import LocomotiveScroll from 'locomotive-scroll'
import 'locomotive-scroll/locomotive-scroll.css'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Home from './pages/Home/Home'

export default function App() {
  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
    let scroll

    function syncScroll() {
      scroll?.destroy()
      scroll = reduced.matches ? null : new LocomotiveScroll({
        lenisOptions: { anchors: true, lerp: 0.1 },
        scrollCallback: () => ScrollTrigger.update(),
      })
    }

    syncScroll()
    reduced.addEventListener('change', syncScroll)
    return () => {
      reduced.removeEventListener('change', syncScroll)
      scroll?.destroy()
    }
  }, [])

  return <Home />
}
