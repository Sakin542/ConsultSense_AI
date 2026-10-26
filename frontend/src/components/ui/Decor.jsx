// Hand-drawn accents: leaf sprigs, handwritten notes, burst marks and a scribble underline.

const LEAF = 'M0 0 C-9 -10 -9 -26 0 -36 C9 -26 9 -10 0 0Z'

export function Leaf({ className = '', flip = false }) {
  const leaves = [
    [33, 84, -8],
    [50, 66, 98],
    [69, 47, -8],
    [90, 29, 98],
    [106, 16, 45],
  ]
  return (
    <svg
      viewBox="0 0 124 124"
      className={className}
      style={flip ? { transform: 'scaleX(-1)' } : undefined}
      aria-hidden="true"
    >
      <g fill="none" stroke="#1f2937" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
        <path d="M10 112 Q50 60 106 16" />
        {leaves.map(([x, y, r], i) => (
          <path key={i} d={LEAF} transform={`translate(${x} ${y}) rotate(${r}) scale(0.78)`} fill="#3aa65a" />
        ))}
      </g>
    </svg>
  )
}

/** Three short strokes radiating from a point, like an exclamation in a sketch. */
export function Burst({ className = '', color = '#1f2937' }) {
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
      <g stroke={color} strokeWidth="3" strokeLinecap="round">
        <path d="M6 22 L16 24" />
        <path d="M10 8 L18 16" />
        <path d="M24 4 L24 14" />
      </g>
    </svg>
  )
}

/** Handwritten aside, slightly tilted. */
export function HandNote({ children, className = '', rotate = -6 }) {
  return (
    <p
      className={`font-hand text-xl leading-tight text-ink/80 sm:text-2xl ${className}`}
      style={{ transform: `rotate(${rotate}deg)` }}
    >
      {children}
    </p>
  )
}

const TONES = {
  blue: 'bg-tint-blue text-[#3b6fd8]',
  purple: 'bg-tint-purple text-[#7c4ddb]',
  green: 'bg-tint-green text-[#1d8a55]',
  amber: 'bg-tint-amber text-[#c47a06]',
  red: 'bg-tint-red text-[#d23a2a]',
}

/** Icon in a soft pastel circle. */
export function IconBubble({ icon: Icon, tone = 'blue', size = 'size-14', iconSize = 24, className = '' }) {
  return (
    <span className={`grid shrink-0 place-items-center rounded-full ${size} ${TONES[tone]} ${className}`}>
      <Icon size={iconSize} strokeWidth={2} />
    </span>
  )
}

/** Loose blue pen stroke, used under headings. */
export function Scribble({ className = '' }) {
  return (
    <svg viewBox="0 0 220 24" className={className} preserveAspectRatio="none" aria-hidden="true">
      <path
        d="M4 16 C40 6 90 4 140 8 S200 14 216 8 M30 20 C70 14 120 14 170 16"
        fill="none"
        stroke="#3b6fd8"
        strokeWidth="3.5"
        strokeLinecap="round"
      />
    </svg>
  )
}
