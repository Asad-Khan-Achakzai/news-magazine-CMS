// Axios client for the newsroom backend API.
// - Access token lives in memory only (never localStorage).
// - The refresh token is an httpOnly cookie managed by the backend.
// - On 401, one silent refresh is attempted, then the request is retried.
import axios from 'axios'

const baseURL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api/v1'

let accessToken = null
let onSessionExpired = null

export function setAccessToken(token) {
  accessToken = token
}

export function getAccessToken() {
  return accessToken
}

export function setSessionExpiredHandler(handler) {
  onSessionExpired = handler
}

export const api = axios.create({
  baseURL,
  withCredentials: true
})

api.interceptors.request.use(config => {
  if (accessToken) {
    config.headers.Authorization = `Bearer ${accessToken}`
  }

  return config
})

let refreshPromise = null

async function refreshSession() {
  // Deduplicate concurrent refreshes.
  if (!refreshPromise) {
    refreshPromise = axios
      .post(`${baseURL}/auth/refresh`, null, { withCredentials: true })
      .then(res => {
        accessToken = res.data.accessToken

        return res.data
      })
      .finally(() => {
        refreshPromise = null
      })
  }

  return refreshPromise
}

api.interceptors.response.use(
  response => response,
  async error => {
    const original = error.config
    const status = error.response?.status

    const isAuthRoute = original?.url?.includes('/auth/login') || original?.url?.includes('/auth/refresh')

    if (status === 401 && original && !original._retried && !isAuthRoute) {
      original._retried = true

      try {
        await refreshSession()

        return api(original)
      } catch {
        accessToken = null

        if (onSessionExpired) onSessionExpired()
      }
    }

    return Promise.reject(error)
  }
)

export { refreshSession }
