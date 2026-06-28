export const API_BASE_URL = import.meta.env?.VITE_API_BASE_URL || 'http://localhost:8080'

export class UnauthorizedError extends Error {
  constructor(message = 'Your session has expired. Please log in again.') {
    super(message)
    this.name = 'UnauthorizedError'
  }
}

export function isUnauthorizedError(error) {
  return error instanceof UnauthorizedError
}

export function authHeaders(token) {
  return {
    Authorization: `Bearer ${token}`,
  }
}

export async function request(path, options = {}) {
  const hasBearerToken = Boolean(options.headers?.Authorization)
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
  })

  const contentType = response.headers.get('content-type')
  const payload = contentType?.includes('application/json')
    ? await response.json()
    : null

  if (response.status === 401 && hasBearerToken) {
    throw new UnauthorizedError(payload?.message)
  }

  if (!response.ok || payload?.success === false) {
    throw new Error(payload?.message || `Request failed with ${response.status}`)
  }

  return payload
}
