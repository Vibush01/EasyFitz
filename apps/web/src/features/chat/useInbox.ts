import { useCallback, useEffect, useState } from 'react'
import type { ChatContact, ChatGym, ChatThread } from '@easyfittrack/profiles/chat'
import { api, ApiError, messageFor, type Session } from '../auth/client'
import type { View } from '../dashboard/navigation'

export type Channel = { query: string, token: string }
type Inbox = { key: string, threads: ChatThread[], contacts: ChatContact[], revision: number }
type Directory = { key: string, gyms: ChatGym[] }

export async function chatRequest<T>(channel: Channel, path: string, signal: AbortSignal, body?: object): Promise<T> {
  const response = await api('chat/' + path + (path.includes('?') ? '&' : '?') + channel.query, {
    signal, headers: { 'X-CSRF-Token': channel.token, ...(body && { 'Content-Type': 'application/json' }) },
    ...(body && { method: 'POST', body: JSON.stringify(body) }),
  })
  return response.json()
}

async function pages<T>(channel: Channel, path: string, signal: AbortSignal) {
  const rows: T[] = []
  let cursor: string | null = null
  const seen = new Set<string>()
  do {
    const page: { items: T[], nextCursor: string | null } = await chatRequest(channel,
      path + '?limit=50' + (cursor ? '&cursor=' + cursor : ''), signal)
    rows.push(...page.items)
    cursor = page.nextCursor
    if (cursor && seen.has(cursor)) throw new Error('Inbox changed')
    if (cursor) seen.add(cursor)
  } while (cursor)
  return rows
}

async function listen(channel: Channel, signal: AbortSignal, onEvent: (kind: string) => void) {
  const response = await api('chat/events?' + channel.query, { signal, headers: { 'X-CSRF-Token': channel.token } })
  const reader = response.body!.pipeThrough(new TextDecoderStream()).getReader()
  let buffer = ''
  while (!signal.aborted) {
    const { done, value } = await reader.read()
    if (done) return
    buffer += value
    const events = buffer.split('\n\n')
    buffer = events.pop()!
    for (const event of events) if (event.startsWith('data: ')) onEvent(event.slice(6))
  }
}

export function useInbox(user: Session | undefined, view: View | undefined, requested: string | null, opened: boolean) {
  const token = user?.csrfToken ?? ''
  const identity = user && view && view !== 'admin' && user.views.includes(view) ? user.id + '/' + view : ''
  const [directory, setDirectory] = useState<Directory>()
  const [inbox, setInbox] = useState<Inbox>()
  const [error, setError] = useState('')
  const [online, setOnline] = useState(false)
  const [version, setVersion] = useState(0)
  const [attempt, setAttempt] = useState(0)
  const refresh = useCallback(() => setVersion(value => value + 1), [])
  const retry = useCallback(() => { setAttempt(value => value + 1); refresh() }, [refresh])
  useEffect(() => {
    setInbox(undefined)
    setDirectory(undefined)
    setOnline(false)
    setError('')
  }, [identity, token])
  const gyms = directory?.key === identity ? directory.gyms : undefined
  const selected = view === 'owner' || opened ? requested : null
  const gym = selected ? gyms?.find(item => item.id === selected) : gyms?.[0]
  const query = gym ? 'view=' + view + '&gym=' + gym.id : ''
  const key = identity + '/' + query
  const current = inbox?.key === key ? inbox : undefined

  useEffect(() => {
    if (!identity) return
    const controller = new AbortController()
    const { signal } = controller
    chatRequest<ChatGym[]>({ query: 'view=' + view, token }, 'gyms', signal)
      .then(rows => {
        if (signal.aborted) return
        setDirectory({ key: identity, gyms: rows })
        setError('')
      }).catch(err => {
        if (signal.aborted) return
        if (err instanceof ApiError) setDirectory(undefined)
        setError(messageFor(err))
      })
    return () => controller.abort()
  }, [identity, token, version, view, opened])

  useEffect(() => {
    if (!identity) return
    window.addEventListener('online', retry)
    window.addEventListener('focus', refresh)
    return () => {
      window.removeEventListener('online', retry)
      window.removeEventListener('focus', refresh)
    }
  }, [identity, refresh, retry])

  useEffect(() => {
    if (!identity || !query) return
    const controller = new AbortController()
    const { signal } = controller
    let timer: number
    let delay = 1000
    setOnline(false)
    function reconnect() {
      if (signal.aborted) return
      setOnline(false)
      timer = window.setTimeout(connect, delay)
      delay = Math.min(30000, delay * 2)
    }
    function connect() {
      void listen({ query, token }, signal, kind => {
        if (signal.aborted) return
        if (kind === 'unavailable' || kind === 'session') {
          setInbox(undefined)
          setDirectory(undefined)
          controller.abort()
        }
        if (kind === 'ready') { delay = 1000; setOnline(true) }
        refresh()
      }).then(reconnect).catch(err => {
        if (signal.aborted) return
        if (err instanceof ApiError && [401, 403, 404].includes(err.status)) {
          setInbox(undefined)
          refresh()
        } else reconnect()
      })
    }
    connect()
    return () => {
      controller.abort()
      clearTimeout(timer)
    }
  }, [identity, query, token, attempt, refresh, retry])

  useEffect(() => {
    if (!query) return
    const controller = new AbortController()
    const { signal } = controller
    const channel = { query, token }
    Promise.all([pages<ChatThread>(channel, 'threads', signal),
      opened ? pages<ChatContact>(channel, 'contacts', signal) : Promise.resolve([])])
      .then(([threads, contacts]) => {
        if (signal.aborted) return
        setInbox({ key, threads, contacts, revision: version })
        setError('')
      }).catch(err => {
        if (signal.aborted) return
        if (err instanceof ApiError) setInbox(undefined)
        setError(messageFor(err))
      })
    return () => controller.abort()
  }, [key, query, token, version, opened])

  useEffect(() => {
    const dates = [gym?.boundary, ...(current?.threads ?? []).map(row => row.boundary)]
    const next = Math.min(...dates.map(date => date ? Date.parse(date) : Infinity))
    if (!Number.isFinite(next)) return
    const timer = window.setTimeout(() => {
      if (Date.now() >= next) setInbox(undefined)
      refresh()
    }, next <= Date.now() ? 10000 : Math.min(next - Date.now(), 86400000))
    return () => clearTimeout(timer)
  }, [current, gym, refresh])

  return { gyms, gym, current, channel: { query, token }, online, error, refresh, retry,
    unread: current?.threads.reduce((total, row) => total + row.unread, 0) ?? 0 }
}

export type ChatInbox = ReturnType<typeof useInbox>
