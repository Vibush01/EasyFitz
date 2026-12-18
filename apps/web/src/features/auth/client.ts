export type Identity = { id: string, name: string, views: string[], gymIds: string[] }

export type Session = Identity & { csrfToken: string }

// Send only an invalidation signal. Each window gets its own answer from the API.
const sessions = typeof BroadcastChannel === 'undefined' ? null : new BroadcastChannel('easyfittrack-session')
const stale = new EventTarget()

export class ApiError extends Error {
  constructor(readonly status: number, message: string) { super(message) }
}

export async function api(path: string, options: RequestInit = {}) {
  const response = await fetch('/api/v1/' + path, { ...options, cache: 'no-store' })
  if (!response.ok) {
    const json = await response.json().catch(() => null)
    if (!path.startsWith('auth/') && (response.status === 401 ||
        ['SESSION_CHANGED', 'CSRF'].includes(json?.error?.code))) {
      stale.dispatchEvent(new Event('invalidate'))
    }
    throw new ApiError(response.status, json?.error?.message ?? 'Connection unavailable. Try again.')
  }
  return response
}

async function readIdentity(view: string | undefined, signal: AbortSignal): Promise<Session> {
  const response = await api(view ? 'auth/workspaces/' + encodeURIComponent(view) : 'auth/me', { signal })
  return { ...await response.json(), csrfToken: response.headers.get('X-CSRF-Token') }
}

// Another tab can replace the shared session while an earlier focus check is in flight.
export function watchIdentity(view: string | undefined, ready: (user: Session | undefined) => void, failed: (error: unknown) => void) {
  let current: AbortController | undefined
  let retryOnReconnect = false
  async function check() {
    current?.abort()
    retryOnReconnect = false
    current = new AbortController()
    const { signal } = current
    try {
      const user = await readIdentity(view, signal)
      if (!signal.aborted) ready(user)
    } catch (error) {
      if (!signal.aborted) {
        retryOnReconnect = error instanceof TypeError
        failed(error)
      }
    }
  }
  function invalidate() {
    ready(undefined)
    void check()
  }
  function reconnect() {
    if (retryOnReconnect) void check()
  }
  function restored(event: PageTransitionEvent) {
    if (event.persisted) invalidate()
  }
  void check()
  sessions?.addEventListener('message', invalidate)
  stale.addEventListener('invalidate', invalidate)
  window.addEventListener('online', reconnect)
  window.addEventListener('pageshow', restored)
  window.addEventListener('focus', check)
  return () => {
    current?.abort()
    sessions?.removeEventListener('message', invalidate)
    stale.removeEventListener('invalidate', invalidate)
    window.removeEventListener('online', reconnect)
    window.removeEventListener('pageshow', restored)
    window.removeEventListener('focus', check)
  }
}

export async function signOut(csrfToken: string) {
  await api('auth/logout', { method: 'POST', keepalive: true, headers: { 'X-CSRF-Token': csrfToken } })
  sessions?.postMessage('invalidate')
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
  if (path === 'login') {
    sessions?.postMessage('invalidate')
    return response.json()
  }
}

export function messageFor(error: unknown) {
  return error instanceof ApiError ? error.message : 'Connection unavailable. Try again.'
}
