import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ArrowUpRight, Clock } from 'lucide-react'
import { consultationService } from '../../services'
import { useAsync } from '../../hooks'

const daysLeft = (end) => Math.ceil((new Date(end) - new Date()) / 86400000)

/** Consultations currently accepting comments, soonest-closing first. */
export default function OpenNowCard({ className = '' }) {
  const { data } = useAsync(() => consultationService.list(), [])
  const open = (data ?? [])
    .filter((c) => ['published', 'closing'].includes(c.status) && daysLeft(c.endDate) > 0)
    .sort((a, b) => new Date(a.endDate) - new Date(b.endDate))
    .slice(0, 3)

  return (
    <div className={`card p-4 text-ink ${className}`}>
      <div className="mb-3 flex items-center justify-between px-1">
        <p className="font-display font-bold">Open now</p>
        <span className="flex items-center gap-1.5 text-[11px] font-semibold text-pos">
          <span className="relative flex size-2">
            <span className="absolute inset-0 animate-ping rounded-full bg-pos opacity-70" />
            <span className="relative size-2 rounded-full bg-pos" />
          </span>
          Accepting comments
        </span>
      </div>
      <ul className="space-y-2">
        {open.map((c, i) => {
          const left = daysLeft(c.endDate)
          return (
            <motion.li
              key={c.id}
              initial={{ opacity: 0, x: 16 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.3 + i * 0.12 }}
            >
              <Link
                to={`/consultations/${c.id}`}
                className="group flex items-center gap-3 rounded-xl p-2 transition-colors hover:bg-cream"
              >
                <img src={c.image} alt="" className="size-11 shrink-0 rounded-lg object-cover" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold">{c.title}</p>
                  <p className={`flex items-center gap-1 text-xs ${left <= 7 ? 'font-semibold text-neg' : 'text-muted'}`}>
                    <Clock size={12} /> {left} {left === 1 ? 'day' : 'days'} left
                  </p>
                </div>
                <ArrowUpRight size={16} className="shrink-0 text-muted transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-blue" />
              </Link>
            </motion.li>
          )
        })}
        {data && !open.length && <li className="px-1 py-3 text-sm text-muted">No consultations are open right now.</li>}
      </ul>
    </div>
  )
}
