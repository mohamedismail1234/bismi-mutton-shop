import axios from 'axios'

export const CUSTOMER_TOKEN_STORAGE_KEY = 'bismi_customer_token_v1'

const rawBase = (import.meta.env.VITE_API_BASE_URL || '').trim().replace(/\/+$/, '')

export function getStoredCustomerToken() {
  try {
    return localStorage.getItem(CUSTOMER_TOKEN_STORAGE_KEY) || ''
  } catch {
    return ''
  }
}

export function setStoredCustomerToken(token) {
  try {
    if (token) {
      localStorage.setItem(CUSTOMER_TOKEN_STORAGE_KEY, token)
    } else {
      localStorage.removeItem(CUSTOMER_TOKEN_STORAGE_KEY)
    }
  } catch {
    // Non-fatal if storage is blocked
  }
}

export function clearStoredCustomerToken() {
  try {
    localStorage.removeItem(CUSTOMER_TOKEN_STORAGE_KEY)
  } catch {
    // Non-fatal
  }
}

export const apiClient = axios.create({
  baseURL: rawBase,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
})

let unauthorizedHandler = null

export function setUnauthorizedHandler(fn) {
  unauthorizedHandler = typeof fn === 'function' ? fn : null
}

apiClient.interceptors.request.use((config) => {
  const token = getStoredCustomerToken()
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status
    const reqUrl = String(error?.config?.url || '')
    const isAuthAttempt = reqUrl.includes('/auth/login') || reqUrl.includes('/auth/register')
    if (status === 401 && !isAuthAttempt && unauthorizedHandler) {
      unauthorizedHandler()
    }
    return Promise.reject(error)
  }
)

export function extractApiError(err, fallback = 'Something went wrong. Please try again.') {
  const serverMsg = err?.response?.data?.error
  if (serverMsg && typeof serverMsg === 'string') return serverMsg
  if (err?.code === 'ECONNABORTED') return 'Request timed out. Please check your connection.'
  if (err?.message === 'Network Error' || err?.response?.status >= 502) {
    return 'Cannot reach the BISMI backend server. Make sure the Node.js server is running on port 5050.'
  }
  return err?.message || fallback
}
