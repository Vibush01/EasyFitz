import { useEffect, useLayoutEffect, useRef, useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import type { ChatContact, ChatGym, ChatMessage, ChatThread, MessagePage } from '@easyfittrack/profiles/chat'
import { Icon } from '../../app/Icon'
import { ApiError, messageFor } from '../auth/client'
import { chatRequest, type Channel } from './useInbox'

const date = new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeZone: 'Asia/Kolkata' })
const time = new Intl.DateTimeFormat('en-IN', { timeStyle: 'short', timeZone: 'Asia/Kolkata' })
const cutoff = new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', dateStyle: 'medium', timeStyle: 'short' })
type Props = {
  channel: Channel, person: ChatContact, thread?: ChatThread, revision: number,
  gym: ChatGym, member: boolean, refresh: () => void, back: () => void,
}

export function Person({ person }: { person: ChatContact }) {
  return <span className={'chat-avatar ' + person.role} aria-hidden="true">
    {person.name.split(/\s+/).slice(0, 2).map(word => word[0]).join('').toUpperCase()}
  </span>
}

function Composer({ channel, person, id, refresh }: Pick<Props, 'channel' | 'person' | 'refresh'> & { id?: string }) {
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const request = useRef<{ text: string, requestId: string } | null>(null)
  const pending = useRef<AbortController | null>(null)
  const field = useRef<HTMLTextAreaElement>(null)
  useEffect(() => () => pending.current?.abort(), [])
  async function submit(event: FormEvent) {
    event.preventDefault()
    if (busy || !text.trim()) return
    if (!request.current || request.current.text !== text) request.current = { text, requestId: crypto.randomUUID() }
    const controller = new AbortController()
    pending.current = controller
    setBusy(true)
    setError('')
    try {
      await chatRequest(channel, id ? 'threads/' + id + '/messages' : 'threads', controller.signal, {
        ...request.current, version: person.version, ...(!id && { recipient: person.id, role: person.role }),
      })
      if (controller.signal.aborted) return
      request.current = null
      setText('')
      refresh()
      field.current?.focus()
    } catch (error) {
      if (controller.signal.aborted) return
      setError(messageFor(error))
      if (error instanceof ApiError && error.status === 404) refresh()
    } finally {
      if (!controller.signal.aborted) setBusy(false)
    }
  }
  return <form className="chat-compose" onSubmit={submit}>
    {error && <p role="alert">{error}</p>}
    <div><textarea aria-label="Message" rows={2} ref={field} value={text} readOnly={busy}
      placeholder="Write a message…" maxLength={1000} onChange={event => {
        setText(event.target.value)
        setError('')
      }} onKeyDown={event => {
        if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
          event.preventDefault()
          event.currentTarget.form?.requestSubmit()
        }
      }}/>
      <button disabled={busy || !text.trim()} aria-label={error ? 'Retry send' : 'Send message'}>
        {busy ? 'Sending…' : error ? 'Retry' : <><span>Send</span><Icon name="send" size={17}/></>}
      </button>
    </div>
    {text.length > 900 && <small>{text.length} / 1000</small>}
  </form>
}

export function Conversation({ channel, person, thread, revision, gym, member, refresh, back }: Props) {
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [older, setOlder] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [bottom, setBottom] = useState(true)
  const [visible, setVisible] = useState(!document.hidden)
  const log = useRef<HTMLDivElement>(null)
  const anchor = useRef<number | null>(null)
  const pinned = useRef(true)
  const last = useRef<number | undefined>(undefined)
  const earlier = useRef<AbortController | null>(null)
  const { query, token } = channel
  const { version } = person
  const id = thread?.thread
  const path = 'threads/' + id
  const history = path + '/messages?version=' + version
  const latest = messages.at(-1)?.sequence

  useEffect(() => {
    function visibility() { setVisible(!document.hidden) }
    document.addEventListener('visibilitychange', visibility)
    return () => {
      document.removeEventListener('visibilitychange', visibility)
      earlier.current?.abort()
    }
  }, [])

  useEffect(() => {
    if (!id) return
    const controller = new AbortController()
    const { signal } = controller
    async function update() {
      do {
        const cursor = last.current
        const page = await chatRequest<MessagePage>({ query, token }, history +
          (cursor ? '&after=' + cursor : ''), signal)
        if (signal.aborted) return
        setError('')
        if (!cursor) setOlder(page.more)
        if (!page.items.length) break
        last.current = page.items.at(-1)!.sequence
        setMessages(current => [...current, ...page.items])
        if (!cursor || !page.more) break
      } while (!signal.aborted)
    }
    void update().catch(err => {
      if (signal.aborted) return
      if (err instanceof ApiError && err.status === 404) {
        setMessages([])
        last.current = undefined
        refresh()
      }
      setError(messageFor(err))
    })
    return () => controller.abort()
  }, [id, history, query, token, revision, refresh])

  useEffect(() => {
    if (!bottom || !visible || !latest || !thread?.unread) return
    const controller = new AbortController()
    void chatRequest({ query, token }, path + '/read', controller.signal, { version, sequence: latest })
      .catch(err => { if (!controller.signal.aborted) setError(messageFor(err)) })
    return () => controller.abort()
  }, [bottom, visible, latest, thread?.unread, path, query, token, version, revision])

  useLayoutEffect(() => {
    const area = log.current
    if (!area) return
    if (anchor.current !== null) {
      area.scrollTop = area.scrollHeight - anchor.current
      anchor.current = null
    } else if (pinned.current) area.scrollTop = area.scrollHeight
  }, [messages])

  async function loadOlder() {
    if (loading || !messages.length) return
    setLoading(true)
    const controller = new AbortController()
    earlier.current = controller
    try {
      const page = await chatRequest<MessagePage>(channel, history + '&before=' + messages[0]!.sequence, controller.signal)
      if (controller.signal.aborted || !log.current) return
      anchor.current = log.current.scrollHeight - log.current.scrollTop
      setMessages(rows => [...page.items, ...rows])
      setOlder(page.more)
    } catch (err) {
      if (!controller.signal.aborted) setError(messageFor(err))
    } finally { if (!controller.signal.aborted) setLoading(false) }
  }

  return <div className="chat-detail">
    <div className="chat-partner">
      <button className="chat-back chat-icon" aria-label="Back to inbox" onClick={back}><Icon name="back" size={18}/></button>
      <Person person={person}/>
      <div><h3>{person.name}</h3><p>{person.role === 'owner' ? 'Gym owner' : person.role} · {gym.name}</p></div>
    </div>
    <div className="chat-scroll" ref={log} onScroll={event => {
      const item = event.currentTarget
      pinned.current = item.scrollHeight - item.scrollTop - item.clientHeight < 40
      setBottom(pinned.current)
    }}>
      {older && <button className="chat-earlier" onClick={loadOlder} disabled={loading}>
        {loading ? 'Loading…' : 'Load earlier messages'}</button>}
      {!messages.length && !error && <p className="chat-intro">
        {thread?.updated ? 'Loading messages…' : 'Start a private conversation with ' + person.name + '.'}
      </p>}
      <div role="log" aria-live="polite" aria-label="Conversation">
        {messages.map((message, index) => {
          const sent = new Date(message.sentAt)
          const day = date.format(sent)
          return <div key={message.id}>
            {(!index || day !== date.format(new Date(messages[index - 1]!.sentAt))) && <div className="chat-day">{day}</div>}
            <div className="chat-bubble" data-mine={message.mine}>
              <p>{message.text}</p>
              <time dateTime={message.sentAt}>{message.mine ? 'Sent · ' : ''}{time.format(sent)}</time>
            </div>
          </div>
        })}
      </div>
    </div>
    {!bottom && <button className="chat-latest" onClick={() => log.current?.scrollTo({ top: log.current.scrollHeight })}>
      {thread?.unread ? 'New messages' : 'Jump to latest'} ↓</button>}
    {error && <p className="chat-warning" role="alert">{error} <button onClick={refresh}>Retry</button></p>}
    {thread && !thread.writable ? <p className="chat-readonly">
      Read only until {cutoff.format(new Date(thread.boundary!))} IST.
      {member && <Link to={'/gyms/' + gym.id}> Renew membership</Link>}
    </p> : <Composer channel={channel} person={person} id={id} refresh={refresh}/>}
  </div>
}
