import client, { ensureCsrfCookie, unwrap } from '../api/client'

/**
 * Talks to the Laravel Sanctum endpoints under /api/v1. Every call that
 * changes state first makes sure the XSRF-TOKEN cookie exists.
 */
export const authService = {
  async me() {
    return unwrap(await client.get('/me')).user
  },

  async login({ email, password, remember = false }) {
    await ensureCsrfCookie()
    const res = await client.post('/login', { email, password, remember })
    return { user: unwrap(res).user, message: res.data.message }
  },

  async register({ name, email, phone, password, password_confirmation }) {
    await ensureCsrfCookie()
    const res = await client.post('/register', { name, email, password, password_confirmation, ...(phone ? { phone } : {}) })
    return { user: unwrap(res).user, message: res.data.message }
  },

  async logout() {
    await ensureCsrfCookie()
    await client.post('/logout')
  },

  async updateProfile(fields) {
    await ensureCsrfCookie()
    const res = await client.put('/profile', fields)
    return { user: unwrap(res).user, message: res.data.message }
  },

  async changePassword({ current_password, password, password_confirmation }) {
    await ensureCsrfCookie()
    return (await client.put('/change-password', { current_password, password, password_confirmation })).data.message
  },

  async forgotPassword(email) {
    await ensureCsrfCookie()
    return (await client.post('/forgot-password', { email })).data.message
  },

  async resetPassword({ token, email, password, password_confirmation }) {
    await ensureCsrfCookie()
    return (await client.post('/reset-password', { token, email, password, password_confirmation })).data.message
  },

  /** Confirms the signed link from the verification email. `search` is the link's query string. */
  async verifyEmail(id, hash, search) {
    return (await client.get(`/email/verify/${id}/${hash}${search}`)).data.message
  },

  async resendVerification() {
    await ensureCsrfCookie()
    return (await client.post('/email/verification-notification')).data.message
  },
}

export const adminService = {
  async dashboard() {
    return unwrap(await client.get('/admin/dashboard'))
  },

  async users(params = {}) {
    return unwrap(await client.get('/admin/users', { params }))
  },

  async updateRole(userId, role) {
    await ensureCsrfCookie()
    return unwrap(await client.patch(`/admin/users/${userId}/role`, { role })).user
  },
}
