'use client'

// React Imports
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'

// Lib Imports
import { api, refreshSession, setAccessToken, setSessionExpiredHandler } from '@/libs/api'

const AuthContext = createContext(null)

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null)
  const [initializing, setInitializing] = useState(true)

  // Try to restore the session from the httpOnly refresh cookie on first load.
  useEffect(() => {
    let cancelled = false

    refreshSession()
      .then(data => {
        if (!cancelled) setUser(data.user)
      })
      .catch(() => {
        if (!cancelled) setUser(null)
      })
      .finally(() => {
        if (!cancelled) setInitializing(false)
      })

    setSessionExpiredHandler(() => setUser(null))

    return () => {
      cancelled = true
    }
  }, [])

  const login = useCallback(async (email, password) => {
    const res = await api.post('/auth/login', { email, password })

    setAccessToken(res.data.accessToken)
    setUser(res.data.user)

    return res.data.user
  }, [])

  const logout = useCallback(async () => {
    try {
      await api.post('/auth/logout')
    } catch {
      // Session is cleared locally regardless.
    }

    setAccessToken(null)
    setUser(null)
  }, [])

  const hasPermission = useCallback(
    permission => Boolean(user?.role?.permissions?.includes(permission)),
    [user]
  )

  const value = useMemo(
    () => ({ user, initializing, login, logout, hasPermission }),
    [user, initializing, login, logout, hasPermission]
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export const useAuth = () => {
  const ctx = useContext(AuthContext)

  if (!ctx) throw new Error('useAuth must be used within AuthProvider')

  return ctx
}
