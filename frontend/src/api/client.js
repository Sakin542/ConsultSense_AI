import axios from 'axios'

export const USE_MOCK = import.meta.env.VITE_USE_MOCK !== 'false'

export const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000/api/v1'

// Sanctum serves the CSRF cookie from the API host root, not under /api/v1.
const CSRF_URL = `${new URL(API_URL).origin}/sanctum/csrf-cookie`

/**
 * Auth uses Laravel Sanctum's cookie (session) flow: the browser keeps an
 * httpOnly session cookie, and Axios copies the XSRF-TOKEN cookie into the
 * X-XSRF-TOKEN header on every write. Nothing secret lives in localStorage.
 */
const client = axios.create({
  baseURL: API_URL,
  headers: { Accept: 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
  withCredentials: true,
  // The API is on another port, so Axios must be told to send the XSRF header cross-origin.
  withXSRFToken: true,
})

let csrfRequest = null

/** Fetches (once at a time) the XSRF-TOKEN cookie needed before login, register and other writes. */
export function ensureCsrfCookie() {
  csrfRequest ??= axios.get(CSRF_URL, { withCredentials: true }).finally(() => {
    csrfRequest = null
  })
  return csrfRequest
}

client.interceptors.response.use(
  (res) => res,
  async (error) => {
    const { config, response } = error
    // 419 = CSRF token missing or expired: refresh the cookie and retry once.
    if (response?.status === 419 && config && !config._csrfRetried) {
      config._csrfRetried = true
      await ensureCsrfCookie()
      return client(config)
    }
    return Promise.reject(error)
  },
)

// Earlier builds stored a demo token and the user in localStorage; remove them.
try {
  localStorage.removeItem('cs_token')
  localStorage.removeItem('cs_user')
} catch {
  /* storage unavailable */
}

/** Unwraps the API envelope { success, message, data }. */
export const unwrap = (res) => res.data?.data ?? res.data

/** The server's message for a failed request, or a fallback. */
export function errorMessage(error, fallback = 'Something went wrong. Please try again.') {
  if (!error?.response) return 'Cannot reach the server. Check your connection and that the API is running.'
  return error.response.data?.message || fallback
}

/** Field errors from a 422 response, as { field: 'first message' }. */
export function fieldErrors(error) {
  const errors = error?.response?.status === 422 ? error.response.data?.errors : null
  return errors ? Object.fromEntries(Object.entries(errors).map(([k, v]) => [k, v[0]])) : {}
}

/** Resolves mock data after a short delay so loading states are visible. */
export const mock = (data, ms = 450) => new Promise((resolve) => setTimeout(() => resolve(structuredClone(data)), ms))

export default client
