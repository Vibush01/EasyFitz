export type Identity = { id: string, name: string, views: string[], gymIds: string[] }

export type Session = Identity & { csrfToken: string }

export class ApiError extends Error {
  constructor(readonly status: number, message: string) { super(message) }
}

export async function api(path: string, options: RequestInit = {}) {
  const response = await fetch('/api/v1/' + path, { ...options, cache: 'no-store' })
  if (!response.ok) {
    const json = await response.json().catch(() => null)
    throw new ApiError(response.status, json?.error?.message ?? 'Connection unavailable. Try again.')
  }
  return response
}

export async function readIdentity(view: string | undefined, signal: AbortSignal): Promise<Session> {
  const response = await api(view ? 'auth/workspaces/' + encodeURIComponent(view) : 'auth/me', { signal })
  return { ...await response.json(), csrfToken: response.headers.get('X-CSRF-Token') }
}

export async function signOut(csrfToken: string) {
  await api('auth/logout', { method: 'POST', keepalive: true, headers: { 'X-CSRF-Token': csrfToken } })
}

export function submit(path: 'login', fields: object): Promise<Identity>
export function submit(path: 'register', fields: object): Promise<void>
export async function submit(path: 'login' | 'register', fields: object) {
  const { csrfToken } = await (await api('auth/csrf')).json()
  const response = await api('auth/' + path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': csrfToken },
    body: JSON.stringify(fields),
  })
  if (path === 'login') return response.json()
}

export function messageFor(error: unknown) {
  return error instanceof ApiError ? error.message : 'Connection unavailable. Try again.'
}
