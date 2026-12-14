import client from './client'

// One function per backend endpoint. Components call these, never axios directly.

export async function submitFeedback(payload) {
  const { data } = await client.post('/feedback', payload)
  return data
}

export async function listFeedback({ limit = 20, skip = 0 } = {}) {
  const { data } = await client.get('/feedback', { params: { limit, skip } })
  return data
}

export async function getFeedback(id) {
  const { data } = await client.get(`/feedback/${id}`)
  return data
}

export async function retryFeedbackAnalysis(id) {
  const { data } = await client.post(`/feedback/${id}/analyze`)
  return data
}

export async function analyzeText(text) {
  const { data } = await client.post('/analyze', { text })
  return data
}

export async function listAnalyses({ limit = 10 } = {}) {
  const { data } = await client.get('/analyses', { params: { limit } })
  return data
}

export async function getStats() {
  const { data } = await client.get('/stats')
  return data
}

/** Turn any axios error into a short, human-readable message. */
export function getErrorMessage(err) {
  if (err?.code === 'ECONNABORTED') return 'The request timed out. Please try again.'
  if (!err?.response) return 'Cannot reach the server. Check your connection or that the API is running.'
  const { status, data } = err.response
  if (typeof data?.detail === 'string') return data.detail
  if (status >= 500) return 'The server ran into a problem. Please try again shortly.'
  return 'Something went wrong. Please try again.'
}

/** Map a 422 response to { fieldName: message } for inline form errors. */
export function getFieldErrors(err) {
  const errors = err?.response?.data?.errors
  if (!Array.isArray(errors)) return {}
  return Object.fromEntries(errors.map((e) => [e.field, e.message]))
}
