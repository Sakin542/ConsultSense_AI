import { describe, expect, it } from 'vitest'
import { coverImage, daysLeft, humanize, timeAgo } from './labels'

const now = Date.parse('2026-12-30T12:00:00Z')

describe('labels', () => {
  it('makes API values readable', () => {
    expect(humanize('personal_information')).toBe('Personal information')
    expect(humanize(null)).toBe('')
  })

  it('describes how long ago something happened', () => {
    expect(timeAgo('2026-12-30T11:59:50Z', now)).toBe('just now')
    expect(timeAgo('2026-12-27T12:00:00Z', now)).toBe('3d ago')
  })

  it('counts days until the end of the last day', () => {
    expect(daysLeft(null, now)).toBeNull()
    expect(daysLeft('2026-12-25', now)).toBeLessThanOrEqual(0)
    expect(daysLeft('2027-01-02', now)).toBeGreaterThan(2)
  })

  it('prefers the picture of the consultation over the one of its category', () => {
    expect(coverImage({ image: '/images/a.jpg', category: 'Education' })).toBe('/images/a.jpg')
    expect(coverImage({ category: 'Something else' })).toMatch(/^\/images\/bd\/.+\.jpg$/)
  })
})
