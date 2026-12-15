import { useEffect, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import type { Fitness, Trainer, TrainerProfile } from '@easyfittrack/profiles'
import { Icon } from '../../app/Icon'
import { api, ApiError, messageFor, type Session } from '../auth/client'
import { PersonalOverview } from '../dashboard/PersonalOverview'
import { FitnessForm, TrainerForm } from './Forms'
import './profiles.css'

function FitnessDetails({ data }: { data: Fitness }) {
  return <>
    <span className="eyebrow">Primary fitness goal</span>
    <h2>{data.primaryGoal}</h2>
    <dl>
      <div><dt>All goals</dt><dd>{data.goals.join(' · ')}</dd></div>
      <div><dt>Experience</dt><dd>{data.experience}</dd></div>
      <div><dt>Training location</dt><dd>{data.setting}</dd></div>
      <div><dt>Gym preference</dt><dd>{data.gymIntent}</dd></div>
      {data.gymIntent === 'Find a gym' && <div><dt>Search preference</dt><dd>{data.area} · {data.radiusKm} km</dd></div>}
      {!!data.equipment?.length && <div><dt>Equipment</dt><dd>{data.equipment.join(' · ')}</dd></div>}
    </dl>
  </>
}

function TrainerDetails({ data }: { data: TrainerProfile }) {
  return <>
    <span className="eyebrow">Trainer profile</span>
    <h2>Coaching details</h2>
    <p>{data.summary}</p>
    <dl>
      <div><dt>Experience</dt><dd>{data.yearsExperience} {data.yearsExperience === 1 ? 'year' : 'years'}</dd></div>
      <div><dt>Specializations</dt><dd>{data.specializations.join(' · ')}</dd></div>
      <div><dt>Gym opportunities</dt><dd>{data.seekingGymWork ? 'Interested' : 'Not looking'}</dd></div>
      <div><dt>Verification</dt><dd>{data.verified ? 'Verified' : 'Unverified'}</dd></div>
    </dl>
  </>
}

export function ProfilePanel({ user, trainer, overview }: { user: Session, trainer: boolean, overview: boolean }) {
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const preferences = !trainer && params.get('setup') === 'preferences'
  const creating = !user.views.includes('trainer') && params.get('setup') === 'trainer'
  const [fitness, setFitness] = useState<Fitness | null>(null)
  const [coach, setCoach] = useState<TrainerProfile | null>(null)
  const [loading, setLoading] = useState(true)
  const [editing, setEditing] = useState(false)
  const [error, setError] = useState('')
  const [saved, setSaved] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const controller = useRef<AbortController | null>(null)
  const endpoint = trainer ? 'me/trainer' : 'me/profile'

  useEffect(() => {
    const request = new AbortController()
    controller.current = request
    const { signal } = request
    async function load() {
      try {
        const response = await api(endpoint, { signal, headers: { 'X-CSRF-Token': user.csrfToken } })
        const data = await response.json()
        if (signal.aborted) return
        if (trainer) setCoach(data)
        else setFitness(data)
        setLoading(false)
      } catch (err) {
        if (!signal.aborted) setError(messageFor(err))
      }
    }
    setError('')
    void load()
    return () => request.abort()
  }, [endpoint, trainer, user.csrfToken, attempt])

  async function save(data: Fitness | Trainer) {
    const signal = controller.current?.signal
    const professional = trainer || creating
    setError('')
    try {
      const response = await api(professional ? 'me/trainer' : 'me/profile', {
        method: professional ? 'PUT' : 'PATCH', signal, body: JSON.stringify(data),
        headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': user.csrfToken },
      })
      const result = await response.json()
      if (signal?.aborted) return
      if (creating) return void navigate('/account/trainer', { replace: true })
      if (trainer) setCoach(result)
      else setFitness(result)
      if (preferences) setParams({}, { replace: true })
      setSaved(true)
      setEditing(false)
    } catch (err) {
      if (signal?.aborted) return
      if (err instanceof ApiError && err.status === 401) navigate('/login', { replace: true })
      else setError(messageFor(err))
    }
  }

  function changeMode(edit: boolean) {
    setError('')
    setSaved(false)
    setEditing(edit)
    if (creating || preferences) setParams({}, { replace: true })
  }

  if (loading) return error ? <p role="alert">{error} <button className="retry"
    onClick={() => setAttempt(attempt + 1)}>Retry</button></p> : <p>Loading profile…</p>

  const showOverview = overview && !editing && !creating && !preferences && (trainer ? coach : fitness)
  return <div>
    {showOverview ? <>
      {saved && <p role="status">Changes saved</p>}
      <PersonalOverview user={user} fitness={fitness} coach={coach} edit={() => changeMode(true)}/>
    </> : <div className="profile-card">
      {creating || (trainer && editing) ?
        <TrainerForm initial={coach} cancel={() => changeMode(false)} save={save}/> :
        !trainer && (editing || preferences || !fitness) ?
          <FitnessForm initial={fitness} preferences={preferences} cancel={fitness ? () => changeMode(false) : undefined} save={save}/> :
          <>
            {trainer && coach && <TrainerDetails data={coach}/>}
            {!trainer && fitness && <FitnessDetails data={fitness}/>}
            <div className="form-actions">
              {saved && <p role="status">Changes saved</p>}
              <button className="primary" onClick={() => changeMode(true)}>
                Edit {trainer ? 'trainer' : 'fitness'} profile<Icon name="arrow" size={17}/>
              </button>
            </div>
          </>}
      {error && <p role="alert">{error}</p>}
    </div>}
    {!creating && !editing && !user.views.includes('trainer') &&
      <button className="add-coach" onClick={() => { changeMode(false); setParams({ setup: 'trainer' }) }}>
        <span className="symbol"><Icon name="trainer"/></span>
        <span>Create trainer profile<small>Coach and train with this account.</small></span>
        <Icon name="arrow" size={18}/>
      </button>}
  </div>
}
