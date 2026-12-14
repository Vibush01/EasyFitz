import { useState } from 'react'
import { sources, topics, type InboxPage } from '@easyfittrack/profiles/contact'
import { api, messageFor, type Session } from '../auth/client'
import { useResource } from '../gyms/resources'
import { Icon } from '../../app/Icon'
import './contact.css'

const date = new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Kolkata' })

export function ContactInbox({ user }: { user: Session }) {
  const [status, setStatus] = useState('open')
  const [category, setCategory] = useState('')
  const [pages, setPages] = useState<string[]>([])
  const [reload, setReload] = useState(0)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const cursor = pages.at(-1)
  const token = user.csrfToken

  const params = new URLSearchParams({ status })
  if (category) params.set('category', category)
  if (cursor) params.set('cursor', cursor)
  const { value: page, error: loadError } = useResource<InboxPage>('admin/contacts?' + params, user, reload)

  function refresh(message = '') {
    setError('')
    setPages([])
    setNotice(message)
    setReload(value => value + 1)
  }
  async function resolve(id: string) {
    if (busy) return
    setBusy(true)
    setNotice('')
    setError('')
    try {
      await api('admin/contacts/' + id + '/resolve', { method: 'POST', headers: { 'X-CSRF-Token': token } })
      refresh('Message moved to Resolved.')
    } catch (err) {
      setError(messageFor(err))
    } finally {
      setBusy(false)
    }
  }

  return <div className="profile-card profile-form inbox">
    <h2>Contact inbox</h2>
    <p>Public website messages · Times in India Standard Time</p>
    <fieldset className="inbox-filters" disabled={busy}>
      <label>Status<select value={status} onChange={e => { setStatus(e.target.value); refresh() }}>
        <option value="open">Open</option><option value="resolved">Resolved</option>
      </select></label>
      <label>Category<select value={category} onChange={e => { setCategory(e.target.value); refresh() }}>
        <option value="">All categories</option>{topics.map(topic => <option key={topic}>{topic}</option>)}
      </select></label>
      <button className="retry" onClick={() => refresh()}><Icon name="refresh" size={16}/> Refresh inbox</button>
    </fieldset>
    {(error || loadError) && <p role="alert">{error || loadError}</p>}
    {notice && <p role="status">{notice}</p>}
    {!page && !loadError && <p>Loading messages…</p>}
    {page && !page.items.length && <p>No {status} messages for this selection.</p>}
    {page?.items.map(row => <details key={row.id}>
      <summary>
        <span className="eyebrow">{row.category}</span>
        <strong>{row.subject}</strong>
        <span>{row.name} · {date.format(new Date(row.createdAt))}</span>
      </summary>
      <p>{row.email} · From {sources[row.source]} page</p>
      <div className="inbox-message">{row.message}</div>
      {row.resolvedAt ? <p>Resolved {date.format(new Date(row.resolvedAt))}</p> :
        <button className="primary" disabled={busy} onClick={() => resolve(row.id)}>Mark resolved</button>}
    </details>)}
    <div className="flex gap-5">
      {cursor && <button className="retry" disabled={busy} onClick={() => setPages(pages.slice(0, -1))}>Newer messages</button>}
      {page?.nextCursor && <button className="retry" disabled={busy} onClick={() => setPages([...pages, page.nextCursor!])}>Older messages</button>}
    </div>
  </div>
}
