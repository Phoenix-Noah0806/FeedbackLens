import { useEffect, useMemo, useState } from 'react'
import { AuthContext } from './authContextStore'
import { clearAccessToken, getAccessToken, setAccessToken } from '../utils/tokenStorage'
import {
  resetUnauthorizedGuard,
  setUnauthorizedHandler,
} from '../services/api'
import { loginBusiness, registerBusiness } from '../services/authService'


export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [token, setToken] = useState(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    setUnauthorizedHandler(() => {
      setUser(null)
      setToken(null)
      clearAccessToken()
    })
  }, [])

  const setSession = (nextToken, nextUser) => {
    setAccessToken(nextToken)
    setToken(nextToken)
    setUser(nextUser)
    resetUnauthorizedGuard()
  }

  const login = async (payload) => {
    setLoading(true)
    try {
      const response = await loginBusiness(payload)
      setSession(response.data.token, response.data.user)
      return response.data
    } finally {
      setLoading(false)
    }
  }

  const register = async (payload) => {
    setLoading(true)
    try {
      const response = await registerBusiness(payload)
      setSession(response.data.token, response.data.user)
      return response.data
    } finally {
      setLoading(false)
    }
  }

  const logout = () => {
    clearAccessToken()
    setToken(null)
    setUser(null)
  }

  const value = useMemo(
    () => ({
      user,
      token,
      isAuthenticated: Boolean(token && getAccessToken()),
      loading,
      setSession,
      login,
      register,
      logout,
    }),
    [user, token, loading],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
