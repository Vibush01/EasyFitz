import { TrainerJobs } from '../recruitment/Recruitment'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router'
import { AdminPanel, OwnerPanel, RegisterGym } from '../gyms/Business'
import { Memberships } from '../memberships/Memberships'
import { Nutrition } from '../nutrition/Nutrition'
import { Progress } from '../nutrition/Progress'
import { Workouts } from '../workouts/Workouts'
import { ProfilePanel } from '../profiles/ProfilePanel'
import { Icon } from '../../app/Icon'
import { ApiError, messageFor, readIdentity, signOut, submit, type Session } from './client'
import { roles } from './roles'

export function AccountForm({ register = false }: { register?: boolean }) {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const [start, setStart] = useState(params.get('start') ?? 'member')
  const { roleId } = useParams()
  const role = roles.find(item => item.id === roleId)
  const [email, setEmail] = useState(role ? role.id + '1@easyfit.test' : '')
  const [busy, setBusy] = useState(false)
  const [created, setCreated] = useState(false)
  const [error, setError] = useState('')
  const password = useRef<HTMLInputElement>(null)
  const [visible, setVisible] = useState(false)
  const signup = register && !created

  function selectEmail(id: string) {
    setEmail(id)
    setError('')
    setVisible(false)
    if (password.current) {
      password.current.value = ''
      password.current.focus()
    }
  }

  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return
    const form = event.currentTarget
    const fields = Object.fromEntries(new FormData(form))
    setBusy(true)
    setError('')
    try {
      if (signup) {
        await submit('register', fields)
        setCreated(true)
        setVisible(false)
        form.reset()
      } else {
        const user = await submit('login', fields)
        const gym = params.get('gym')
        if (gym && /^[a-f0-9]{24}$/.test(gym) && user.views.includes('member')) {
          navigate('/gyms/' + gym, { replace: true })
          return
        }
        const view = role && user.views.includes(role.id) ? role.id : user.views[0]
        const setup = start !== 'member' && view === 'member' && !user.views.includes(start)
        const setupQuery = start === 'owner' ? '?setup=gym' : '?setup=trainer'
        navigate('/account/' + view + (setup ? setupQuery : ''), { replace: true })
      }
    } catch (error) {
      setError(messageFor(error))
    } finally {
      setBusy(false)
    }
  }

  if (roleId && !role) return <Missing/>
  return <section className="account-page">
    <Link to="/" className="back"><Icon name="back" size={18}/> All workspaces</Link>
    <div className="account-grid">
      <div className="account-intro">
        {role ? <>
          <span className="symbol"><Icon name={role.id} size={27}/></span>
          <h1>{role.name} <span>sign in</span></h1>
          <p>Choose a demo email to fill the form. Use its password from your private login sheet.</p>
          <ul className="roster">
            {Array.from({ length: role.count }, (_, i) => role.id + (i + 1) + '@easyfit.test').map(id =>
              <li key={id}><button type="button" aria-pressed={email === id}
                disabled={busy} onClick={() => selectEmail(id)}>
                <strong>{id}</strong><Icon name="arrow" size={16}/>
              </button></li>)}
          </ul>
        </> : <>
          <span className="symbol"><Icon name="member" size={27}/></span>
          <h1>{signup ? <>Create <span>account</span></> : <>Welcome <span>back</span></>}</h1>
          <p>{signup ? 'Start with a personal account. Use fictional details and a unique demo password. New accounts disappear when the demo server restarts.' :
            'Sign in with your demo email. You can also choose a sample account from the workspace cards.'}</p>
        </>}
      </div>
      <form onSubmit={send} className="auth-form">
        <h2>{signup ? 'Personal details' : 'Sign in'}</h2>
        {created && <p role="status">Account created. Enter your password to sign in.</p>}
        {signup && <fieldset className="signup-choice">
          <legend>What would you like to do first?</legend>
          <div className="options">
            <button type="button" aria-pressed={start === 'member'} onClick={() => setStart('member')}>Train</button>
            <button type="button" aria-pressed={start === 'trainer'} onClick={() => setStart('trainer')}>Coach</button>
            <button type="button" aria-pressed={start === 'owner'} onClick={() => setStart('owner')}>Run a gym</button>
          </div>
          <small>{start === 'owner' ? 'Register a private gym draft after signing in.' : start === 'trainer' ? 'Set up your trainer profile after signing in.' : 'Choose your fitness goals after signing in.'}</small>
        </fieldset>}
        {signup && <label>Display name<input name="name" required minLength={2} maxLength={60}
          autoComplete="nickname" placeholder="Fictional name"/></label>}
        <label>Email<input name="email" type="email" autoComplete="username" required
          value={email} onChange={e => setEmail(e.target.value)} placeholder="alex@example.test" maxLength={254}/>
          {signup && <small>Use an email ending in .test</small>}</label>
        <div>
          <label htmlFor="password">Password</label>
          <div className="password">
            <input ref={password} id="password" name="password" type={visible ? 'text' : 'password'}
              autoComplete={signup ? 'new-password' : 'current-password'} minLength={signup ? 12 : 1}
              maxLength={128} required placeholder={signup ? '12–128 characters' : 'Enter your password'}/>
            <button type="button" aria-label={visible ? 'Hide password' : 'Show password'}
              onClick={() => setVisible(!visible)}>{visible ? 'Hide' : 'Show'}</button>
          </div>
        </div>
        {error && <p role="alert">{error}</p>}
        <button className="primary" disabled={busy}>
          {busy ? 'Please wait…' : signup ? 'Create account' : 'Sign in'} <Icon name="arrow" size={18}/>
        </button>
        <p>{signup ? <>Already registered? <Link to="/login">Sign in</Link></> :
          <>New here? <Link to={roleId === 'trainer' || roleId === 'owner' ? '/register?start=' + roleId : '/register'}>Create account</Link></>}</p>
      </form>
    </div>
  </section>
}

export function Missing() {
  return <section className="account-page"><h1>Page not found</h1><Link to="/">All workspaces</Link></section>
}

export function Workspace() {
  const { view } = useParams()
  const [params] = useSearchParams()
  const jobs = view === 'trainer' && params.get('tab') === 'jobs'
  const history = params.get('tab') === 'memberships'
  const nutrition = params.get('tab') === 'nutrition'
  const progress = params.get('tab') === 'progress'
  const workouts = params.get('tab') === 'workouts'
  const registering = view !== 'admin' && params.get('setup') === 'gym'
  const role = roles.find(r => r.id === view)
  const navigate = useNavigate()
  const [user, setUser] = useState<Session>()
  const [error, setError] = useState('')
  const [retry, setRetry] = useState(0)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (!role) return
    const controller = new AbortController()
    const signal = controller.signal
    async function load() {
      try {
        const current = await readIdentity(view, signal)
        if (!signal.aborted) { setUser(current); setError('') }
      } catch (err) {
        if (signal.aborted) return
        setUser(undefined)
        if (err instanceof ApiError && err.status === 401) navigate('/login', { replace: true })
        else setError(messageFor(err))
      }
    }
    void load()
    window.addEventListener('focus', load)
    return () => {
      controller.abort()
      window.removeEventListener('focus', load)
    }
  }, [role, view, navigate, retry])

  async function logout() {
    if (!user || busy) return
    setBusy(true)
    try {
      await signOut(user.csrfToken)
      navigate('/', { replace: true })
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) navigate('/', { replace: true })
      else setError(messageFor(err))
    } finally {
      setBusy(false)
    }
  }

  if (!role) return <Missing/>
  const personal = role.id === 'member' || role.id === 'trainer'
  return <section className="account-page dashboard">
    <Link to="/" className="back"><Icon name="back" size={18}/> All workspaces</Link>
    {error && <p role="alert">{error} <button className="retry" onClick={() => setRetry(retry + 1)}>Retry</button></p>}
    {user ? <div className="profile-grid">
      <div className="account-intro">
        <span className="symbol"><Icon name={role.id} size={27}/></span>
        <h1>{role.name} <span>workspace</span></h1>
        <p>{role.detail}</p>
      </div>
      <div className="auth-form account-nav">
        <p>Signed in as</p>
        <h2>{user.name}</h2>
        {user.views.map(id => <Link key={id} to={'/account/' + id}
          className="account-view" aria-current={view === id ? 'page' : undefined}>
          {roles.find(item => item.id === id)?.name}
          {view === id ? <span>Current</span> : <Icon name="arrow" size={18}/>}
        </Link>)}
        {personal && (history || workouts || nutrition || progress || jobs) && <Link className="account-view" to={'/account/' + view}>Back to profile <Icon name="arrow" size={18}/></Link>}
        {view === 'trainer' && !jobs && <Link className="account-view" to="?tab=jobs">Trainer jobs <Icon name="arrow" size={18}/></Link>}
        {personal && !workouts && <Link className="account-view" to="?tab=workouts">My workouts <Icon name="member" size={18}/></Link>}
        {personal && !nutrition && <Link className="account-view" to="?tab=nutrition">My nutrition <Icon name="arrow" size={18}/></Link>}
        {personal && !progress && <Link className="account-view" to="?tab=progress">Weight history <Icon name="arrow" size={18}/></Link>}
        {personal && !history && <Link className="account-view" to="?tab=memberships">My memberships <Icon name="arrow" size={18}/></Link>}
        {personal && <Link className="account-view" to="/gyms">Find gyms <Icon name="arrow" size={18}/></Link>}
        {personal && !registering && !user.views.includes('owner') &&
          <Link className="account-view" to={'/account/' + view + '?setup=gym'}>Register a gym <Icon name="arrow" size={18}/></Link>}
        <button className="primary" onClick={logout} disabled={busy}>{busy ? 'Signing out…' : 'Sign out'}</button>
      </div>
      {registering && <RegisterGym key={user.id} user={user}/>}
      {view === 'owner' && !registering && <OwnerPanel key={user.id} user={user}/>}
      {view === 'admin' && <AdminPanel key={user.id} user={user}/>}
      {personal && !registering && history && <div className="profile-panel business"><Memberships key={user.id} user={user}/></div>}
      {personal && !registering && workouts && <Workouts key={user.id} user={user}/>}
      {personal && !registering && nutrition && <Nutrition key={user.id} user={user}/>}
      {personal && !registering && progress && <Progress key={user.id} user={user}/>}
      {jobs && !registering && <TrainerJobs key={user.id} user={user}/>}
      {personal && !registering && !jobs && !nutrition && !progress && !workouts && !history && <ProfilePanel key={user.id} user={user} trainer={role.id === 'trainer'}/>}
    </div> : !error && <p>Checking access…</p>}
  </section>
}
