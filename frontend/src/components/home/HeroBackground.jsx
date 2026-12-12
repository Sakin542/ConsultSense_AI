import { useRef } from 'react'
import { motion, useScroll, useTransform } from 'framer-motion'

/**
 * Full-bleed illustrated backdrop for the hero: fades in, drifts slowly
 * (Ken Burns) and moves with a gentle parallax while scrolling.
 * Rendered inside the hero section; it breaks out of the content width itself.
 */
export default function HeroBackground({ src = '/images/hero-background.jpg' }) {
  const ref = useRef(null)
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end start'] })
  const y = useTransform(scrollYProgress, [0, 1], ['0%', '18%'])
  const fade = useTransform(scrollYProgress, [0, 0.9], [1, 0.4])

  return (
    <div
      ref={ref}
      className="pointer-events-none absolute inset-y-0 left-1/2 -z-10 w-screen -translate-x-1/2 overflow-hidden"
      aria-hidden="true"
    >
      {/* solid base so the site-wide network backdrop doesn't show through the hero */}
      <div className="absolute inset-0 bg-white" />
      <motion.div
        className="absolute inset-0"
        style={{ y, opacity: fade }}
        initial={{ opacity: 0, scale: 1.08 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 1.6, ease: [0.22, 1, 0.36, 1] }}
      >
        {/* lg+: the wide artwork fills the area behind the content */}
        <img src={src} alt="" className="hidden h-full w-full animate-kenburns object-cover object-center lg:block" />
        {/*
          Below lg the screen is too narrow for the wide artwork, so the same image is
          layered twice: its left half at the top, its right half at the bottom.
        */}
        <div
          className="absolute inset-0 animate-kenburns bg-no-repeat lg:hidden"
          style={{
            backgroundImage: `url(${src}), url(${src})`,
            backgroundSize: '200% auto, 200% auto',
            backgroundPosition: 'left top, right bottom',
          }}
        />
      </motion.div>
      {/* keep text readable over the artwork */}
      <div className="absolute inset-0 bg-[linear-gradient(to_bottom,rgb(255_255_255/0.35),rgb(255_255_255/0.78)_30%,rgb(255_255_255/0.78)_70%,rgb(255_255_255/0.3))] lg:hidden" />
      <div className="absolute inset-0 hidden bg-[radial-gradient(ellipse_at_35%_40%,rgb(255_255_255/0.55),transparent_60%)] lg:block" />
      <div className="absolute inset-x-0 bottom-0 h-32 bg-linear-to-b from-transparent to-white" />
    </div>
  )
}
