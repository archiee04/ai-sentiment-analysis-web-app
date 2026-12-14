import axios from 'axios'

// The only place that knows the backend's address. No secrets live in the
// frontend: the LLM key stays on the server.
export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000'

const client = axios.create({
  baseURL: `${API_BASE_URL}/api`,
  timeout: 30000, // LLM calls can take several seconds; fail rather than hang
  headers: { 'Content-Type': 'application/json' },
})

export default client
