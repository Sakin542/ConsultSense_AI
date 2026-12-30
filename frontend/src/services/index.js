import client, { API_URL, ensureCsrfCookie, unwrap } from '../api/client'
import { coverImage } from '../lib/labels'

export { authService, adminService } from './authService'

const get = async (url, params) => unwrap(await client.get(url, { params: clean(params) }))
const write = async (method, url, body) => {
  await ensureCsrfCookie()
  const res = await client.request({ method, url, data: body })
  return { ...unwrap(res), message: res.data?.message }
}

/** Drops empty filters, so the API does not have to accept "". */
const clean = (params = {}) => Object.fromEntries(Object.entries(params).filter(([, v]) => v !== '' && v != null && v !== false))

const withCover = (c) => ({ ...c, image: coverImage(c) })
const apiOrigin = new URL(API_URL).origin

export const consultationService = {
  async list(params) {
    return (await get('/consultations', params)).consultations.map(withCover)
  },
  async get(id) {
    const data = await get(`/consultations/${id}`)
    return { ...data, consultation: withCover(data.consultation) }
  },
  categories: async () => (await get('/categories')).categories,
  documentUrl: (doc) => apiOrigin + doc.url,
  plainSummary: (id) => get(`/consultations/${id}/plain-summary`),
  setSaved: (id, saved) => write(saved ? 'post' : 'delete', `/consultations/${id}/save`),
  answer: (id, answers) => write('post', `/consultations/${id}/responses`, { answers }),
  suggest: (id, content) => write('post', `/consultations/${id}/suggestions`, { content }),
  ask: (id, question) => write('post', `/consultations/${id}/ask`, { question }),
}

export const commentService = {
  list: (consultationId, params) => get('/comments', { consultation_id: consultationId, ...params }),
  create: async (consultationId, { text, anonymous, consent }) =>
    (await write('post', '/comments', { consultation_id: consultationId, text, anonymous, consent })).comment,
  update: (id, text) => write('put', `/comments/${id}`, { text }),
  remove: (id) => write('delete', `/comments/${id}`),
  report: (id, reason, description) => write('post', `/comments/${id}/report`, { reason, description: description || null }),
  reply: (id, text) => write('post', `/comments/${id}/replies`, { text }),
  removeReply: (id) => write('delete', `/replies/${id}`),
  translate: (id, target) => write('post', `/comments/${id}/translate`, { target }),
}

export const aiService = {
  analyze: (text) => write('post', '/ai/sentiment', { text }),
}

export const publicService = {
  transparency: () => get('/transparency'),
  live: async () => (await get('/live')).comments,
}

export const accountService = {
  dashboard: () => get('/dashboard/citizen'),
  comments: (params) => get('/my/comments', params),
  contributions: () => get('/my/contributions'),
  exportData: () => get('/my/data'),
  notifications: (params) => get('/notifications', params),
  markRead: (id) => write('post', id ? `/notifications/read/${id}` : '/notifications/read'),
  deleteAccount: (password) => write('delete', '/account', { password }),
}

/** Everything under /admin. The API checks the role and permission on every call. */
export const manageService = {
  consultations: (params) => get('/admin/consultations', params),
  consultation: (id) => get(`/admin/consultations/${id}`),
  saveConsultation: (id, data) => write(id ? 'put' : 'post', `/admin/consultations${id ? `/${id}` : ''}`, data),
  deleteConsultation: (id) => write('delete', `/admin/consultations/${id}`),
  moveConsultation: (id, status) => write('post', `/admin/consultations/${id}/status`, { status }),
  saveOutcome: (id, data) => write('put', `/admin/consultations/${id}/outcome`, data),
  uploadDocument: (id, file) => {
    const form = new FormData()
    form.append('file', file)
    return write('post', `/admin/consultations/${id}/documents`, form)
  },
  removeDocument: (id) => write('delete', `/admin/documents/${id}`),
  createCategory: (name) => write('post', '/admin/categories', { name }),

  comments: (params) => get('/admin/comments', params),
  moderate: (id, action, reason) => write('post', `/admin/comments/${id}/moderate`, { action, reason: reason || null }),
  replies: (params) => get('/admin/replies', params),
  moderateReply: (id, action, reason) => write('post', `/admin/replies/${id}/moderate`, { action, reason: reason || null }),
  resolveReport: (id, status) => write('patch', `/admin/reports/${id}`, { status }),
  reviewAi: (id, labels) => write('post', `/admin/comments/${id}/ai-review`, labels),
  reanalyze: (id) => write('post', `/admin/comments/${id}/reanalyze`),
  draftReply: (id) => write('post', `/admin/comments/${id}/draft-reply`),
  exportUrl: (params) => `${API_URL}/admin/comments/export?${new URLSearchParams(clean(params))}`,

  insights: async (id) => (await get(`/admin/consultations/${id}/insights`)).insights,
  aiReports: async (id) => (await get(`/admin/consultations/${id}/ai-reports`)).reports,
  startAiReport: (id) => write('post', `/admin/consultations/${id}/ai-reports`),
  reviewAiReport: (id, data) => write('post', `/admin/ai-reports/${id}/review`, data),
  questions: (params) => get('/admin/questions', params),
  answerQuestion: (id, answer) => write('post', `/admin/questions/${id}/answer`, { answer }),
  suggestions: (params) => get('/admin/suggestions', params),
  reviewSuggestion: (id, status) => write('patch', `/admin/suggestions/${id}`, { status }),
  alerts: (params) => get('/admin/alerts', params),
  acknowledgeAlert: (id) => write('post', `/admin/alerts/${id}/acknowledge`),
  topics: async () => (await get('/admin/topics')).topics,
  models: () => get('/admin/models'),
  retrain: () => write('post', '/admin/models/retrain'),

  analytics: (params) => get('/admin/analytics', params),
  analyticsDetails: (params) => get('/admin/analytics/details', params),
  compare: (ids) => get(`/admin/analytics/compare?${ids.map((id) => `ids[]=${id}`).join('&')}`),
  auditLogs: (params) => get('/admin/audit-logs', params),
  system: () => get('/admin/system'),
}
