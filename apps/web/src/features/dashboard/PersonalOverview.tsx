import { useState, type ComponentProps, type ReactNode } from 'react'
import { Link } from 'react-router'
import type { Fitness, TrainerProfile } from '@easyfittrack/profiles'
import type { MembershipView } from '@easyfittrack/profiles/gyms'
import type { Day } from '@easyfittrack/profiles/nutrition'
import type { Application, Vacancy } from '@easyfittrack/profiles/recruitment'
import type { Workout } from '@easyfittrack/profiles/workouts'
import { Icon } from '../../app/Icon'
import type { Session } from '../auth/client'
import { Loading, useResource } from '../gyms/resources'
import { membershipLabels, useMembershipExpiry } from '../memberships/membershipStatus'
import { useIndiaDay } from './useIndiaDay'
import './overview.css'

type Page<T> = { items: T[], nextCursor: string | null }
type Props = { user: Session, fitness: Fitness | null, coach: TrainerProfile | null, edit: () => void }
const date = new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Kolkata' })
const number = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 })

function Summary({ title, icon, to, action, children }: {
  title: string, icon: ComponentProps<typeof Icon>['name'], to: string, action: string, children: ReactNode
}) {
  return <section className="summary-card" aria-label={title}>
    <h2><Icon name={icon} size={20}/>{title}</h2>
    <div className="summary-body">{children}</div>
    <Link className="summary-action" to={to}>{action}<Icon name="arrow" size={16}/></Link>
  </section>
}

function LatestWorkout({ user }: { user: Session }) {
  const [version, retry] = useState(0)
  const { value, error } = useResource<Page<Workout>>('me/workouts?limit=1', user, version)
  const workout = value?.items[0]
  if (!value) return <Loading error={error} retry={() => retry(version + 1)}/>
  if (!workout) return <p>Start with one exercise. Your last session will appear here.</p>
  const { exercises, performedAt } = workout
  const sets = exercises.reduce((total, e) => total + e.sets.length, 0)
  return <>
    <strong>{exercises.slice(0, 2).map(e => e.name).join(' · ')}{exercises.length > 2 && ' +' + (exercises.length - 2)}</strong>
    <p>{sets} {sets === 1 ? 'set' : 'sets'} · {date.format(new Date(performedAt))} IST</p>
  </>
}

function NutritionToday({ user }: { user: Session }) {
  const [version, retry] = useState(0)
  const day = useIndiaDay()
  const { value, error } = useResource<Day>('me/nutrition?date=' + day, user, version)
  if (!value) return <Loading error={error} retry={() => retry(version + 1)}/>
  const { totals, entries, targets } = value
  const kcal = totals.calories
  const percent = targets?.calories && kcal !== null ? Math.min(100, 100 * kcal / targets.calories) : 0
  return <>
    <div className="energy">
      {targets && targets.calories > 0 && kcal !== null &&
        <svg viewBox="0 0 60 60" aria-hidden="true">
          <circle cx="30" cy="30" r="25"/>
          <circle cx="30" cy="30" r="25" pathLength="100" strokeDasharray={percent + ' 100'}/>
        </svg>}
      <div><strong>{kcal === null ? 'Unknown' : number.format(kcal)}</strong> kcal
        <p>{targets ? 'Target · ' + number.format(targets.calories) + ' kcal' :
          entries.length ? 'No daily target set' : 'No food logged today'}</p>
      </div>
    </div>
    <dl className="macro-strip">{(['protein', 'carbs', 'fat'] as const).map(key =>
      <div key={key}><dt>{key}</dt><dd>{totals[key] === null ? 'Unknown' : number.format(totals[key]) + ' g'}</dd></div>)}</dl>
  </>
}

function GymAccess({ user, home }: { user: Session, home: boolean }) {
  const [version, retry] = useState(0)
  const { value, error } = useResource<Page<MembershipView>>('me/memberships', user, version)
  useMembershipExpiry(value?.items, retry)
  if (!value) return <Loading error={error} retry={() => retry(version + 1)}/>
  if (!value.items.length) return <p>{home ? 'Your workouts and nutrition are available without a gym.' :
    'Your membership requests and start dates will appear here.'}</p>
  const rows = [...value.items].sort((a, b) => Number(b.access) - Number(a.access) || b.requestedAt.localeCompare(a.requestedAt))
  return <>
    {rows.slice(0, 2).map(row => <div className="summary-row" key={row.id}>
      <div><strong>{row.gymName}</strong><p>{row.plan.title}</p>
        {row.endsAt && <small>{row.access ? 'Ends' : 'Ended'} {date.format(new Date(row.endsAt))} IST</small>}
      </div>
      <span className={'badge ' + row.status}>{membershipLabels[row.status]}</span>
    </div>)}
    {(value.nextCursor || rows.length > 2) && <small>More records in membership history</small>}
  </>
}

function Coaching({ user, coach }: { user: Session, coach: TrainerProfile }) {
  const [jobsVersion, refreshJobs] = useState(0)
  const [ownVersion, refreshOwn] = useState(0)
  const jobs = useResource<Page<Vacancy>>('vacancies', user, jobsVersion)
  const own = useResource<Page<Application>>('me/applications', user, ownVersion)
  const applied = new Set(own.value?.items.map(row => row.vacancyId))
  const available = jobs.value?.items.filter(job => !applied.has(job.id))
  return <>
    <Summary title="Gym opportunities" icon="briefcase" to="?tab=jobs" action="Explore vacancies">
      {!available ? <Loading error={jobs.error} retry={() => refreshJobs(jobsVersion + 1)}/> :
        !own.value || own.value.nextCursor ? <p>Open vacancies to see roles you haven’t applied for.</p> :
        !available.length ? <p>{jobs.value?.nextCursor ? 'Explore more openings in the job list.' : 'No new vacancies right now.'}</p> :
        available.slice(0, 2).map(job => <div className="summary-row" key={job.id}>
          <div><strong>{job.title}</strong><p>{job.gymName} · {job.area}</p>
            {job.verifiedOnly && !coach.verified && <small>Verification required</small>}</div>
        </div>)}
    </Summary>
    <Summary title="Application updates" icon="clipboard" to="?tab=jobs&list=applications" action="View applications">
      {!own.value ? <Loading error={own.error} retry={() => refreshOwn(ownVersion + 1)}/> :
        !own.value.items.length ? <p>After you apply, you’ll see the gym’s decision here.</p> :
        own.value.items.slice(-2).reverse().map(row => <div className="summary-row" key={row.id}>
          <div><strong>{row.title}</strong><p>{row.gymName}</p></div>
          <span className={'state ' + row.status}>{row.status}</span>
        </div>)}
      {own.value?.nextCursor && <small>More decisions in your full application history</small>}
    </Summary>
  </>
}

export function PersonalOverview({ user, fitness, coach, edit }: Props) {
  return <div className="overview">
    {fitness && <>
      <section className="summary-card goal-card">
        <span className="eyebrow">Primary fitness goal</span>
        <h2>{fitness.primaryGoal}</h2>
        <div className="goal-tags">
          <span>{fitness.experience}</span><span>{fitness.setting}</span>
          {fitness.equipment?.map(item => <span key={item}>{item}</span>)}
        </div>
        <p>{fitness.gymIntent === 'Find a gym' ? fitness.area + ' · ' + fitness.radiusKm + ' km' : fitness.gymIntent}</p>
        <div className="goal-actions">
          <Link className="primary" to="?tab=workouts">Open workouts <Icon name="arrow" size={17}/></Link>
          <button onClick={edit}>Edit fitness profile</button>
        </div>
      </section>
      <Summary title="Nutrition today" icon="nutrition" to="?tab=nutrition" action="Open nutrition">
        <NutritionToday user={user}/>
      </Summary>
      <Summary title="Latest workout" icon="member" to="?tab=workouts" action="Workout history">
        <LatestWorkout user={user}/>
      </Summary>
      <Summary title="Gym access" icon="card" to="?tab=memberships" action="Membership history">
        <GymAccess user={user} home={fitness.gymIntent === 'No gym needed'}/>
      </Summary>
    </>}
    {coach && <>
      <section className="summary-card coach-card">
        <div><span className="eyebrow">Coaching profile</span>
          <h2>{coach.specializations.join(' · ')}</h2>
          <dl className="coach-stats">
            <div><dt>Experience</dt><dd>{coach.yearsExperience} {coach.yearsExperience === 1 ? 'year' : 'years'}</dd></div>
            <div><dt>Gym work</dt><dd>{coach.seekingGymWork ? 'Interested' : 'Not looking'}</dd></div>
            <div><dt>Verification</dt><dd>{coach.verified ? 'Verified' : 'Unverified'}</dd></div>
          </dl>
        </div>
        <button className="primary" onClick={edit}>Edit trainer profile<Icon name="arrow" size={17}/></button>
      </section>
      <Coaching user={user} coach={coach}/>
    </>}
    <div className="fitness-links">
      <strong>{coach ? 'Personal fitness' : 'Quick actions'}</strong>
      <Link to="?tab=workouts&action=log"><Icon name="member" size={18}/>Log workout</Link>
      <Link to="?tab=nutrition&action=log"><Icon name="nutrition" size={18}/>Add food</Link>
      <Link to="?tab=progress&action=log"><Icon name="chart" size={18}/>Log weight</Link>
    </div>
  </div>
}
