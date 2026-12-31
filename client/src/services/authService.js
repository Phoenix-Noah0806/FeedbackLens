import api from './api'

export function registerBusiness(payload) {
  return api.post('/api/auth/register', payload, {
    skipAuth: true,
    skipSessionLogout: true,
  })
}

export function loginBusiness(payload) {
  return api.post('/api/auth/login', payload, {
    skipAuth: true,
    skipSessionLogout: true,
  })
}

export function getCurrentUser() {
  return api.get('/api/auth/me', { authRequired: true })
}
