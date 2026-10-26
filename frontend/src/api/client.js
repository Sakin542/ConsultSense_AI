import axios from 'axios'

export const USE_MOCK = import.meta.env.VITE_USE_MOCK !== 'false'

export const TOKEN_KEY = 'cs_token'

const client = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:8000/api/v1',
  headers: { Accept: 'application/json' },
})

client.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY)
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

client.interceptors.response.use(
  (res) => res,
  (error) => {
    if (error.response?.status === 401) localStorage.removeItem(TOKEN_KEY)
    return Promise.reject(error)
  },
)

/** Resolves mock data after a short delay so loading states are visible. */
export const mock = (data, ms = 450) => new Promise((resolve) => setTimeout(() => resolve(structuredClone(data)), ms))

export default client
