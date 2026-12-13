import { useState, type FormEvent, type ReactNode } from 'react'
import { api, messageFor, type Session } from '../auth/client'

export function indiaMinute(date = new Date()) {
  return new Date(date.getTime() + 330 * 60_000).toISOString().slice(0, 16)
}

export type EditorProps = { user: Session, close: (saved?: boolean) => void }

type Props = EditorProps & {
  path: 'me/meals' | 'me/weights' | 'me/nutrition/targets'
  submit: string
  children: ReactNode
  payload: (fields: FormData) => object
}

export function LogForm({ user, close, path, submit, payload, children }: Props) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [key] = useState(() => crypto.randomUUID())
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return
    const fields = new FormData(event.currentTarget)
    setBusy(true)
    setError('')
    const replace = path === 'me/nutrition/targets'
    try {
      await api(path, {
        method: replace ? 'PUT' : 'POST',
        headers: {
          'Content-Type': 'application/json', 'X-CSRF-Token': user.csrfToken,
          ...(!replace && { 'Idempotency-Key': key }),
        },
        body: JSON.stringify(payload(fields)),
      })
      close(true)
    } catch (err) {
      setError(messageFor(err))
      setBusy(false)
    }
  }
  return <form className="profile-form" onSubmit={save}>
    <fieldset disabled={busy}>
      {children}
      {error && <p role="alert">{error}</p>}
      <div className="form-actions">
        <button className="primary">{busy ? 'Saving…' : submit}</button>
        <button type="button" className="plain" onClick={() => close()}>Cancel</button>
      </div>
    </fieldset>
  </form>
}
