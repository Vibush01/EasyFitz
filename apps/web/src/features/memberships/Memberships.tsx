import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { membershipStates, paymentMethods, type MembershipView, type Plan } from '@easyfittrack/profiles/gyms'
import type { Session } from '../auth/client'
import { Icon } from '../../app/Icon'
import { ActionForm } from '../gyms/ActionForm'
import { Loading, price, useResource } from '../gyms/resources'
import './memberships.css'

const labels = {
  requested: 'Requested', awaitingPayment: 'Awaiting payment', active: 'Active', expired: 'Expired', rejected: 'Rejected',
}
const methods = { cash: 'Cash', upi: 'UPI', card: 'Card', bankTransfer: 'Bank transfer' }
const dates = new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', dateStyle: 'medium', timeStyle: 'short' })
function date(value: string) {
  return dates.format(new Date(value)) + ' IST'
}

export function RequestPlan({ user, plan }: { user: Session, plan: Plan }) {
  const { id } = useParams()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  if (!open) return <button className="primary apply-plan" onClick={() => setOpen(true)}>
    {plan.pricePaise ? 'Request membership' : 'Request free trial'} <Icon name="arrow" size={16}/>
  </button>
  return <ActionForm user={user} path={'gyms/' + id + '/memberships'} label="Send request"
    fields={() => ({ planId: plan.id, planRevision: plan.revision })}
    cancel={() => setOpen(false)} done={() => navigate('/account/member?tab=memberships')}>
    <p>{plan.pricePaise ? 'After approval, pay ' + price(plan.pricePaise) + ' in full at the gym. Access starts when the gym confirms payment.'
      : 'Access starts on approval. Each person can use one free trial at this gym.'}</p>
  </ActionForm>
}

type Props = { user: Session, gym?: { id: string, name: string } }
type Action = 'approve' | 'reject' | 'payment'

function OwnerActions({ row, user, refresh }: { row: MembershipView, user: Session, refresh: (text: string) => void }) {
  const [action, setAction] = useState<Action>()
  const [paymentId] = useState(() => crypto.randomUUID())
  const amount = price(row.plan.pricePaise)
  if (!action) return <div className="form-actions">
    {row.status === 'requested' ? <>
      <button className="plain" onClick={() => setAction('reject')}>Reject</button>
      <button className="primary" onClick={() => setAction('approve')}>Approve</button>
    </> : <button className="primary" onClick={() => setAction('payment')}>Record payment</button>}
  </div>
  const payment = action === 'payment'
  const activates = payment || (action === 'approve' && !row.plan.pricePaise)
  const result = activates ? 'Membership activated' : action === 'reject' ? 'Request rejected' : 'Approved · awaiting full payment'
  return <ActionForm user={user} path={'owner/gyms/' + row.gymId + '/memberships/' + row.id + (payment ? '/payment' : '/decision')}
    label={payment ? 'Confirm payment' : action === 'approve' ? 'Confirm approval' : 'Confirm rejection'}
    cancel={() => setAction(undefined)} done={() => refresh(row.memberName + ' · ' + result)}
    fields={form => payment ? { amountPaise: Math.round(Number(form.get('received')) * 100),
      method: form.get('method'), paymentId } : { decision: action }}>
    {payment ? <>
      <p>Record the full {amount} already received offline. This activates access immediately.</p>
      <label>Amount received (₹)<input name="received" required inputMode="decimal" type="number" min="0.01" step="0.01"/></label>
      <label>Payment method<select name="method" required defaultValue="">
        <option value="" disabled>Choose a method</option>
        {paymentMethods.map(m => <option key={m} value={m}>{methods[m]}</option>)}
      </select></label>
    </> : <p>{action === 'reject' ? 'Reject this request? It will remain in the member’s history.'
      : activates ? 'Start this free trial immediately?' : 'Approve this request? Access starts after full payment.'}</p>}
  </ActionForm>
}

function RecordCard({ row, user, owner, refresh }: {
  row: MembershipView, user: Session, owner: boolean, refresh: (text: string) => void
}) {
  const { plan, payment, status } = row
  const open = status === 'requested' || status === 'awaitingPayment'
  return <article className="membership" aria-label={owner ? row.memberName : row.gymName}>
    <div className="member-line">
      <h3>{owner ? row.memberName : row.gymName}</h3>
      <span className={'badge ' + status}>{labels[status]}</span>
    </div>
    <div className="member-line terms-line">
      <span>{plan.title} · {plan.durationValue} {plan.durationValue === 1 ? 'month' : plan.durationUnit}</span>
      <strong>{price(plan.pricePaise)}</strong>
    </div>
    {row.startsAt && row.endsAt ? <dl className="validity">
      <div><dt>Started</dt><dd>{date(row.startsAt)}</dd></div>
      <div><dt>{status === 'expired' ? 'Ended' : 'Ends'}</dt><dd>{date(row.endsAt)}</dd></div>
    </dl> : <p>Requested {date(row.requestedAt)}</p>}
    {payment && <p>Paid {price(payment.amountPaise)} · {methods[payment.method]}</p>}
    {owner && open && <OwnerActions row={row} user={user} refresh={refresh}/>}
    {!owner && status === 'awaitingPayment' && <p>Pay the full amount at the gym to activate access.</p>}
    {!owner && status === 'requested' && <p>Waiting for gym approval.</p>}
    {!owner && !open && !row.access && <Link className="public-link" to={'/gyms/' + row.gymId}>View current plans →</Link>}
  </article>
}

export function Memberships({ user, gym }: Props) {
  const [version, setVersion] = useState(0)
  const [filter, setFilter] = useState('')
  const [notice, setNotice] = useState('')
  const path = gym ? 'owner/gyms/' + gym.id + '/memberships' + (filter ? '?status=' + filter : '') : 'me/memberships'
  const { value: rows, error } = useResource<MembershipView[]>(path, user, version, true)
  function refresh(text = '') {
    setNotice(text)
    setVersion(v => v + 1)
  }
  useEffect(() => {
    if (!rows) return
    const next = Math.min(...rows.filter(r => r.access && r.endsAt).map(r => Date.parse(r.endsAt!)))
    if (!Number.isFinite(next)) return
    const timer = window.setTimeout(() => setVersion(v => v + 1), Math.max(1000, Math.min(next - Date.now(), 86400000)))
    return () => clearTimeout(timer)
  }, [rows])
  return <section className="profile-card memberships">
    <span className="eyebrow">{gym ? gym.name : 'Personal account'}</span>
    <div className="member-line">
      <h2>{gym ? 'Memberships' : 'My memberships'}</h2>
      <button className="retry" aria-label="Refresh memberships" onClick={() => refresh()}><Icon name="refresh" size={20}/></button>
    </div>
    {gym && <div className="business-tools">
      <label>Membership status<select value={filter} onChange={event => { setFilter(event.target.value); setNotice('') }}>
        <option value="">All statuses</option>
        {membershipStates.map(s => <option key={s} value={s}>{labels[s]}</option>)}
      </select></label>
    </div>}
    {notice && <p role="status" className="notice">{notice}</p>}
    {!rows ? <Loading error={error} retry={() => refresh()}/> :
      rows.length === 0 ? <p>{gym ? 'No matching memberships.' : 'Your requests and gym access will appear here.'}</p> :
      [...rows].sort((a, b) => (gym ? membershipStates.indexOf(a.status) - membershipStates.indexOf(b.status)
        : Number(b.access) - Number(a.access)) || Date.parse(b.requestedAt) - Date.parse(a.requestedAt))
        .map(row => <RecordCard key={row.id} row={row} owner={!!gym} user={user} refresh={refresh}/>)}
    {!gym && <Link className="public-link" to="/gyms">Explore verified gyms →</Link>}
  </section>
}
