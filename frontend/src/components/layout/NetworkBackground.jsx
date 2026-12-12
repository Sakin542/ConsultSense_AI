import { useEffect, useRef } from 'react'

const RGB = '76,110,209' // brand blue
const LINK = 130 // px: dots closer than this are joined by a line
const DENSITY = 18000 // px² of screen per dot

/**
 * Fixed, full-screen backdrop of drifting dots that link up with thin lines
 * when they come close: voices being connected. Sits behind all page content.
 * With reduced motion it draws one still frame.
 */
export default function NetworkBackground() {
  const ref = useRef(null)

  useEffect(() => {
    const canvas = ref.current
    const ctx = canvas.getContext('2d')
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let w = 0
    let h = 0
    let dots = []
    let raf = 0

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      w = window.innerWidth
      h = window.innerHeight
      canvas.width = w * dpr
      canvas.height = h * dpr
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      const count = Math.min(90, Math.round((w * h) / DENSITY))
      dots = Array.from({ length: count }, (_, i) => dots[i] ?? {
        x: Math.random() * w,
        y: Math.random() * h,
        vx: (Math.random() - 0.5) * 0.5,
        vy: (Math.random() - 0.5) * 0.5,
      })
      for (const d of dots) {
        d.x = Math.min(d.x, w)
        d.y = Math.min(d.y, h)
      }
    }

    const draw = () => {
      ctx.clearRect(0, 0, w, h)
      for (let i = 0; i < dots.length; i++) {
        for (let j = i + 1; j < dots.length; j++) {
          const a = dots[i]
          const b = dots[j]
          const dist = Math.hypot(a.x - b.x, a.y - b.y)
          if (dist < LINK) {
            ctx.strokeStyle = `rgba(${RGB},${(1 - dist / LINK) * 0.35})`
            ctx.lineWidth = 1
            ctx.beginPath()
            ctx.moveTo(a.x, a.y)
            ctx.lineTo(b.x, b.y)
            ctx.stroke()
          }
        }
      }
      ctx.fillStyle = `rgba(${RGB},0.55)`
      for (const d of dots) {
        ctx.beginPath()
        ctx.arc(d.x, d.y, 2.5, 0, Math.PI * 2)
        ctx.fill()
      }
    }

    const tick = () => {
      for (const d of dots) {
        d.x += d.vx
        d.y += d.vy
        if (d.x < 0 || d.x > w) d.vx *= -1
        if (d.y < 0 || d.y > h) d.vy *= -1
      }
      draw()
      raf = requestAnimationFrame(tick)
    }

    const onResize = () => {
      resize()
      if (reduce) draw()
    }

    resize()
    if (reduce) draw()
    else raf = requestAnimationFrame(tick)
    window.addEventListener('resize', onResize)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', onResize)
    }
  }, [])

  return <canvas ref={ref} className="pointer-events-none fixed inset-0 -z-10 size-full" aria-hidden="true" />
}
