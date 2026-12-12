import { Fragment, useEffect, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'

const EASE = [0.22, 1, 0.36, 1]

/**
 * Heading text whose words slide up out of a mask one after another.
 * `text` may contain "\n" for line breaks; `accents` maps a word to an extra className.
 * With `immediate`, it plays on mount instead of when scrolled into view.
 */
export function WordReveal({ text, accents = {}, className = '', delay = 0, stagger = 0.07, immediate = false }) {
  const trigger = immediate ? { animate: 'show' } : { whileInView: 'show', viewport: { once: true, amount: 0.4 } }
  return (
    <motion.span
      className={className}
      initial="hidden"
      {...trigger}
      transition={{ staggerChildren: stagger, delayChildren: delay }}
    >
      <span className="sr-only">{text.replace(/\n/g, ' ')}</span>
      {text.split('\n').map((line, li) => {
        const words = line.split(' ')
        return (
          <span key={li} className="block" aria-hidden="true">
            {words.map((word, wi) => (
              // A plain space between the word boxes lets long lines wrap on narrow screens.
              <Fragment key={wi}>
                <span className="mb-[-0.14em] inline-block overflow-hidden pb-[0.14em] align-bottom">
                  <motion.span
                    className={`inline-block ${accents[word] ?? ''}`}
                    variants={{
                      hidden: { y: '110%', rotate: 6 },
                      show: { y: '0%', rotate: 0, transition: { duration: 0.75, ease: EASE } },
                    }}
                  >
                    {word}
                  </motion.span>
                </span>
                {wi < words.length - 1 && ' '}
              </Fragment>
            ))}
          </span>
        )
      })}
    </motion.span>
  )
}

/** Cycles through `words` in place, flipping each one up. Width is fixed to the longest word. */
export function RotatingWords({ words, interval = 2400, className = '', wordClassName = '' }) {
  const [i, setI] = useState(0)
  const reduce = useReducedMotion()
  useEffect(() => {
    if (reduce) return
    const t = setInterval(() => setI((n) => (n + 1) % words.length), interval)
    return () => clearInterval(t)
  }, [words.length, interval, reduce])

  return (
    <span className={`relative mb-[-0.14em] inline-grid overflow-hidden pb-[0.14em] align-bottom ${className}`}>
      <span className="sr-only">{words[0]}</span>
      {words.map((w) => (
        <span key={w} className={`invisible col-start-1 row-start-1 ${wordClassName}`} aria-hidden="true">{w}</span>
      ))}
      <AnimatePresence initial={false}>
        <motion.span
          key={words[i]}
          aria-hidden="true"
          className={`col-start-1 row-start-1 ${wordClassName}`}
          initial={{ y: '100%', opacity: 0 }}
          animate={{ y: '0%', opacity: 1 }}
          exit={{ y: '-100%', opacity: 0 }}
          transition={{ duration: 0.55, ease: EASE }}
        >
          {words[i]}
        </motion.span>
      </AnimatePresence>
    </span>
  )
}

/** A highlighter stroke that sweeps in behind the text when scrolled to. */
export function Marker({ children, color = '#dbe7fd', delay = 0.35 }) {
  return (
    <motion.span
      className="box-decoration-clone"
      style={{
        backgroundImage: `linear-gradient(${color}, ${color})`,
        backgroundRepeat: 'no-repeat',
        backgroundPosition: '0 88%',
      }}
      initial={{ backgroundSize: '0% 38%' }}
      whileInView={{ backgroundSize: '100% 38%' }}
      viewport={{ once: true, amount: 0.8 }}
      transition={{ duration: 0.9, delay, ease: EASE }}
    >
      {children}
    </motion.span>
  )
}
