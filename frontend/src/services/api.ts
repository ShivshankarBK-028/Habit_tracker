const baseUrl = (import.meta.env.VITE_API_BASE_URL || '/api').replace(/\/$/, '')
const TOKEN_KEY = 'disciplineos.sessionToken'

export const getSessionToken = () => localStorage.getItem(TOKEN_KEY)
export const saveSessionToken = (token: string) => localStorage.setItem(TOKEN_KEY, token)
export const clearSessionToken = () => localStorage.removeItem(TOKEN_KEY)

export class ApiError extends Error {
  constructor(message: string, readonly status?: number) { super(message); this.name = 'ApiError' }
}

export async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  let response: Response
  try {
    response = await fetch(`${baseUrl}${path}`, {
      ...init,
      headers: { Accept: 'application/json', ...(init.body ? { 'Content-Type': 'application/json' } : {}), ...(getSessionToken() ? { Authorization: `Bearer ${getSessionToken()}` } : {}), ...init.headers },
    })
  } catch {
    throw new ApiError('Could not reach DisciplineOS API. Make sure the backend and MongoDB are running.')
  }
  if (!response.ok) {
    let message = `Request failed (${response.status})`
    try { const body = await response.json() as { message?: string }; if (body.message) message = body.message } catch { /* use status message */ }
    throw new ApiError(message, response.status)
  }
  if (response.status === 204) return undefined as T
  return response.json() as Promise<T>
}

export interface HealthResponse { status: string; service: string }
export const getApiHealth = () => request<HealthResponse>('/health')

export interface AuthUser { id: string; username: string; profileId: string; profileName: string; admin: boolean }
export const authApi = {
  login: async (username: string, password: string) => {
    const result = await request<{ token: string; user: AuthUser }>('/auth/login', { method: 'POST', body: JSON.stringify({ username, password }) })
    saveSessionToken(result.token)
    return result.user
  },
  me: () => request<AuthUser>('/auth/me'),
  logout: clearSessionToken,
}
