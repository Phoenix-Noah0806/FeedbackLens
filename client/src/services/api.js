import axios from 'axios'
import { clearAccessToken, getAccessToken } from '../utils/tokenStorage'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000',
  headers: { 'Content-Type': 'application/json' },
})

let unauthorizedHandler = null
let handlingUnauthorized = false

export function setUnauthorizedHandler(handler) {
  unauthorizedHandler = handler
}

export function resetUnauthorizedGuard() {
  handlingUnauthorized = false
}

api.interceptors.request.use((config) => {
  if (config.skipAuth) {
    delete config.headers.Authorization
  } else {
    const token = getAccessToken()
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
      config.authenticatedRequest = true
    }
  }
  return config
})

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (
      error?.response?.status === 401 &&
      error?.config?.authenticatedRequest &&
      !handlingUnauthorized
    ) {
      handlingUnauthorized = true
      clearAccessToken()
      unauthorizedHandler?.()
    }
    return Promise.reject(error)
  },
)

export default api
