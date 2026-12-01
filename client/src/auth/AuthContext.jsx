import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { api, getToken, setToken } from '@/lib/api'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  // If a token is saved, we are "loading" until the server confirms who it belongs to.
  const [loading, setLoading] = useState(() => Boolean(getToken()))

  useEffect(() => {
    if (!getToken()) return
    api
      .get('/auth/me')
      .then((response) => setUser(response.data))
      .catch(() => setToken(null))
      .finally(() => setLoading(false))
  }, [])

  const accept = useCallback((response) => {
    setToken(response.data.token)
    setUser(response.data.user)
    return response.data.user
  }, [])

  const login = useCallback(
    async (email, password) => accept(await api.post('/auth/login', { email, password })),
    [accept],
  )

  const register = useCallback(
    async (name, email, password) => accept(await api.post('/auth/register', { name, email, password })),
    [accept],
  )

  const logout = useCallback(() => {
    setToken(null)
    setUser(null)
  }, [])

  const value = useMemo(
    () => ({ user, loading, login, register, logout }),
    [user, loading, login, register, logout],
  )
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used inside AuthProvider')
  return context
}
