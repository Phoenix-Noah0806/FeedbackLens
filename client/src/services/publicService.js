import api from './api'

export function getPublicTarget(slug) {
  return api.get(`/api/public/targets/${encodeURIComponent(slug)}`, {
    skipAuth: true,
    public: true,
  })
}

export function submitPublicFeedback(slug, payload) {
  return api.post(
    `/api/public/targets/${encodeURIComponent(slug)}/feedback`,
    payload,
    { skipAuth: true, public: true },
  )
}
