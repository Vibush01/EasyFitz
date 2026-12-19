import { useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import type { ChatContact, ChatThread, ChatView } from '@easyfittrack/profiles/chat'
import { Icon } from '../../app/Icon'
import { Loading } from '../gyms/resources'
import { Conversation, Person } from './Conversation'
import type { ChatInbox } from './useInbox'
import './chat.css'

const roleName = { member: 'Member', trainer: 'Trainer', owner: 'Gym owner' }
const time = new Intl.DateTimeFormat('en-IN', { hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Kolkata' })
const date = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', timeZone: 'Asia/Kolkata' })

function PersonRow({ person, selected, choose }: {
  person: ChatContact | ChatThread, selected: boolean, choose: () => void
}) {
  const thread = 'thread' in person ? person : undefined
  const instant = thread?.updated && new Date(thread.updated)
  const sameDay = instant && date.format(instant) === date.format(Date.now())
  return <button className="chat-person" aria-current={selected ? 'true' : undefined} onClick={choose}>
    <Person person={person}/>
    <span className="chat-row-text">
      <strong>{person.name}</strong>
      <small>{roleName[person.role]}{thread && !thread.writable ? ' · Read only' : ''}</small>
      {thread?.preview && <span>{thread.preview}</span>}
    </span>
    <span className="chat-row-meta">
      {instant && <time>{(sameDay ? time : date).format(instant)}</time>}
      {!!thread?.unread && <b className="chat-count" aria-label={thread.unread + ' unread'}>{thread.unread}</b>}
    </span>
  </button>
}

function Empty({ view }: { view: ChatView }) {
  return <div className="chat-empty">
    <Icon name="chat" size={36}/>
    <h3>{view === 'owner' ? 'Connect with your team' : view === 'trainer' ? 'Join a gym’s staff' : 'Find a gym to start chatting'}</h3>
    <p>{view === 'owner' ? 'Chat opens for verified gyms with confirmed trainers.' :
      view === 'trainer' ? 'Confirm a staff invitation under My applications to message members and owners.' :
        'Active members can message any current trainer at their gym.'}</p>
    <Link to={view === 'owner' ? '/account/owner' : view === 'trainer' ? '?tab=jobs&list=applications' : '/gyms'}>
      {view === 'owner' ? 'Gym details' : view === 'trainer' ? 'My applications' : 'Find gyms'} <Icon name="arrow" size={16}/>
    </Link>
  </div>
}

export function Chat({ inbox, view }: { inbox: ChatInbox, view: ChatView }) {
  const [params, setParams] = useSearchParams()
  const { gym, gyms, error, retry, current, online } = inbox
  const requested = params.get('gym')
  useEffect(() => {
    if (gym && !requested) setParams({ tab: 'chat', gym: gym.id }, { replace: true })
  }, [gym, requested, setParams])

  return <div className="chat-workspace">
    <div className="chat-heading">
      <div className="chat-title"><h2>{view === 'owner' ? 'Staff chat' : 'Gym chat'}</h2>
        {gym && (online ? <span className="chat-live">Live</span> :
          <button className="chat-retry" onClick={retry}>Reconnecting · Retry</button>)}
      </div>
      {!!gyms?.length && <label className="chat-switch"><Icon name="owner" size={18}/>
        <select aria-label="Active gym" value={gym?.id ?? ''}
          onChange={event => setParams({ tab: 'chat', gym: event.target.value })}>
          {!gym && <option value="" disabled>Choose a gym</option>}
          {gyms.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
        </select>
      </label>}
      <button className="chat-icon" onClick={retry} aria-label="Refresh chat"><Icon name="refresh" size={17}/></button>
    </div>
    {error && <Loading error={error} retry={retry}/>}
    {!gyms ? !error && <Loading retry={retry}/> : !gym ?
      requested ? <div className="chat-empty"><h3>Chat unavailable at this gym</h3>
        <Link to={view === 'member' ? '/gyms' : '?tab=chat'}>{view === 'member' ? 'Join a gym' : 'Available gyms'}</Link></div> :
        <Empty view={view}/> :
      current ? <Inbox key={gym.id} inbox={inbox} view={view}/> : !error && <Loading retry={retry}/>}
  </div>
}

function Inbox({ inbox, view }: { inbox: ChatInbox, view: ChatView }) {
  const [params, setParams] = useSearchParams()
  const [finding, setFinding] = useState(false)
  const [filter, setFilter] = useState('')
  const [audience, setAudience] = useState<'all' | 'member' | 'owner'>('all')
  const [desktop, setDesktop] = useState(false)
  const container = useRef<HTMLDivElement>(null)
  const { contacts, threads, revision } = inbox.current!
  const gym = inbox.gym!
  const [initial, setInitial] = useState(threads[0]?.thread)
  useEffect(() => {
    if (!initial && threads.length) setInitial(threads[0]!.thread)
  }, [initial, threads])
  const threadId = params.get('thread')
  const peer = params.get('contact')
  const role = params.get('role')
  const explicit = !!(threadId || peer)
  const matches = (row: ChatContact) => row.id === peer && row.role === role
  const thread = threadId ? threads.find(row => row.thread === threadId) :
    peer ? threads.find(matches) : desktop ? threads.find(row => row.thread === initial) : undefined
  const selected = thread ?? (peer ? contacts.find(matches) : undefined)
  const picking = finding || (!threads.length && !gym.readOnly)
  const items = picking ? contacts : threads
  const search = filter.trim().toLowerCase()
  const visible = items.filter(row => (audience === 'all' || row.role === audience) &&
    (row.name + ' ' + roleName[row.role]).toLowerCase().includes(search))
  useEffect(() => {
    const observer = new ResizeObserver(([size]) => setDesktop((size?.contentRect.width ?? 0) > 700))
    observer.observe(container.current!)
    return () => observer.disconnect()
  }, [])
  useEffect(() => {
    if (peer && thread) setParams({ tab: 'chat', gym: gym.id, thread: thread.thread },
      { replace: true, preventScrollReset: true })
  }, [peer, thread, gym.id, setParams])
  function choose(person: ChatContact) {
    const existing = threads.find(row => row.id === person.id && row.role === person.role)
    setParams({ tab: 'chat', gym: gym.id, ...(existing ? { thread: existing.thread } :
      { contact: person.id, role: person.role }) }, { preventScrollReset: true })
    setFinding(false)
    setFilter('')
  }
  function back() {
    setParams({ tab: 'chat', gym: gym.id }, { preventScrollReset: true })
    requestAnimationFrame(() => container.current?.querySelector<HTMLElement>('.chat-person[aria-current], .chat-person')?.focus())
  }
  return <div className="chat-panes" ref={container} data-selected={explicit}>
    <div className="chat-list">
      <div className="chat-controls">
        <div><h3>{picking ? 'New chat' : 'Inbox'}</h3>
          {!!threads.length && !gym.readOnly && <button className="chat-action" onClick={() => {
            setFinding(!finding)
            setFilter('')
          }}><Icon name={finding ? 'back' : 'plus'} size={17}/>{finding ? 'Inbox' : 'New chat'}</button>}
        </div>
        {view === 'trainer' && <div className="chat-audience" role="group" aria-label="Show conversations with">
          {(['all', 'member', 'owner'] as const).map(role => <button type="button" key={role}
            aria-pressed={audience === role} onClick={() => setAudience(role)}>
            {role === 'all' ? 'All' : role === 'member' ? 'Members' : 'Owners'}
          </button>)}
        </div>}
        <label className="chat-search"><Icon name="search" size={16}/>
          <input type="search" aria-label="Search conversations" placeholder="Search by name or role"
            value={filter} onChange={event => setFilter(event.target.value)}/>
        </label>
      </div>
      <div className="chat-people">
        {visible.map(person => <PersonRow key={person.role + person.id} person={person}
          selected={selected?.id === person.id && selected.role === person.role} choose={() => choose(person)}/>)}
        {!visible.length && <p>{filter ? 'No matches. Try another name.' : gym.readOnly ? 'No earlier conversations.' :
          audience !== 'all' ? 'No ' + (audience === 'member' ? 'member' : 'owner') + (picking ? ' contacts here.' : ' conversations yet.') :
          view === 'trainer' ? 'No active contacts at this gym.' : 'No confirmed trainers here yet.'}</p>}
      </div>
    </div>
    {selected ? <Conversation key={selected.version} channel={inbox.channel}
      person={selected} thread={thread} revision={revision} refresh={inbox.refresh}
      member={view === 'member'} gym={gym} back={back}/> :
      <div className="chat-empty chat-detail">
        <Icon name="chat" size={40}/>
        <h3>{explicit ? 'Conversation unavailable' : 'Start a conversation'}</h3>
        <p>{explicit ? 'Check your gym selection and current access.' : 'Choose someone from ' + gym.name + ' to message.'}</p>
        {explicit && <button className="chat-action" onClick={back}>Back to inbox</button>}
      </div>}
  </div>
}
