import { useState } from 'react'
import { motion } from 'framer-motion'
import { Eye, EyeOff, CheckCircle2, Circle, AlertCircle, Info } from 'lucide-react'
import HeroBackground from '../home/HeroBackground'

/** Centered card layout shared by every authentication page. */
export function AuthShell({ title, subtitle, children }) {
  return (
    <section className="relative isolate flex min-h-[calc(100vh-7.5rem)] items-center justify-center px-4 py-14 sm:px-6">
      <HeroBackground src="/images/auth-background.jpg" />
      <motion.div
        className="w-full max-w-md"
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.15 }}
      >
        <div className="text-center">
          <h1 className="text-4xl font-extrabold sm:text-5xl">{title}</h1>
          {subtitle && <p className="mt-2 font-bold text-ink/70">{subtitle}</p>}
        </div>
        <div className="card mt-5 bg-white/90 p-6 shadow-lift backdrop-blur-sm sm:p-8">{children}</div>
      </motion.div>
    </section>
  )
}

/** Labelled input with optional icon, show/hide for passwords and an inline error. */
export function Field({ icon: Icon, label, id, type = 'text', error, hint, ...props }) {
  const [show, setShow] = useState(false)
  const isPassword = type === 'password'
  const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined
  return (
    <div>
      <label htmlFor={id} className="label">{label}</label>
      <div className="relative">
        {Icon && <Icon size={17} className="absolute top-1/2 left-4 -translate-y-1/2 text-muted" />}
        <input
          id={id}
          type={isPassword && show ? 'text' : type}
          className={`input ${Icon ? 'pl-11' : ''} ${error ? 'border-rose!' : ''}`}
          aria-invalid={Boolean(error)}
          aria-describedby={describedBy}
          {...props}
        />
        {isPassword && (
          <button type="button" onClick={() => setShow((s) => !s)} className="absolute top-1/2 right-3 -translate-y-1/2 text-muted" aria-label={show ? 'Hide password' : 'Show password'}>
            {show ? <EyeOff size={17} /> : <Eye size={17} />}
          </button>
        )}
      </div>
      {error ? (
        <p id={`${id}-error`} className="mt-1.5 text-sm text-rose">{error}</p>
      ) : hint ? (
        <p id={`${id}-hint`} className="mt-1.5 text-xs text-muted">{hint}</p>
      ) : null}
    </div>
  )
}

const ALERT_STYLES = {
  error: ['bg-tint-red text-neg', AlertCircle],
  success: ['bg-tint-green text-pos', CheckCircle2],
  info: ['bg-tint-blue text-blue', Info],
}

/** Status message box for form-level errors and confirmations. */
export function FormAlert({ type = 'error', children }) {
  if (!children) return null
  const [style, Icon] = ALERT_STYLES[type]
  return (
    <div role={type === 'error' ? 'alert' : 'status'} className={`flex items-start gap-2.5 rounded-xl px-4 py-3 text-sm ${style}`}>
      <Icon size={18} className="mt-px shrink-0" />
      <span>{children}</span>
    </div>
  )
}

/** Mirrors the backend's Password::defaults() so users see the rules before submitting. */
export const PASSWORD_RULES = [
  ['At least 8 characters', (p) => p.length >= 8],
  ['Upper and lower case letters', (p) => /[a-z]/.test(p) && /[A-Z]/.test(p)],
  ['A number', (p) => /\d/.test(p)],
  ['A symbol (e.g. ! @ # ?)', (p) => /[^A-Za-z0-9]/.test(p)],
]

export const passwordIsStrong = (p) => PASSWORD_RULES.every(([, test]) => test(p))

export function PasswordChecklist({ password }) {
  return (
    <ul className="grid grid-cols-2 gap-x-3 gap-y-1 text-xs" aria-label="Password requirements">
      {PASSWORD_RULES.map(([label, test]) => {
        const ok = test(password)
        return (
          <li key={label} className={`flex items-center gap-1.5 ${ok ? 'text-pos' : 'text-muted'}`}>
            {ok ? <CheckCircle2 size={13} /> : <Circle size={13} />} {label}
          </li>
        )
      })}
    </ul>
  )
}
