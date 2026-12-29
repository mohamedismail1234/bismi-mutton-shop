import { useCallback, useEffect, useMemo, useState } from 'react'
import { CustomerAuthContext } from '../hooks/useCustomerAuth'
import {
  clearStoredCustomerToken,
  getStoredCustomerToken,
  setStoredCustomerToken,
  setUnauthorizedHandler,
} from '../services/apiClient'
import {
  fetchCustomerProfile,
  loginCustomer,
  registerCustomer,
} from '../services/customerService'

export function CustomerAuthProvider({ children }) {
  const [customer, setCustomer] = useState(null)
  const [token, setToken] = useState(() => getStoredCustomerToken())
  const [loading, setLoading] = useState(() => Boolean(getStoredCustomerToken()))

  const logout = useCallback(() => {
    clearStoredCustomerToken()
    setToken('')
    setCustomer(null)
  }, [])

  useEffect(() => {
    setUnauthorizedHandler(logout)
    return () => setUnauthorizedHandler(null)
  }, [logout])

  useEffect(() => {
    let active = true
    if (!token) {
      return undefined
    }
    fetchCustomerProfile()
      .then((profile) => {
        if (active) setCustomer(profile)
      })
      .catch(() => {
        if (active) logout()
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [token, logout])

  const login = useCallback(async ({ identifier, password }) => {
    const res = await loginCustomer({ identifier, password })
    setStoredCustomerToken(res.token)
    setToken(res.token)
    setCustomer(res.customer)
    setLoading(false)
    return res.customer
  }, [])

  const register = useCallback(async ({ fullName, mobile, email, password }) => {
    const res = await registerCustomer({ fullName, mobile, email, password })
    setStoredCustomerToken(res.token)
    setToken(res.token)
    setCustomer(res.customer)
    setLoading(false)
    return res.customer
  }, [])

  const loginWithToken = useCallback(async (newToken) => {
    setStoredCustomerToken(newToken)
    setToken(newToken)
    setLoading(true)
    try {
      const profile = await fetchCustomerProfile()
      setCustomer(profile)
      return profile
    } catch (err) {
      logout()
      throw err
    } finally {
      setLoading(false)
    }
  }, [logout])

  const refreshProfile = useCallback(async () => {
    if (!getStoredCustomerToken()) return null
    const profile = await fetchCustomerProfile()
    setCustomer(profile)
    return profile
  }, [])

  const updateLocalCustomer = useCallback((profile) => {
    setCustomer(profile)
  }, [])

  const value = useMemo(
    () => ({
      customer,
      token,
      loading,
      isAuthenticated: Boolean(token && customer),
      login,
      register,
      loginWithToken,
      logout,
      refreshProfile,
      updateLocalCustomer,
    }),
    [customer, token, loading, login, register, loginWithToken, logout, refreshProfile, updateLocalCustomer]
  )

  return <CustomerAuthContext.Provider value={value}>{children}</CustomerAuthContext.Provider>
}
