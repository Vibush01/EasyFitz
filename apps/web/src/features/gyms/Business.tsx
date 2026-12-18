import { lazy, Suspense, useEffect, useState } from 'react'
import { Link, useLocation, useNavigate, useSearchParams, useParams } from 'react-router'
import type { Gym, Listing, MembershipView, Review, ReviewSummary } from '@easyfittrack/profiles/gyms'
import type { Session } from '../auth/client'
import { Icon } from '../../app/Icon'
import { Loading, price, useResource } from './resources'
import { ActionForm } from './ActionForm'
import { Memberships, RequestPlan } from '../memberships/Memberships'
import './business.css'

const Hiring = lazy(() => import('../recruitment/Recruitment').then(module => ({ default: module.Hiring })))

type GymSummary = Pick<Gym, 'id' | 'name' | 'area' | 'status' | 'publishedRevision'>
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
  const [params] = useSearchParams()
  const gym = params.get('gym')
  const back = user.views.includes('owner') ?
    '/account/owner' + (gym ? '?' + new URLSearchParams({ gym }) : '') : '/account/member'
  return <div className="profile-card business">
    <span className="eyebrow">New workspace</span>
    <h2>Register a gym</h2>
    <p>Use fictional details. Your draft stays private until a reviewer approves it.</p>
    <ActionForm user={user} path="gyms" label="Create private draft" fields={form => Object.fromEntries(form)}
      cancel={() => navigate(back)} done={({ id }) => navigate('/account/owner?gym=' + id, { replace: true })}>
      <DetailsFields/>
    </ActionForm>
  </div>
}

function PersonalPlans({ listing, user }: { listing: Listing, user: Session }) {
  const { id } = useParams()
  const [version, setVersion] = useState(0)
  const { value, error } = useResource<MembershipView[]>('me/memberships', user, version, true)
  const rows = value?.filter(row => row.gymId === id)
  const current = rows?.find(row => row.status !== 'expired' && row.status !== 'rejected')
  const trialUsed = rows?.some(row => !row.plan.pricePaise && row.startsAt)
  return <>
    {current && <p className="notice">{current.access ? 'Your membership is active.' : 'You already have an open request here.'}</p>}
    <Plans listing={listing} applicant={rows && !current ? user : undefined} trialUsed={trialUsed}/>
    {!value && <Loading error={error} retry={() => setVersion(v => v + 1)}/>}
  </>
}

function Plans({ listing, applicant, trialUsed }: { listing: Listing, applicant?: Session, trialUsed?: boolean }) {
  return <section className="gym-plans">
    <h3>Membership plans</h3>
    {listing.plans.length === 0 && <p>Add a plan before submitting this gym for review.</p>}
    {listing.plans.map(plan => <div key={plan.id}><div className="plan-row">
      <div><strong>{plan.title}</strong><small>{plan.durationValue} {plan.durationValue === 1 ? 'month' : plan.durationUnit}</small></div>
      <strong>{price(plan.pricePaise)}</strong>
    </div>
      {applicant && (trialUsed && !plan.pricePaise ? <p>Free trial already used.</p> :
        <RequestPlan user={applicant} plan={plan}/>)}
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

function BranchTasks({ user, id }: { user: Session, id: string }) {
  const [version, setVersion] = useState(0)
  const path = 'owner/gyms/' + id + '/memberships?status=requested&limit=10'
  const { value, error } = useResource<{ items: MembershipView[], nextCursor: string | null }>(path, user, version)
  return <div className="branch-tasks">
    <div>
      <Icon name="card"/>
      <div><strong>Membership requests</strong>
        {value ? <p>{value.items.length ? value.items.length + (value.nextCursor ? '+' : '') + ' awaiting review' :
          'No pending requests'}</p> : <Loading error={error} retry={() => setVersion(version + 1)}/>}</div>
      <Link to={'?gym=' + id + '&tab=memberships'}>Manage members <Icon name="arrow" size={16}/></Link>
    </div>
    <div>
      <Icon name="briefcase"/>
      <div><strong>Trainer recruitment</strong><p>Post roles and review applicants.</p></div>
      <Link to={'?gym=' + id + '&tab=hiring'}>Manage vacancies <Icon name="arrow" size={16}/></Link>
    </div>
  </div>
}

function OwnerDetail({ user, id, refresh }: { user: Session, id: string, refresh: () => void }) {
  const path = 'owner/gyms/' + id
  const { value: gym, error } = useResource<Gym>(path, user, 0)
  const [mode, setMode] = useState<'edit' | 'plan' | 'submit' | null>(null)
  const cancel = () => setMode(null)
  if (!gym) return <Loading error={error} retry={refresh}/>
  const locked = gym.status === 'pending'
  return <div className="branch-overview">
    <div className="profile-card branch-info">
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
      {!locked && !mode && <div className="form-actions">
        <button className="plain" onClick={() => setMode('edit')}>Edit details</button>
        <button className={gym.plans.length ? 'plain' : 'primary'} onClick={() => setMode('plan')}>Add plan</button>
        {gym.status !== 'approved' && <button className="primary" disabled={!gym.plans.length}
          onClick={() => setMode('submit')}>Request verification <Icon name="arrow" size={17}/></button>}
      </div>}
      {mode === 'edit' ? <ActionForm user={user} path={path} method="PATCH" label="Save changes" done={refresh}
        cancel={cancel} fields={form => ({ ...Object.fromEntries(form), revision: gym.revision })}>
        <DetailsFields gym={gym}/>
      </ActionForm> : <>
        <p className="description">{gym.description}</p>
        {mode === 'plan' && <AddPlan user={user} gym={gym} done={refresh} cancel={cancel}/>}
        {mode === 'submit' && <Evidence user={user} gym={gym} done={refresh} cancel={cancel}/>}
      </>}
    </div>
    {!mode && gym.publishedRevision && <BranchTasks user={user} id={id}/>}
    {mode !== 'edit' && <div className="profile-card branch-plans"><Plans listing={gym}/></div>}
  </div>
}

export function OwnerPanel({ user }: { user: Session }) {
  const [params, setParams] = useSearchParams()
  const [version, setVersion] = useState(0)
  const refresh = () => setVersion(v => v + 1)
  const { value: gyms, error } = useResource<GymSummary[]>('owner/gyms', user, version, true)
  const requested = params.get('gym')
  const first = gyms?.[0]?.id
  useEffect(() => {
    if (requested === null && first) {
      setParams(current => {
        const next = new URLSearchParams(current)
        next.set('gym', first)
        return next
      }, { replace: true, preventScrollReset: true })
    }
  }, [first, requested, setParams])
  if (!gyms) return <Loading error={error} retry={refresh}/>
  const id = requested ?? first
  const selected = gyms.find(gym => gym.id === id)
  const managing = params.get('tab') === 'memberships'
  const hiring = params.get('tab') === 'hiring'
  return <div className="business">
    <div className="business-tools branch-switch">
      <label>Active gym<select value={id ?? ''} onChange={event => setParams({ gym: event.target.value, ...(managing && { tab: 'memberships' }), ...(hiring && { tab: 'hiring' }) })}>
        {!gyms.some(g => g.id === id) && <option disabled value={id ?? ''}>Choose a gym</option>}
        {gyms.map(gym => <option key={gym.id} value={gym.id}>{gym.name} · {gym.area}</option>)}
      </select></label>
      <button onClick={refresh} aria-label="Refresh gyms"><Icon name="refresh" size={19}/></button>
    </div>
    {selected ? <>
      {hiring ? (selected.publishedRevision ? <Suspense fallback={<p role="status">Loading hiring…</p>}>
        <Hiring key={selected.id} user={user} gymId={selected.id}/>
      </Suspense> :
        <div className="profile-card"><h2>Hiring</h2><p>Verify this gym before posting vacancies or reviewing applicants.</p></div>) :
        managing ? <Memberships key={selected.id} user={user} gym={selected}/> :
        <OwnerDetail key={selected.id} user={user} id={selected.id} refresh={refresh}/>}
    </> : <p>This gym is unavailable. Choose another gym or register a new one.</p>}
  </div>
}

export function PublicGym({ user }: { user?: Session }) {
  const { state } = useLocation()
  const search = typeof state?.search === 'string' ? state.search : undefined
  const { id } = useParams()
  const [version, setVersion] = useState(0)
  const { value: listing, error } = useResource<Listing>('gyms/' + encodeURIComponent(id ?? ''), undefined, version)
  return <section className="account-page business listing">
    <Link className="back" to={{ pathname: '/gyms', search }}>
      <Icon name="back" size={18}/> {search === undefined ? 'Browse gyms' : 'Back to results'}
    </Link>
    {!listing && <Loading error={error} retry={() => setVersion(version + 1)}/>}
    {listing && <div className="profile-card">
      <span className="eyebrow">Verified gym</span>
      <h1>{listing.name}</h1>
      <strong>{listing.area}</strong>
      <p className="description">{listing.description}</p>
      {user?.views.includes('member') && !user.gymIds.includes(id ?? '') ?
        <PersonalPlans key={user.id} user={user} listing={listing}/> : <Plans listing={listing}/>}
      {!user && <Link className="public-link" to={'/login?gym=' + id}>Sign in to request membership →</Link>}
      {user?.views.includes('member') && <Link className="public-link" to="/account/member?tab=memberships">My memberships →</Link>}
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
    <button autoFocus className="back" onClick={close}><Icon name="back" size={17}/> Review queue</button>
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
  const { value: reviews, error } = useResource<ReviewSummary[]>('admin/reviews', user, version, true)
  const rows = reviews?.filter(review => review.status === filter)
  function refresh() {
    setId('')
    setMessage('')
    setVersion(v => v + 1)
  }
  return <div className="business">
    {id && <div className="business-tools">
      <button onClick={refresh} aria-label="Refresh reviews"><Icon name="refresh" size={19}/></button>
    </div>}
    {!id && <div className="review-filters" role="group" aria-label="Review status">
      {['pending', 'approved', 'rejected'].map(status =>
        <button key={status} aria-pressed={filter === status} onClick={() => { setFilter(status); setMessage('') }}>
          {status[0]!.toUpperCase() + status.slice(1)}
          <strong>{reviews ? reviews.filter(row => row.status === status).length : '–'}</strong>
        </button>)}
    </div>}
    {message && <p role="status" className="notice">{message}</p>}
    {id ? <ReviewDetail key={id} id={id} user={user} close={refresh} decided={text => { refresh(); setMessage(text) }}/> :
      <div className="profile-card verification-queue">
        <div className="business-tools">
          <div><span className="eyebrow">Gym verification</span>
            <h2>Review queue</h2></div>
          <button onClick={refresh} aria-label="Refresh reviews"><Icon name="refresh" size={19}/></button>
        </div>
        {!rows ? <Loading error={error} retry={refresh}/> :
          rows.length === 0 ? <p>No {filter} submissions.</p> :
          rows.map(item => <button className="review-row" key={item.id} onClick={() => { setMessage(''); setId(item.id) }}>
            <span className="review-gym"><Icon name="owner" size={20}/><strong>{item.name}</strong></span>
            <span>Revision {item.revision}</span>
            <time dateTime={item.submittedAt}>{dateFormat.format(new Date(item.submittedAt))} IST</time>
            <Icon name="arrow" size={18}/>
          </button>)}
      </div>}
  </div>
}
