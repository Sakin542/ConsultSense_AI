import { createContext, useContext, useState } from 'react'
import { TOKEN_KEY } from '../api/client'
import { authService } from '../services'

const USER_KEY = 'cs_user'
const AuthContext = createContext(null)

function readUser() {
  try {
    return JSON.parse(localStorage.getItem(USER_KEY))
  } catch {
    return null
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(readUser)

  const persist = ({ token, user }) => {
    localStorage.setItem(TOKEN_KEY, token)
    localStorage.setItem(USER_KEY, JSON.stringify(user))
    setUser(user)
    return user
  }

  const value = {
    user,
    isAuthenticated: Boolean(user),
    login: async (email, password) => persist(await authService.login(email, password)),
    register: async (payload) => persist(await authService.register(payload)),
    logout: async () => {
      await authService.logout().catch(() => {})
      localStorage.removeItem(TOKEN_KEY)
      localStorage.removeItem(USER_KEY)
      setUser(null)
    },
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export const useAuth = () => useContext(AuthContext)
