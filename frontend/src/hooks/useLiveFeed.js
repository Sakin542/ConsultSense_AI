import { useEffect, useState } from 'react'
import { liveService } from '../services'

const WINDOW = 60 // sentiment mix is computed over the last N comments

// Seed window roughly matching the platform-wide split (38/23/31/8).
const seedWindow = () =>
  [
    ...Array(23).fill('positive'),
    ...Array(14).fill('neutral'),
    ...Array(18).fill('negative'),
    ...Array(5).fill('mixed'),
  ].sort(() => Math.random() - 0.5)

// Broad policy area per consultation, seeded so the topic mix is never empty.
const AREA = {
  'Fare Revision 2026': 'Transportation',
  'Green Spaces Policy': 'Environment',
  'Digital Health Records': 'Health',
  'Coastal Resilience Plan': 'Climate',
  'School Meal Programme': 'Education',
}
const SEED_AREAS = { Transportation: 28, Environment: 20, Health: 16, Climate: 12, Education: 10 }

const seedRate = () => Array.from({ length: 24 }, (_, i) => 52 + Math.round(Math.sin(i / 2.2) * 9 + Math.random() * 6))

export function useLiveFeed({ keep = 4 } = {}) {
  const [state, setState] = useState(() => ({
    items: [],
    today: 1284,
    online: 312,
    rate: seedRate(),
    window: seedWindow(),
    topics: {},
    areas: { ...SEED_AREAS },
  }))

  useEffect(
    () =>
      liveService.subscribe((c) =>
        setState((s) => {
          const last = s.rate[s.rate.length - 1]
          const nextRate = Math.max(24, Math.min(110, last + Math.round((Math.random() - 0.4) * 14)))
          return {
            items: [c, ...s.items.filter((x) => x.id !== c.id)].slice(0, keep),
            today: s.today + 1,
            online: Math.max(180, s.online + Math.round((Math.random() - 0.45) * 10)),
            rate: [...s.rate.slice(1), nextRate],
            window: [...s.window.slice(1), c.sentiment],
            topics: { ...s.topics, [c.topic]: (s.topics[c.topic] || 0) + 1 },
            areas: AREA[c.consultation]
              ? { ...s.areas, [AREA[c.consultation]]: s.areas[AREA[c.consultation]] + 1 }
              : s.areas,
          }
        }),
      ),
    [keep],
  )

  const mix = { positive: 0, neutral: 0, negative: 0, mixed: 0 }
  state.window.forEach((k) => (mix[k] += 1))
  Object.keys(mix).forEach((k) => (mix[k] = Math.round((mix[k] / WINDOW) * 100)))

  const trending = Object.entries(state.topics).sort((a, b) => b[1] - a[1])[0]

  const areaTotal = Object.values(state.areas).reduce((a, b) => a + b, 0)
  const areas = Object.entries(state.areas)
    .map(([name, n]) => ({ name, pct: Math.round((n / areaTotal) * 100) }))
    .sort((a, b) => b.pct - a.pct)

  return {
    items: state.items,
    today: state.today,
    online: state.online,
    rate: state.rate,
    mix,
    trending: trending ? { topic: trending[0], count: trending[1] } : null,
    areas,
  }
}

/** Current time, refreshed every second — for "12s ago" labels and clocks. */
export function useNow(intervalMs = 1000) {
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), intervalMs)
    return () => clearInterval(id)
  }, [intervalMs])
  return now
}
