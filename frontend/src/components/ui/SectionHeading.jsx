import { motion } from 'framer-motion'
import { Reveal } from './Motion'

const EASE = [0.22, 1, 0.36, 1]

export default function SectionHeading({ eyebrow, title, subtitle, align = 'left', className = '' }) {
  const centered = align === 'center'
  return (
    <Reveal className={`${centered ? 'mx-auto text-center' : ''} max-w-3xl ${className}`}>
      {eyebrow && (
        <p className={`eyebrow mb-3 flex items-center gap-2 ${centered ? 'justify-center' : ''}`}>
          <motion.span
            className="h-0.5 rounded-full bg-blue"
            initial={{ width: 0 }}
            whileInView={{ width: 24 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6, delay: 0.2, ease: EASE }}
          />
          <motion.span
            initial={{ opacity: 0, x: -8 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6, delay: 0.35, ease: EASE }}
          >
            {eyebrow}
          </motion.span>
        </p>
      )}
      <h2 className="text-4xl leading-[1.05] font-bold sm:text-5xl">{title}</h2>
      {subtitle && <p className="mt-4 text-lg text-muted">{subtitle}</p>}
    </Reveal>
  )
}
