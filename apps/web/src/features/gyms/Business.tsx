import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { Link, useNavigate, useSearchParams, useParams } from 'react-router'
import type { Gym, Listing, Review, ReviewSummary } from '@easyfittrack/profiles/gyms'
import { api, messageFor, type Session } from '../auth/client'
import { Icon } from '../../app/Icon'
import './business.css'

type GymSummary = Pick<Gym, 'id' | 'name' | 'area' | 'status'>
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

function ActionForm({ user, path, label, method = 'POST', fields, done, cancel, children }: FormProps) {
  const [creationKey] = useState(() => path === 'gyms' ? crypto.randomUUID() : undefined)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const pending = useRef<AbortController | null>(null)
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

  return <form className="profile-form gym-form" onSubmit={send}>
    {children}
    {error && <p role="alert">{error}</p>}
    <div className="form-actions">
      {cancel && <button className="plain" type="button" disabled={busy} onClick={cancel}>Cancel</button>}
      <button className="primary" disabled={busy}>{busy ? 'Saving…' : label}</button>
    </div>
  </form>
}

function useResource<T>(path: string, user: Session | undefined, version: number, list = false): { value?: T, error?: string } {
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

function Loading({ error, retry }: { error?: string, retry: () => void }) {
  return error ? <p role="alert">{error} <button className="retry" onClick={retry}>Refresh</button></p> :
    <p role="status">Loading…</p>
}

function DetailsFields({ gym }: { gym?: Gym }) {
  return <>
    <label>Gym name<input required name="name" minLength={2} maxLength={80} defaultValue={gym?.name}/></label>
    <label>Area<input required name="area" minLength={2} maxLength={80} defaultValue={gym?.area} placeholder="North Park"/></label>
    <label>Description<textarea required name="description" minLength={10} maxLength={600}
      defaultValue={gym?.description} rows={3} placeholder="Describe your facilities and training options."/></label>
  </>
}

export function RegisterGym({ user }: { user: Session }) {
  const navigate = useNavigate()
  const back = user.views.includes('owner') ? '/account/owner' : '/account/member'
  return <div className="profile-panel profile-card business">
    <span className="eyebrow">New workspace</span>
    <h2>Register a gym</h2>
    <p>Use fictional details. Your draft stays private until a reviewer approves it.</p>
    <ActionForm user={user} path="gyms" label="Create private draft" fields={form => Object.fromEntries(form)}
      cancel={() => navigate(back)} done={({ id }) => navigate('/account/owner?gym=' + id, { replace: true })}>
      <DetailsFields/>
    </ActionForm>
  </div>
}

const inr = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' })

function Plans({ listing }: { listing: Listing }) {
  return <section className="gym-plans">
    <h3>Membership plans</h3>
    {listing.plans.length === 0 && <p>Add a plan before submitting this gym for review.</p>}
    {listing.plans.map(plan => <div className="plan-row" key={plan.id}>
      <div><strong>{plan.title}</strong><small>{plan.durationValue} {plan.durationValue === 1 ? 'month' : plan.durationUnit}</small></div>
      <strong>{plan.pricePaise ? inr.format(plan.pricePaise / 100).replace(/\.00$/, '') : 'Free'}</strong>
    </div>)}
  </section>
}

function Evidence({ user, gym, done, cancel }: { user: Session, gym: Gym, done: () => void, cancel: () => void }) {
  const [reference, setReference] = useState(true)
  return <ActionForm user={user} path={'owner/gyms/' + gym.id + '/reviews'} label="Submit for review"
    cancel={cancel} done={done} fields={form => ({
      revision: gym.revision, evidenceType: reference ? 'reference' : 'siteCheck', evidence: form.get('evidence'),
    })}>
    <h3>Private verification</h3>
    <p>Use fictional evidence only. Submitting locks this revision until a reviewer decides.</p>
    <label>Evidence type<select value={reference ? 'reference' : 'siteCheck'} onChange={e => setReference(e.target.value === 'reference')}>
      <option value="reference">Demo registration reference</option>
      <option value="siteCheck">Alternative site check</option>
    </select></label>
    {reference ? <label>Fictional reference<input name="evidence" required pattern="DEMO-[A-Z0-9\-]{2,40}"
      title="Start with DEMO- followed by 2–40 capital letters, numbers or hyphens" placeholder="DEMO-GYM-42"/></label> :
      <label>Site-check notes<textarea name="evidence" required minLength={10} maxLength={400} rows={3}
        placeholder="Describe the fictional visit and what was checked."/></label>}
  </ActionForm>
}

function AddPlan({ user, gym, done, cancel }: { user: Session, gym: Gym, done: () => void, cancel: () => void }) {
  const [days, setDays] = useState(true)
  return <ActionForm user={user} path={'owner/gyms/' + gym.id + '/plans'} label="Save plan" cancel={cancel}
    done={done} fields={form => ({
      revision: gym.revision, title: form.get('title'), durationValue: Number(form.get('duration')),
      durationUnit: days ? 'days' : 'months', pricePaise: Math.round(Number(form.get('price')) * 100),
    })}>
    <h3>New membership plan</h3>
    <label>Plan title<input name="title" required minLength={2} maxLength={60} placeholder="Annual access"/></label>
    <div className="terms">
      <label>Duration<input name="duration" type="number" required min={days ? 3 : 1} max={days ? 365 : 12}
        key={days ? 'days' : 'months'} defaultValue={days ? 30 : 1}/></label>
      <label>Unit<select onChange={e => setDays(e.target.value === 'days')}>
        <option value="days">Days</option><option value="months">Months</option>
      </select></label>
    </div>
    <label>Price in rupees<input type="number" name="price" required min="0" max="1000000" step="0.01" placeholder="0 for a free trial"/></label>
  </ActionForm>
}

function OwnerDetail({ user, id, refresh }: { user: Session, id: string, refresh: () => void }) {
  const path = 'owner/gyms/' + id
  const { value: gym, error } = useResource<Gym>(path, user, 0)
  const [mode, setMode] = useState<'edit' | 'plan' | 'submit' | null>(null)
  const cancel = () => setMode(null)
  if (!gym) return <Loading error={error} retry={refresh}/>
  const locked = gym.status === 'pending'
  return <div className="profile-card">
    <div className="business-line">
      <span className={'state ' + gym.status}>{gym.status === 'approved' ? 'Verified' : gym.status}</span>
      <span>Revision {gym.revision}</span>
    </div>
    <h2>{gym.name}</h2>
    <p>{gym.area}</p>
    {gym.publishedRevision ? <Link className="public-link" to={'/gyms/' + id}>View public listing · Revision {gym.publishedRevision} ↗</Link> :
      <p className="visibility">Private · Only approved listings are public</p>}
    {locked && <p className="notice">Under review. Editing resumes after the decision.</p>}
    {gym.reason && <p className="notice">Reviewer feedback · {gym.reason}</p>}
    {mode === 'edit' ? <ActionForm user={user} path={path} method="PATCH" label="Save changes" done={refresh}
      cancel={cancel} fields={form => ({ ...Object.fromEntries(form), revision: gym.revision })}>
      <DetailsFields gym={gym}/>
    </ActionForm> : <>
      <p className="description">{gym.description}</p>
      <Plans listing={gym}/>
      {mode === 'plan' && <AddPlan user={user} gym={gym} done={refresh} cancel={cancel}/>}
      {mode === 'submit' && <Evidence user={user} gym={gym} done={refresh} cancel={cancel}/>}
      {!locked && !mode && <div className="form-actions">
        <button className="plain" onClick={() => setMode('edit')}>Edit details</button>
        <button className="plain" onClick={() => setMode('plan')}>Add plan</button>
        {gym.status !== 'approved' && <button className="primary" disabled={!gym.plans.length}
          onClick={() => setMode('submit')}>Request verification <Icon name="arrow" size={17}/></button>}
      </div>}
    </>}
  </div>
}

export function OwnerPanel({ user }: { user: Session }) {
  const [params, setParams] = useSearchParams()
  const [version, setVersion] = useState(0)
  const refresh = () => setVersion(v => v + 1)
  const { value: gyms, error } = useResource<GymSummary[]>('owner/gyms', user, version, true)
  if (!gyms) return <Loading error={error} retry={refresh}/>
  const id = params.get('gym') ?? gyms[0]?.id
  return <div className="profile-panel business">
    <div className="business-tools">
      <label>Active gym<select value={id ?? ''} onChange={event => setParams({ gym: event.target.value })}>
        {!gyms.some(g => g.id === id) && <option value={id ?? ''}>Choose a gym</option>}
        {gyms.map(gym => <option key={gym.id} value={gym.id}>{gym.name} · {gym.area}</option>)}
      </select></label>
      <Link to="/account/owner?setup=gym">+ Register gym</Link>
      <button onClick={refresh} aria-label="Refresh gyms"><Icon name="refresh" size={19}/></button>
    </div>
    {id && gyms.some(g => g.id === id) ? <OwnerDetail key={id} user={user} id={id} refresh={refresh}/> :
      <p>Choose an available gym or register a new one.</p>}
  </div>
}

export function PublicGym() {
  const { id } = useParams()
  const [version, setVersion] = useState(0)
  const { value: listing, error } = useResource<Listing>('gyms/' + encodeURIComponent(id ?? ''), undefined, version)
  return <section className="account-page business listing">
    <Link className="back" to="/"><Icon name="back" size={18}/> All workspaces</Link>
    {!listing && <Loading error={error} retry={() => setVersion(version + 1)}/>}
    {listing && <div className="profile-card">
      <span className="eyebrow">Verified gym</span>
      <h1>{listing.name}</h1>
      <strong>{listing.area}</strong>
      <p className="description">{listing.description}</p>
      <Plans listing={listing}/>
    </div>}
  </section>
}

const dateFormat = new Intl.DateTimeFormat('en-IN', {
  dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Kolkata',
})

function ReviewDetail({ user, id, close, decided }: {
  user: Session, id: string, close: () => void, decided: (message: string) => void
}) {
  const path = 'admin/reviews/' + id
  const { value: review, error } = useResource<Review>(path, user, 0)
  const [choice, setChoice] = useState<'approve' | 'reject' | null>(null)
  if (!review) return <Loading error={error} retry={close}/>
  return <div className="profile-card">
    <button className="back" onClick={close}><Icon name="back" size={17}/> Review queue</button>
    <h2>{review.name}</h2>
    <p>{review.snapshot.area} · Revision {review.revision} · {review.status}</p>
    <p className="description">{review.snapshot.description}</p>
    <Plans listing={review.snapshot}/>
    <div className="notice">
      <strong>Private {review.evidenceType === 'reference' ? 'registration reference' : 'site-check notes'}</strong>
      <p>{review.evidence}</p>
    </div>
    {review.reason && <p>Rejection reason · {review.reason}</p>}
    {review.status === 'pending' && (choice ?
      <ActionForm user={user} path={path + '/decision'} cancel={() => setChoice(null)}
        label={choice === 'approve' ? 'Confirm approval' : 'Confirm rejection'}
        done={() => decided(review.name + (choice === 'approve' ? ' approved and published.' : ' returned to the owner.'))}
        fields={form => ({ revision: review.revision, decision: choice, ...Object.fromEntries(form) })}>
        {choice === 'approve' ? <p>Publish this revision and its plans?</p> :
          <label>Reason for rejection<textarea required maxLength={400} name="reason" rows={3} placeholder="Explain what the owner needs to correct."/></label>}
      </ActionForm> :
      <div className="form-actions">
        <button className="plain" onClick={() => setChoice('reject')}>Reject</button>
        <button className="primary" onClick={() => setChoice('approve')}>Approve</button>
      </div>)}
  </div>
}

export function AdminPanel({ user }: { user: Session }) {
  const [filter, setFilter] = useState('pending')
  const [id, setId] = useState('')
  const [message, setMessage] = useState('')
  const [version, setVersion] = useState(0)
  const { value: rows, error } = useResource<ReviewSummary[]>('admin/reviews?status=' + filter, user, version, true)
  function refresh() {
    setId('')
    setMessage('')
    setVersion(v => v + 1)
  }
  return <div className="profile-panel business">
    <div className="business-tools">
      <label>Review status<select value={filter} onChange={event => { setFilter(event.target.value); refresh() }}>
        <option value="pending">Pending</option>
        <option value="approved">Approved</option>
        <option value="rejected">Rejected</option>
      </select></label>
      <button onClick={refresh} aria-label="Refresh reviews"><Icon name="refresh" size={19}/></button>
    </div>
    {message && <p role="status" className="notice">{message}</p>}
    {id ? <ReviewDetail key={id} id={id} user={user} close={refresh} decided={text => { refresh(); setMessage(text) }}/> :
      <div className="profile-card">
        <span className="eyebrow">Gym verification</span>
        <h2>Review queue</h2>
        {!rows ? <Loading error={error} retry={refresh}/> :
          rows.length === 0 ? <p>No {filter} submissions.</p> :
          rows.map(item => <button className="review-row" key={item.id} onClick={() => { setMessage(''); setId(item.id) }}>
            <span><strong>{item.name}</strong><small>Revision {item.revision} · {dateFormat.format(new Date(item.submittedAt))} IST</small></span>
            <Icon name="arrow" size={18}/>
          </button>)}
      </div>}
  </div>
}
