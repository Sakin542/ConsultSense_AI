import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ShieldAlert } from 'lucide-react'
import { homeFor, useAuth } from '../context/AuthContext'

export default function Forbidden() {
  const { user } = useAuth()
  return (
    <div className="mx-auto grid max-w-3xl place-items-center px-4 py-24 text-center">
      <motion.span
        initial={{ scale: 0.6, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 0.5 }}
        className="grid size-24 place-items-center rounded-3xl border border-line bg-tint-red text-neg"
      >
        <ShieldAlert size={44} strokeWidth={2} />
      </motion.span>
      <h1 className="mt-8 text-7xl font-bold">403</h1>
      <p className="mt-2 text-lg text-muted">You are not authorized to view this page.</p>
      <p className="mt-1 text-sm text-muted">Signed in as {user?.name} ({user?.role_label}).</p>
      <Link to={homeFor(user)} className="btn btn-primary mt-8">Go to your dashboard</Link>
    </div>
  )
}
