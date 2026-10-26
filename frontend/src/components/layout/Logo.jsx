import { Link } from 'react-router-dom'
import { motion, useReducedMotion } from 'framer-motion'

const BUBBLE = 'M8 5h24a4 4 0 0 1 4 4v16a4 4 0 0 1-4 4H19l-7 6v-6H8a4 4 0 0 1-4-4V9a4 4 0 0 1 4-4z'
const BASE = 24 // bars grow upward from this y

// A voice becoming insight: equalizer bars in the sentiment palette.
const BARS = [
  { x: 10, color: '#138a72', heights: [6, 12, 8, 14, 6], duration: 1.6 },
  { x: 15.5, color: '#f5a524', heights: [10, 5, 13, 7, 10], duration: 1.3 },
  { x: 21, color: '#4c6ed1', heights: [7, 14, 6, 11, 7], duration: 1.8 },
  { x: 26.5, color: '#e0412f', heights: [12, 7, 10, 5, 12], duration: 1.45 },
]

const WORD = 'ConsultSense'.split('')

function Mark() {
  const reduce = useReducedMotion()
  return (
    <motion.svg
      viewBox="0 0 40 40"
      className="size-11 shrink-0 overflow-visible"
      whileHover={{ rotate: [0, -10, 8, -4, 0], scale: 1.08 }}
      transition={{ duration: 0.6 }}
      aria-hidden="true"
    >
      <motion.path
        d={BUBBLE}
        fill="#ffffff"
        stroke="#111827"
        strokeWidth="2.6"
        strokeLinejoin="round"
        initial={{ pathLength: 0, fillOpacity: 0 }}
        animate={{ pathLength: 1, fillOpacity: 1 }}
        transition={{ pathLength: { duration: 0.9, ease: 'easeInOut' }, fillOpacity: { delay: 0.6, duration: 0.4 } }}
      />
      {BARS.map((b, i) => (
        <motion.rect
          key={b.x}
          x={b.x}
          width="3.6"
          rx="1.8"
          fill={b.color}
          initial={{ height: 0, y: BASE }}
          animate={
            reduce
              ? { height: b.heights[0], y: BASE - b.heights[0] }
              : { height: b.heights, y: b.heights.map((h) => BASE - h) }
          }
          transition={
            reduce
              ? { duration: 0 }
              : { delay: 0.7 + i * 0.08, duration: b.duration, repeat: Infinity, repeatType: 'mirror', ease: 'easeInOut' }
          }
        />
      ))}
      <motion.path
        d="M36 -1 C36.6 2 37.6 3 40.5 3.5 C37.6 4 36.6 5 36 8 C35.4 5 34.4 4 31.5 3.5 C34.4 3 35.4 2 36 -1Z"
        fill="#f5a524"
        stroke="#111827"
        strokeWidth="1.2"
        style={{ transformBox: 'fill-box', transformOrigin: 'center' }}
        initial={{ scale: 0, rotate: -90 }}
        animate={reduce ? { scale: 1, rotate: 0 } : { scale: [0, 1.2, 1, 1, 0.7, 1], rotate: [-90, 0, 0, 45, 90, 180] }}
        transition={reduce ? { duration: 0 } : { delay: 1, duration: 3.2, repeat: Infinity, repeatDelay: 1.5, ease: 'easeInOut' }}
      />
    </motion.svg>
  )
}

export default function Logo() {
  return (
    <Link to="/" className="flex items-center gap-2" aria-label="ConsultSense AI — home">
      <Mark />
      <span className="flex items-baseline font-display text-xl leading-none font-bold" aria-hidden="true">
        {WORD.map((ch, i) => (
          <motion.span
            key={i}
            className="inline-block"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 + i * 0.035, duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          >
            {ch}
          </motion.span>
        ))}
        <motion.span
          className="inline-block text-rose"
          initial={{ y: 0, opacity: 0 }}
          animate={{ y: [0, -5, 0], opacity: 1 }}
          transition={{
            opacity: { delay: 0.75, duration: 0.2 },
            y: { delay: 1.2, duration: 0.6, repeat: Infinity, repeatDelay: 3.5, ease: 'easeOut' },
          }}
        >
          .
        </motion.span>
        <motion.span
          className="inline-block"
          initial={{ opacity: 0, scale: 0.6 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.8, type: 'spring', stiffness: 300 }}
        >
          AI
        </motion.span>
      </span>
    </Link>
  )
}
