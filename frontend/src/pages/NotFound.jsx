import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { SearchX } from 'lucide-react'

export default function NotFound() {
  return (
    <div className="mx-auto grid max-w-3xl place-items-center px-4 py-24 text-center">
      <motion.span
        initial={{ rotate: -20, scale: 0.6, opacity: 0 }}
        animate={{ rotate: [-20, 12, -6, 0], scale: 1, opacity: 1 }}
        transition={{ duration: 1 }}
        className="grid size-24 place-items-center rounded-3xl border border-line bg-peach"
      >
        <SearchX size={44} strokeWidth={2} />
      </motion.span>
      <h1 className="mt-8 text-7xl font-bold">404</h1>
      <p className="mt-2 text-lg text-muted">We couldn’t find the page you were looking for.</p>
      <Link to="/" className="btn btn-primary mt-8">Return home</Link>
    </div>
  )
}
