import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { api, messageFor, type Session } from '../auth/client'

type FormProps = {
  user: Session
  path: string
  label: string
  method?: 'POST' | 'PATCH'
  fields: (form: FormData) => object
  done: (result: { id: string }) => void
  cancel?: () => void
  children: ReactNode
}

export function ActionForm({ user, path, label, method = 'POST', fields, done, cancel, children }: FormProps) {
  const [creationKey] = useState(() => path === 'gyms' || path.endsWith('/vacancies') ? crypto.randomUUID() : undefined)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const pending = useRef<AbortController | null>(null)
  const form = useRef<HTMLFormElement>(null)
  useEffect(() => {
    // Focus a field, or Cancel for a confirmation with no editable fields.
    form.current?.querySelector<HTMLElement>('input, select, textarea, button')?.focus()
  }, [])
  useEffect(() => () => pending.current?.abort(), [])

  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return
    const body = fields(new FormData(event.currentTarget))
    setBusy(true)
    setError('')
    const controller = new AbortController()
    pending.current = controller
    try {
      const response = await api(path, {
        method, signal: controller.signal, body: JSON.stringify(body),
        headers: {
          'Content-Type': 'application/json', 'X-CSRF-Token': user.csrfToken,
          ...(creationKey && { 'Idempotency-Key': creationKey }),
        },
      })
      const result = await response.json()
      if (!controller.signal.aborted) done(result)
    } catch (err) {
      if (!controller.signal.aborted) setError(messageFor(err))
    } finally {
      if (!controller.signal.aborted) setBusy(false)
    }
  }

  return <form ref={form} className="profile-form gym-form" onSubmit={send} onChange={() => setError('')}>
    {children}
    {error && <p role="alert">{error}</p>}
    <div className="form-actions">
      {cancel && <button className="plain" type="button" disabled={busy} onClick={cancel}>Cancel</button>}
      <button className="primary" disabled={busy}>{busy ? 'Saving…' : label}</button>
    </div>
  </form>
}
