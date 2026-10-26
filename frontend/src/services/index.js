import client, { USE_MOCK, mock } from '../api/client'
import * as data from '../api/mockData'
import { analyzeComment } from '../utils/analyzer'
import { startMockStream } from '../api/liveStream'

const unwrap = (res) => res.data?.data ?? res.data

export const authService = {
  async login(email, password) {
    if (USE_MOCK) {
      const name = email.split('@')[0].replace(/[._]/g, ' ')
      return mock({ token: 'demo-token', user: { name, email, role: 'Analyst' } }, 600)
    }
    return unwrap(await client.post('/auth/login', { email, password }))
  },
  async register(payload) {
    if (USE_MOCK) {
      return mock({ token: 'demo-token', user: { name: payload.name, email: payload.email, role: payload.role } }, 700)
    }
    return unwrap(await client.post('/auth/register', payload))
  },
  async logout() {
    if (!USE_MOCK) await client.post('/auth/logout')
  },
}

export const consultationService = {
  async list() {
    if (USE_MOCK) return mock(data.consultations)
    return unwrap(await client.get('/consultations'))
  },
  async get(id) {
    if (USE_MOCK) {
      const c = data.consultations.find((x) => x.id === Number(id))
      if (!c) throw new Error('Consultation not found')
      return mock(c)
    }
    return unwrap(await client.get(`/consultations/${id}`))
  },
  categories: data.CATEGORIES,
}

export const commentService = {
  async list(consultationId) {
    if (USE_MOCK) {
      const list = data.comments.filter((c) => c.consultationId === Number(consultationId))
      // Other consultations reuse the sample thread so every page has content.
      return mock(list.length ? list : data.comments.map((c) => ({ ...c, consultationId: Number(consultationId) })))
    }
    return unwrap(await client.get('/comments', { params: { consultation_id: consultationId } }))
  },
  async create(consultationId, { text, anonymous, author }) {
    if (USE_MOCK) {
      const a = analyzeComment(text)
      return mock(
        {
          id: Date.now(),
          consultationId: Number(consultationId),
          author: anonymous ? 'Anonymous' : author || 'You',
          anonymous,
          createdAt: new Date().toISOString(),
          text,
          sentiment: a.sentiment,
          confidence: a.confidence,
          emotion: a.emotion,
          opinion: a.opinion,
          language: a.language.label,
          review: 'ai',
          replies: 0,
        },
        800,
      )
    }
    return unwrap(await client.post('/comments', { consultation_id: consultationId, text, anonymous }))
  },
}

export const aiService = {
  async analyze(text) {
    if (USE_MOCK) return mock(analyzeComment(text), 700)
    return unwrap(await client.post('/ai/sentiment', { text }))
  },
}

export const liveService = {
  /**
   * Subscribes to newly submitted, AI-analysed comments. Returns an unsubscribe function.
   * With the API live and VITE_WS_URL set, events arrive over WebSocket as JSON
   * in the same shape the mock stream produces.
   */
  subscribe(onComment) {
    const wsUrl = import.meta.env.VITE_WS_URL
    if (!USE_MOCK && wsUrl) {
      const ws = new WebSocket(wsUrl)
      ws.onmessage = (e) => {
        try {
          onComment(JSON.parse(e.data))
        } catch {
          /* ignore malformed events */
        }
      }
      return () => ws.close()
    }
    return startMockStream(onComment)
  },
}

export const analyticsService = {
  async overview() {
    if (USE_MOCK) return mock(data.dashboard, 600)
    return unwrap(await client.get('/analytics/overview'))
  },
  async outcomes() {
    if (USE_MOCK) return mock(data.outcomes)
    return unwrap(await client.get('/consultations', { params: { status: 'outcome_published' } }))
  },
}

export const dashboardService = {
  async citizen() {
    if (USE_MOCK) {
      const titleOf = (id) => data.consultations.find((c) => c.id === id)?.title
      const { stats, activity } = data.citizenDashboard
      return mock({ stats, activity: activity.map((a) => ({ ...a, detail: a.detail ?? titleOf(a.consultationId) })) }, 500)
    }
    return unwrap(await client.get('/dashboard/citizen'))
  },
}
