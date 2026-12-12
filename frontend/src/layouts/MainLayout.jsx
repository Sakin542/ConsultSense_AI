import { useEffect } from 'react'
import { useLocation, useOutlet } from 'react-router-dom'
import { AnimatePresence, motion, useScroll, useSpring } from 'framer-motion'
import Navbar from '../components/layout/Navbar'
import Footer from '../components/layout/Footer'
import NetworkBackground from '../components/layout/NetworkBackground'
export default function MainLayout() {
  const location = useLocation()
  // Captured per render so the exiting page keeps its own content during the transition.
  const outlet = useOutlet()
  const { scrollYProgress } = useScroll()
  const progress = useSpring(scrollYProgress, { stiffness: 120, damping: 24 })

  useEffect(() => {
    if (!location.hash) {
      window.scrollTo(0, 0)
      return
    }
    // Coming from another page, the target mounts only after the exit transition,
    // so keep looking for it briefly. Keyed on location.key so repeat clicks re-scroll.
    let tries = 0
    let timer
    const seek = () => {
      const el = document.querySelector(location.hash)
      if (el) el.scrollIntoView({ behavior: 'smooth' })
      else if (tries++ < 30) timer = setTimeout(seek, 50)
    }
    seek()
    return () => clearTimeout(timer)
  }, [location.key, location.hash])

  return (
    <div className="flex min-h-screen flex-col overflow-x-clip">
      <NetworkBackground />
      <motion.div style={{ scaleX: progress }} className="fixed inset-x-0 top-0 z-60 h-1 origin-left bg-rose" />
      <Navbar />
      <AnimatePresence mode="wait">
        <motion.main
          key={location.pathname}
          className="flex-1"
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
        >
          {outlet}
        </motion.main>
      </AnimatePresence>
      <Footer />
    </div>
  )
}
