import { useEffect, useState } from 'react'
import { api, messageFor, type Session } from '../auth/client'

export function useResource<T>(path: string, user: Session | undefined, version: number, list = false): { value?: T, error?: string } {
  const [result, setResult] = useState<{ key: string, value?: T, error?: string }>()
  const key = path + ':' + version
  useEffect(() => {
    const controller = new AbortController()
    const signal = controller.signal
    async function load() {
      let url = path
      const rows = []
      do {
        const response = await api(url, { signal, headers: user ? { 'X-CSRF-Token': user.csrfToken } : {} })
        const data = await response.json()
        if (signal.aborted) return
        if (!list) {
          setResult({ key, value: data })
          return
        }
        rows.push(...data.items)
        url = data.nextCursor ? path + (path.includes('?') ? '&' : '?') + 'cursor=' + data.nextCursor : ''
      } while (url)
      setResult({ key, value: rows as T })
    }
    void load().catch(err => {
      if (!signal.aborted) setResult({ key, error: messageFor(err) })
    })
    return () => controller.abort()
  }, [key, path, user?.csrfToken, list])
  return result?.key === key ? result : {}
}

export function Loading({ error, retry }: { error?: string, retry: () => void }) {
  return error ? <p role="alert">{error} <button className="retry" onClick={retry}>Refresh</button></p> :
    <p role="status">Loading…</p>
}

const inr = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' })

export function price(paise: number) {
  return paise ? inr.format(paise / 100).replace(/\.00$/, '') : 'Free'
}
