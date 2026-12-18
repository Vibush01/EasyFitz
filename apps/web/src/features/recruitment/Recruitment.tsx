import { useState } from 'react'
import { useSearchParams } from 'react-router'
import type { TrainerProfile } from '@easyfittrack/profiles'
import type { Application, OwnerApplication, Vacancy } from '@easyfittrack/profiles/recruitment'
import { Icon } from '../../app/Icon'
import type { Session } from '../auth/client'
import { ActionForm } from '../gyms/ActionForm'
import { Loading, useResource } from '../gyms/resources'
import './recruitment.css'

const labels = { submitted: 'Submitted', shortlisted: 'Shortlisted', accepted: 'Accepted', rejected: 'Rejected' }
const date = new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeZone: 'Asia/Kolkata' })

function Status({ row }: { row: Application }) {
  return <span className={'state ' + row.status}>{labels[row.status]}</span>
}

const staffLabels = {
  invited: 'Invitation pending', active: 'Active trainer', declined: 'Invitation declined',
  cancelled: 'Invitation cancelled', ended: 'Employment ended',
}
const staffButtons = {
  invite: 'Invite to staff', confirm: 'Join staff', decline: 'Decline invitation',
  cancel: 'Withdraw invitation', end: 'End employment',
}

function StaffActions({ row, user, owner = false, done }: {
  row: Application, user: Session, owner?: boolean, done: () => void
}) {
  type Action = keyof typeof staffButtons
  const [action, setAction] = useState<Action>()
  if (row.status !== 'accepted') return null
  const staff = row.staff
  const path = owner ? 'owner/gyms/' + row.gymId : 'me'
  const choices: Action[] = staff?.status === 'active' ? ['end'] :
    staff?.status === 'invited' ? (owner ? ['cancel'] : ['confirm', 'decline']) : owner ? ['invite'] : []
  return <div className="staff-actions">
    <strong>{staff ? staffLabels[staff.status] : 'Awaiting staff invitation'}</strong>
    {action ? <ActionForm user={user} path={path + '/applications/' + row.id + '/staff'}
      label={'Confirm ' + staffButtons[action].toLowerCase()} cancel={() => setAction(undefined)} done={done}
      fields={() => action === 'invite' ? { action, previous: staff?.id ?? null } : { action, id: staff?.id }}>
      <p>{staffButtons[action]} at {row.gymName}?
        {action === 'end' && ' Staff chat access ends immediately.'}
        {action === 'confirm' && ' Active members can find and message you.'}</p>
    </ActionForm> : <div className="form-actions">
      {choices.map(choice => <button key={choice} className={choice === 'confirm' || choice === 'invite' ? 'primary' : 'plain'}
        onClick={() => setAction(choice)}>{staffButtons[choice]}</button>)}
    </div>}
  </div>
}

function VacancyDetails({ job }: { job: Vacancy }) {
  return <>
    <div className="hiring-line">
      <span>{job.gymName} · {job.area}</span>
      <small>Posted {date.format(new Date(job.publishedAt))}</small>
    </div>
    <h3>{job.title}</h3>
    <p>{job.description}</p>
    <strong className="job-rule">{job.verifiedOnly ? 'Verified trainers only' : 'All trainer profiles welcome'}</strong>
  </>
}

function Refresh({ click }: { click: () => void }) {
  return <button type="button" className="refresh-jobs" aria-label="Refresh hiring" onClick={click}><Icon name="refresh" size={18}/></button>
}

export function TrainerJobs({ user }: { user: Session }) {
  const [version, setVersion] = useState(0)
  const [params, setParams] = useSearchParams()
  const applied = params.get('list') === 'applications'
  const setApplied = (show: boolean) => setParams(show ? { tab: 'jobs', list: 'applications' } : { tab: 'jobs' })
  const [search, setSearch] = useState('')
  const [editing, setEditing] = useState('')
  const [notice, setNotice] = useState('')
  const jobs = useResource<Vacancy[]>('vacancies', user, version, true)
  const own = useResource<Application[]>('me/applications', user, version, true)
  const profile = useResource<TrainerProfile>('me/trainer', user, version)
  const refresh = () => { setEditing(''); setNotice(''); setVersion(v => v + 1) }
  const history = new Map(own.value?.map(row => [row.vacancyId, row]))
  const available = jobs.value?.filter(job => !history.has(job.id)) ?? []
  const matches = available.filter(job => [job.gymName, job.area, job.title].some(field =>
    field.toLowerCase().includes(search.trim().toLowerCase())))
  const ready = jobs.value && own.value && profile.value
  return <section className="profile-card business hiring">
    <span className="eyebrow">Recruitment</span>
    <div className="hiring-line"><h2>Trainer jobs</h2><Refresh click={refresh}/></div>
    <div className="hiring-filters">
      <button aria-pressed={!applied} onClick={() => { setApplied(false); setNotice('') }}>Vacancies {ready && available.length}</button>
      <button aria-pressed={applied} onClick={() => { setApplied(true); setEditing('') }}>My applications {own.value?.length}</button>
    </div>
    {notice && <p role="status">{notice}</p>}
    {!ready ? <Loading error={jobs.error || own.error || profile.error} retry={refresh}/> :
      applied ? <>
        {!own.value?.length && <p>Your applications and gym decisions will appear here.</p>}
        {own.value?.slice().reverse().map(row => <article key={row.id} aria-label={row.title}>
          <div className="hiring-line"><span>{row.gymName}</span><Status row={row}/></div>
          <h3>{row.title}</h3>
          {row.message && <p>{row.message}</p>}
          <small>Applied {date.format(new Date(row.submittedAt))}
            {row.decidedAt && ' · Updated ' + date.format(new Date(row.decidedAt))}</small>
          <StaffActions row={row} user={user} done={refresh}/>
        </article>)}
      </> : <>
        <div className="profile-form"><label>Find vacancies<input type="search" placeholder="Role, gym or area"
          value={search} onChange={e => { setSearch(e.target.value); setEditing('') }}/></label></div>
        {!matches.length && <p>{search ? 'No matching vacancies. Try another search.' : 'No other vacancies right now.'}</p>}
        {matches.reverse().map(job => <article key={job.id} aria-label={job.title}>
          <VacancyDetails job={job}/>
          {job.verifiedOnly && !ready.verified ? <p>Your profile is unverified. You can apply to open roles without this requirement.</p> :
            editing === job.id ? <ActionForm user={user} path={'vacancies/' + job.id + '/applications'} label="Send application"
              cancel={() => setEditing('')} fields={form => ({ message: form.get('message') })}
              done={() => { refresh(); setApplied(true); setNotice('Application sent') }}>
              <p>The gym will see your name, coaching summary, specializations, experience and verification status as of today.</p>
              <label>Message to the gym (optional)<textarea name="message" rows={3} maxLength={400}/></label>
            </ActionForm> : <button className="primary" onClick={() => setEditing(job.id)}>Apply</button>}
        </article>)}
      </>}
  </section>
}

const actions = { shortlisted: 'Shortlist', accepted: 'Accept', rejected: 'Reject' }
type Decision = keyof typeof actions

function Candidate({ row, user, done }: { row: OwnerApplication, user: Session, done: () => void }) {
  const [decision, setDecision] = useState<Decision>()
  const { applicant, status } = row
  return <article aria-label={applicant.name}>
    <div className="hiring-line"><span>{row.title}</span><Status row={row}/></div>
    <h3>{applicant.name}</h3>
    <small>{applicant.verified ? 'Verified' : 'Unverified'} · {applicant.yearsExperience} {applicant.yearsExperience === 1 ? 'year' : 'years'} of coaching · Applied {date.format(new Date(row.submittedAt))}</small>
    <strong className="job-rule">{applicant.specializations.join(' · ')}</strong>
    <p>{applicant.summary}</p>
    {row.message && <p className="notice">“{row.message}”</p>}
    <StaffActions row={row} user={user} owner done={done}/>
    {decision ? <ActionForm user={user} path={'owner/gyms/' + row.gymId + '/applications/' + row.id + '/decision'}
      fields={() => ({ decision })} label={'Confirm ' + actions[decision].toLowerCase()} done={done} cancel={() => setDecision(undefined)}>
      <p>{actions[decision]} {applicant.name} for {row.title}?
        {decision !== 'shortlisted' && ' This decision is final.'}
        {decision === 'accepted' && ' Staff access stays unchanged.'}</p>
    </ActionForm> : (status === 'submitted' || status === 'shortlisted') && <div className="form-actions">
      {status === 'submitted' && <button className="plain" onClick={() => setDecision('shortlisted')}>Shortlist</button>}
      <button className="plain" onClick={() => setDecision('rejected')}>Reject</button>
      <button className="primary" onClick={() => setDecision('accepted')}>Accept</button>
    </div>}
  </article>
}

export function Hiring({ user, gymId }: { user: Session, gymId: string }) {
  const [version, setVersion] = useState(0)
  const [creating, setCreating] = useState(false)
  const [selected, setSelected] = useState('')
  const [notice, setNotice] = useState('')
  const path = 'owner/gyms/' + gymId
  const jobs = useResource<Vacancy[]>('vacancies?gym=' + gymId, user, version, true)
  const rows = useResource<OwnerApplication[]>(path + '/applications' + (selected ? '?vacancy=' + selected : ''), user, version, true)
  const refresh = (message = '') => { setVersion(v => v + 1); setNotice(message) }
  const current = jobs.value?.find(job => job.id === selected)
  return <section className="profile-card hiring">
    <span className="eyebrow">Recruitment</span>
    {creating ? <ActionForm user={user} path={path + '/vacancies'} label="Publish vacancy"
      fields={form => ({ title: form.get('title'), description: form.get('description'), verifiedOnly: form.get('policy') === 'verified' })}
      cancel={() => setCreating(false)}
      done={({ id }) => { setSelected(id); setCreating(false); refresh('Vacancy published') }}>
      <h2>New vacancy</h2>
      <label>Job title<input name="title" required minLength={2} maxLength={80} placeholder="Group fitness coach"/></label>
      <label>Job description<textarea name="description" required minLength={10} maxLength={600} rows={4}/></label>
      <label>Who can apply?<select name="policy">
        <option value="all">All trainers</option><option value="verified">Verified trainers only</option>
      </select></label>
      <p>This role will appear immediately under the gym’s approved listing.</p>
    </ActionForm> : <>
      <div className="hiring-line"><h2>Hiring</h2>
        <button className="primary" onClick={() => setCreating(true)}>+ New vacancy</button>
        <Refresh click={() => refresh()}/>
      </div>
      {notice && <p role="status">{notice}</p>}
      {jobs.value && jobs.value.length > 0 && <div className="profile-form">
        <label>Filter by vacancy<select value={selected} onChange={e => { setSelected(e.target.value); setNotice('') }}>
          <option value="">All vacancies ({jobs.value.length})</option>
          {jobs.value.map(job => <option key={job.id} value={job.id}>{job.title} · {date.format(new Date(job.publishedAt))}</option>)}
        </select></label>
      </div>}
      {current && <article aria-label={current.title}><VacancyDetails job={current}/></article>}
      {!jobs.value || !rows.value ? <Loading error={jobs.error || rows.error} retry={() => refresh()}/> :
        !jobs.value.length ? <p>Publish a vacancy to start receiving trainer applications.</p> : <>
          <h3>Applications ({rows.value.length})</h3>
          {!rows.value.length && <p>No applications yet.</p>}
          {rows.value.slice().reverse().map(row => <Candidate key={row.id} row={row} user={user} done={() => refresh(row.status === 'accepted' ? 'Staff status updated' : 'Decision saved')}/>)}
        </>}
    </>}
  </section>
}
