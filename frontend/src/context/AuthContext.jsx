import { createContext, startTransition, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import client from '../api/client'
import { authService } from '../services/authService'

const AuthContext = createContext(null)

/**
 * Holds the signed-in user. The session itself lives in an httpOnly cookie
 * set by Laravel, so on every page load we ask the API who we are (GET /me).
 *
 * status: 'loading' while that check runs, then 'authenticated' or 'guest'.
 */
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [status, setStatus] = useState('loading')

  const applyUser = useCallback((next) => {
    setUser(next)
    setStatus(next ? 'authenticated' : 'guest')
    return next
  }, [])

  const fetchUser = useCallback(async () => {
    try {
      return applyUser(await authService.me())
    } catch (error) {
      if (error.response?.status === 401) return applyUser(null)
      // Network or server error: don't pretend the user is logged out for good.
      setStatus((s) => (s === 'loading' ? 'guest' : s))
      throw error
    }
  }, [applyUser])

  useEffect(() => {
    fetchUser().catch(() => {})
  }, [fetchUser])

  // Any 401 from the API (expired session, logout in another tab) signs the UI out.
  useEffect(() => {
    const id = client.interceptors.response.use(
      (res) => res,
      (error) => {
        if (error.response?.status === 401 && !error.config?.url?.endsWith('/login')) applyUser(null)
        return Promise.reject(error)
      },
    )
    return () => client.interceptors.response.eject(id)
  }, [applyUser])

  const value = useMemo(() => {
    const permissions = user?.permissions ?? []
    return {
      user,
      status,
      isLoading: status === 'loading',
      isAuthenticated: status === 'authenticated',
      role: user?.role ?? null,
      isAdmin: user?.role === 'admin',
      isVerified: Boolean(user?.email_verified),
      hasPermission: (permission) => permissions.includes(permission),
      fetchUser,
      setUser: applyUser,
      login: async (credentials) => {
        const { user: next, message } = await authService.login(credentials)
        applyUser(next)
        return { user: next, message }
      },
      register: async (payload) => {
        const { user: next, message } = await authService.register(payload)
        applyUser(next)
        return { user: next, message }
      },
      /**
       * Ends the session on the server, then clears the user. `beforeClear`
       * runs in the same React update (e.g. navigate home), so protected
       * routes don't bounce to /login on the way out.
       */
      logout: async (beforeClear) => {
        try {
          await authService.logout()
        } finally {
          beforeClear?.()
          // React Router navigates inside a transition (v7_startTransition); clearing the
          // user in one too makes both land in the same render.
          startTransition(() => applyUser(null))
        }
      },
    }
  }, [user, status, fetchUser, applyUser])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used inside <AuthProvider>')
  return context
}

/** Where a user lands after logging in, unless they were sent to login from another page. */
export const homeFor = (user) => (user?.role === 'admin' ? '/admin/dashboard' : '/dashboard')
