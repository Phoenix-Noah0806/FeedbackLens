import api from './api'

export async function getTargets() {
  const response = await api.get('/api/targets')
  return response.data
}

export async function getTargetById(targetId) {
  const response = await api.get(`/api/targets/${encodeURIComponent(targetId)}`)
  return response.data
}

export async function createTarget(payload) {
  const response = await api.post('/api/targets', payload)
  return response.data
}

export async function updateTarget(targetId, payload) {
  const response = await api.patch(
    `/api/targets/${encodeURIComponent(targetId)}`,
    payload,
  )
  return response.data
}

export async function updateTargetStatus(targetId, isActive) {
  const response = await api.patch(
    `/api/targets/${encodeURIComponent(targetId)}/status`,
    { isActive },
  )
  return response.data
}
