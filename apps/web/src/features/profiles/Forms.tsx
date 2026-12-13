import { useState } from 'react'
import { useForm } from 'react-hook-form'
import {
  equipment, fitnessSchema, goals, intents, levels, settings, specialties, trainerSchema,
  type Fitness, type Trainer, type TrainerProfile,
} from '@easyfittrack/profiles'
import { Icon } from '../../app/Icon'

type FormProps<T> = {
  initial: T | null
  save: (data: T) => Promise<void>
  cancel?: () => void
}

function Options<T extends string>({ label, options, selected, choose, multiple = false }: {
  label: string, options: readonly T[], selected: readonly T[], choose: (value: T) => void, multiple?: boolean
}) {
  return <fieldset>
    <legend>{label}</legend>
    <div className="options">
      {options.map(value => <button key={value} type="button" aria-pressed={selected.includes(value)}
        onClick={() => choose(value)}>
        <span className={multiple ? 'tick' : 'radio'} aria-hidden="true">{selected.includes(value) && multiple ? '✓' : ''}</span>
        {value}
      </button>)}
    </div>
  </fieldset>
}

function toggle<T>(items: T[], value: T) {
  return items.includes(value) ? items.filter(item => item !== value) : [...items, value]
}

export function FitnessForm({ initial, save, cancel, preferences }: FormProps<Fitness> & { preferences: boolean }) {
  const [step, setStep] = useState(initial && preferences ? 2 : 1)
  const [warning, setWarning] = useState('')
  const { register, watch, setValue, handleSubmit, formState: { isSubmitting } } = useForm<Fitness>({
    defaultValues: initial ?? { goals: [], equipment: [] },
  })
  const data = watch()
  const selected = data.goals
  const kit = data.equipment ?? []
  function chooseGoal(goal: Fitness['primaryGoal']) {
    setWarning('')
    const next = toggle(selected, goal)
    setValue('goals', next)
    if (next[0] && !next.includes(data.primaryGoal)) setValue('primaryGoal', next[0])
  }

  function changeStep(next: number) {
    setWarning('')
    setStep(next)
    requestAnimationFrame(() => document.getElementById('fitness-heading')?.focus())
  }

  const submit = handleSubmit(async values => {
    setWarning('')
    if (step === 1) {
      if (!values.goals.length) return setWarning('Choose at least one fitness goal.')
      if (!values.experience) return setWarning('Choose your training experience.')
      changeStep(2)
      return
    }
    if (!values.setting) return setWarning('Choose where you train.')
    if (!values.gymIntent) return setWarning('Choose your gym preference.')
    if (values.gymIntent !== 'Find a gym') {
      delete values.area
      delete values.radiusKm
    }
    const result = fitnessSchema.safeParse(values)
    if (!result.success) {
      setWarning('Enter a fictional area (2–80 characters) and a whole distance from 1 to 100 km.')
      return
    }
    await save(result.data)
  })

  return <form className="profile-form" onChange={() => setWarning('')} onSubmit={submit} noValidate>
    <div className="step-line"><span>Fitness profile</span><span>Step {step} of 2</span></div>
    <div className="progress-track" aria-hidden="true"><span style={{ width: step * 50 + '%' }}/></div>
    <h2 id="fitness-heading" tabIndex={-1}>{step === 1 ? 'What are your goals?' : 'Where do you train?'}</h2>
    {step === 1 ? <>
      <Options label="Choose one or more goals" options={goals} selected={selected} choose={chooseGoal} multiple/>
      {selected.length > 1 && <label>Primary goal
        <select {...register('primaryGoal')}>
          {selected.map(goal => <option key={goal}>{goal}</option>)}
        </select>
      </label>}
      <Options label="Training experience" options={levels} selected={[data.experience]}
        choose={value => { setValue('experience', value); setWarning('') }}/>
    </> : <>
      <Options label="Training location" options={settings} selected={[data.setting]}
        choose={value => { setValue('setting', value); setWarning('') }}/>
      <Options label="Gym preference" options={intents} selected={[data.gymIntent]}
        choose={value => {
          setWarning('')
          setValue('gymIntent', value)
          if (value !== 'Find a gym') {
            setValue('area', undefined)
            setValue('radiusKm', undefined)
          }
        }}/>
      {data.gymIntent === 'Find a gym' && <div className="location-fields">
        <label>Preferred area<input {...register('area')} maxLength={80} placeholder="North Park" autoComplete="off"/></label>
        <label>Search distance (km)<input {...register('radiusKm', { valueAsNumber: true })}
          type="number" inputMode="numeric" placeholder="5" min={1} max={100}/></label>
        <p>Use a fictional area. Your preferred distance is saved for future gym searches.</p>
      </div>}
      <Options label="Equipment you use (optional)" options={equipment} selected={kit} multiple
        choose={item => setValue('equipment', toggle(kit, item))}/>
    </>}
    {warning && <p role="alert">{warning}</p>}
    <div className="form-actions">
      {cancel && <button type="button" className="plain" onClick={cancel}>Cancel</button>}
      {step === 2 && <button type="button" className="plain" onClick={() => changeStep(1)}>Back</button>}
      <button type="submit" className="primary" disabled={isSubmitting}>
        {step === 1 ? 'Continue' : isSubmitting ? 'Saving…' : 'Save fitness profile'}<Icon name="arrow" size={17}/>
      </button>
    </div>
  </form>
}

export function TrainerForm({ initial, save, cancel }: Omit<FormProps<Trainer>, 'initial'> & {
  initial: TrainerProfile | null
}) {
  const [warning, setWarning] = useState('')
  const { register, watch, setValue, handleSubmit, formState: { isSubmitting } } = useForm<Trainer>({
    defaultValues: initial ? {
      summary: initial.summary, specializations: initial.specializations,
      seekingGymWork: initial.seekingGymWork, yearsExperience: initial.yearsExperience,
    } : { specializations: [], seekingGymWork: false },
  })
  const specializations = watch('specializations')
  const submit = handleSubmit(async data => {
    const result = trainerSchema.safeParse(data)
    if (!result.success) {
      const field = result.error.issues[0]?.path[0]
      setWarning(field === 'summary' ? 'Write a coaching summary of 10–400 characters.' :
        field === 'yearsExperience' ? 'Enter whole years of coaching experience, from 0 to 80.' :
          'Choose at least one specialization.')
      return
    }
    setWarning('')
    await save(result.data)
  })

  return <form className="profile-form" onChange={() => setWarning('')} onSubmit={submit} noValidate>
    <div>
      <span className="eyebrow">Trainer profile</span>
      <h2>{initial ? 'Edit coaching details' : 'Start coaching'}</h2>
      <p>Keep your member profile and sign-in. You can start without a certificate.</p>
    </div>
    <label>Coaching summary
      <textarea {...register('summary')} rows={3} maxLength={400} placeholder="Describe your coaching style and who you train."/>
    </label>
    <label>Years of coaching experience
      <input {...register('yearsExperience', { valueAsNumber: true })} type="number" min="0" max="80" placeholder="0"/>
    </label>
    <Options label="Specializations" options={specialties} multiple selected={specializations}
      choose={item => {
        setWarning('')
        setValue('specializations', toggle(specializations, item))
      }}/>
    <label className="job-choice"><input type="checkbox" {...register('seekingGymWork')}/> Interested in finding work at a gym</label>
    {warning && <p role="alert">{warning}</p>}
    <div className="form-actions">
      <button type="button" className="plain" onClick={cancel}>Cancel</button>
      <button className="primary" disabled={isSubmitting}>{isSubmitting ? 'Saving…' : 'Save trainer profile'}</button>
    </div>
  </form>
}
