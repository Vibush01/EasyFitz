import { useEffect, useRef, useState, type FormEvent } from 'react'
import {
  maxExercises, maxSets, workoutInput, type Exercise, type Workout, type WorkoutSet,
} from '@easyfittrack/profiles/workouts'
import { Icon } from '../../app/Icon'
import { api, messageFor, type Session } from '../auth/client'
import { useLogEditor } from '../dashboard/useLogEditor'
import { Loading, useResource } from '../gyms/resources'
import './workouts.css'

type DraftSet = { value: string, kg: string }
type Draft = Exercise & { sets: DraftSet[] }
const emptySet = { value: '', kg: '' }
const dateFormat = new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Kolkata' })
const currentMinute = () => new Date(Date.now() + 330 * 60000).toISOString().slice(0, 16)
const searchText = (s: string) => s.toLowerCase().replace(/[-\s]+/g, '')

function ExercisePicker({ library, selected, choose }: {
  library: Exercise[], selected: Draft[], choose: (exercise: Exercise) => void
}) {
  const [query, setQuery] = useState('')
  const options = library.filter(e => !selected.some(s => s.id === e.id) && searchText(e.name).includes(searchText(query)))
  return <section className="exercise-picker">
    <label>Exercise library<input type="search" autoFocus placeholder="Search exercises" value={query}
      onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); if (options.length === 1) choose(options[0]!) } }}
      onChange={e => setQuery(e.target.value)}/></label>
    {!options.length ? <p role="status">No available matches. Try a different exercise.</p> :
      <div className="exercise-list">
        {options.map(item => <button key={item.id} type="button" onClick={() => choose(item)} aria-label={'Add ' + item.name}>
          <span>{item.name}<small>{item.tracking === 'reps' ? 'Reps · optional kg' : 'Time · seconds'}</small></span>
          <span aria-hidden="true">+</span>
        </button>)}
      </div>}
  </section>
}

function SetEditor({ exercise, update, remove, total }: {
  exercise: Draft, update: (sets: DraftSet[]) => void, remove: () => void, total: number
}) {
  const { name, tracking, sets } = exercise
  function edit(index: number, patch: Partial<DraftSet>) {
    update(sets.map((set, i) => i === index ? { ...set, ...patch } : set))
  }
  const label = tracking === 'reps' ? 'Reps' : 'Seconds'
  return <section className="set-editor" aria-label={name}>
    <div className="workout-line"><h3>{name}</h3>
      <button type="button" className="quiet" onClick={remove} aria-label={'Remove ' + name}>Remove</button>
    </div>
    <div className={'set-grid ' + tracking}>
      <span>Set</span><span>{label}</span>{tracking === 'reps' && <span>Kg (optional)</span>}<span/>
      {sets.map((set, i) => <div className="set-row" key={i}>
        <strong>{i + 1}</strong>
        <input autoFocus={i === 0} aria-label={name + ' set ' + (i + 1) + ' ' + label} type="number" required min={1}
          max={tracking === 'reps' ? 10000 : 86400} step={1} inputMode="numeric" value={set.value}
          onChange={e => edit(i, { value: e.target.value })}/>
        {tracking === 'reps' && <input aria-label={name + ' set ' + (i + 1) + ' kg'} type="number" inputMode="decimal"
          min={0} max={10000} step="any" placeholder="—" value={set.kg} onChange={e => edit(i, { kg: e.target.value })}/>}
        {sets.length > 1 ? <button type="button" className="quiet" aria-label={'Remove ' + name + ' set ' + (i + 1)}
          onClick={() => update(sets.filter((_, n) => i !== n))}>×</button> : <span/>}
      </div>)}
    </div>
    {sets.length < maxSets && total < 60 &&
      <button type="button" className="retry" onClick={() => update([...sets, sets.at(-1)!])}>+ Add set</button>}
  </section>
}

function WorkoutForm({ user, close }: { user: Session, close: (saved: boolean) => void }) {
  const [retry, setRetry] = useState(0)
  const { value: library, error: libraryError } = useResource<Exercise[]>('exercises', user, retry, true)
  const [draft, setDraft] = useState<Draft[]>([])
  const [picking, setPicking] = useState(true)
  const [when, setWhen] = useState(currentMinute)
  const [requestKey] = useState(() => crypto.randomUUID())
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const pending = useRef<AbortController | null>(null)
  useEffect(() => () => pending.current?.abort(), [])
  const total = draft.reduce((n, e) => n + e.sets.length, 0)
  function choose(item: Exercise) {
    setDraft([...draft, { ...item, sets: [emptySet] }])
    setPicking(false)
  }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy || !draft.length || picking) return
    const data = {
      performedAt: when + ':00+05:30',
      exercises: draft.map(item => ({
        exerciseId: item.id,
        sets: item.sets.map(set => item.tracking === 'duration'
          ? { seconds: Number(set.value) } : { reps: Number(set.value), ...(set.kg && { kg: Number(set.kg) }) }),
      })),
    }
    const parsed = workoutInput.safeParse(data)
    if (!parsed.success || parsed.data.performedAt.getTime() > Date.now()) {
      setError('Check the date and each set. You can only log completed workouts.')
      return
    }
    const controller = new AbortController()
    pending.current = controller
    setBusy(true)
    setError('')
    try {
      await api('me/workouts', {
        method: 'POST', signal: controller.signal, body: JSON.stringify(parsed.data),
        headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': user.csrfToken, 'Idempotency-Key': requestKey },
      })
      if (!controller.signal.aborted) close(true)
    } catch (err) {
      if (!controller.signal.aborted) { setError(messageFor(err)); setBusy(false) }
    }
  }
  return <form className="profile-form workout-form" onSubmit={submit} onChange={() => setError('')}>
    <fieldset disabled={busy}>
      <div className="workout-line"><h2>Log workout</h2><button className="quiet" type="button" onClick={() => close(false)}>Cancel</button></div>
      <label>Performed at (IST)<input type="datetime-local" required value={when} max={currentMinute()}
        onChange={e => setWhen(e.target.value)}/></label>
      {draft.map(item => <SetEditor key={item.id} exercise={item} total={total}
        update={sets => setDraft(draft.map(e => e.id === item.id ? { ...e, sets } : e))}
        remove={() => { setDraft(draft.filter(e => e.id !== item.id)); if (draft.length === 1) setPicking(true) }}/>)}
      {picking ? <>
        {library ? <ExercisePicker library={library} selected={draft} choose={choose}/> :
          <Loading error={libraryError} retry={() => setRetry(v => v + 1)}/>}
        {!!draft.length && <button className="quiet" type="button" onClick={() => setPicking(false)}>Close library</button>}
      </> : draft.length < maxExercises && total < 60 ?
        <button type="button" className="more-exercise" onClick={() => setPicking(true)}>+ Add exercise</button> :
        <p>Session limit reached. Save this workout to continue.</p>}
      {error && <p role="alert">{error}</p>}
      {!picking && <div className="form-actions">
        <span>{draft.length} {draft.length === 1 ? 'exercise' : 'exercises'} · {total} {total === 1 ? 'set' : 'sets'}</span>
        <button className="primary">{busy ? 'Saving…' : 'Save workout'}</button>
      </div>}
    </fieldset>
  </form>
}

function measurement(set: WorkoutSet) {
  if ('seconds' in set) return set.seconds + ' sec'
  return set.reps + (set.reps === 1 ? ' rep' : ' reps') + (set.kg !== undefined ? ' × ' + set.kg + ' kg' : '')
}

function History({ user, saved, start }: { user: Session, saved: boolean, start: () => void }) {
  const [retry, setRetry] = useState(0)
  const [pages, setPages] = useState<string[]>([])
  const cursor = pages.at(-1)
  const path = 'me/workouts?limit=5' + (cursor ? '&cursor=' + cursor : '')
  const { value, error } = useResource<{ items: Workout[], nextCursor: string | null }>(path, user, retry)
  return <>
    <div className="workout-line"><h2>My workouts</h2>
      <button className="primary log-workout" onClick={start}>+ Log workout</button>
    </div>
    {saved && !cursor && <p role="status">Workout saved</p>}
    {!value ? <Loading error={error} retry={() => setRetry(v => v + 1)}/> :
      !value.items.length ? <div className="no-sessions">
        <Icon name="member" size={32}/>
        <h3>Log your first workout</h3>
        <p>Choose an exercise and record your sets. Your history follows you between member and trainer views.</p>
      </div> :
      value.items.map(row => <article className="workout-entry" key={row.id}>
        <time dateTime={row.performedAt}>{dateFormat.format(new Date(row.performedAt))} IST</time>
        {row.exercises.map(e => <div className="logged-exercise" key={e.id}>
          <h3>{e.name}</h3>
          <ol>{e.sets.map((set, i) => <li key={i}><span>Set {i + 1}</span> {measurement(set)}</li>)}</ol>
        </div>)}
      </article>)}
    {(cursor || value?.nextCursor) && <div className="workout-line">
      {cursor && <button className="retry" onClick={() => setPages(pages.slice(0, -1))}>← Newer</button>}
      {value?.nextCursor && <button className="retry" onClick={() => setPages([...pages, value.nextCursor!])}>Older →</button>}
    </div>}
  </>
}

export function Workouts({ user }: { user: Session }) {
  const [editing, setEditing] = useLogEditor()
  const [saved, setSaved] = useState(false)
  return <section className="profile-card workouts">
    <span className="eyebrow">Personal training log</span>
    {editing ? <WorkoutForm user={user} close={result => { setSaved(result); setEditing(false) }}/> :
      <History user={user} saved={saved} start={() => setEditing(true)}/>}
  </section>
}
