import { TrainerJobs } from '../recruitment/Recruitment'
import { useEffect, useLayoutEffect, useRef, useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router'
import { AdminPanel, OwnerPanel, RegisterGym } from '../gyms/Business'
import { Memberships } from '../memberships/Memberships'
import { Nutrition } from '../nutrition/Nutrition'
import { Progress } from '../nutrition/Progress'
import { Workouts } from '../workouts/Workouts'
import { ProfilePanel } from '../profiles/ProfilePanel'
import { Icon } from '../../app/Icon'
import { ApiError, messageFor, watchIdentity, signOut, submit, type Session } from './client'
import { roles } from './roles'

export function AccountForm({ register = false, demo }: { register?: boolean, demo?: boolean }) {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const [start, setStart] = useState(params.get('start') ?? 'member')
  const { roleId } = useParams()
  const role = roles.find(item => item.id === roleId)
  const [email, setEmail] = useState('')
  const [busy, setBusy] = useState(false)
  const [created, setCreated] = useState(false)
  const [error, setError] = useState('')
  const password = useRef<HTMLInputElement>(null)
  const [visible, setVisible] = useState(false)
  const signup = register && !created
  useLayoutEffect(() => {
    if (created) password.current?.focus()
  }, [created])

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
          <p>{!demo ? 'Use an account registered on this server.' :
            'Choose a demo email and use the matching password from your private login sheet.'}</p>
          {demo && <ul className="roster">
            {Array.from({ length: role.count }, (_, i) => role.id + (i + 1) + '@easyfit.test').map(id =>
              <li key={id}><button type="button" aria-pressed={email === id}
                disabled={busy} onClick={() => selectEmail(id)}>
                <strong>{id}</strong><Icon name="arrow" size={16}/>
              </button></li>)}
          </ul>}
        </> : <>
          <span className="symbol"><Icon name="member" size={27}/></span>
          <h1>{signup ? <>Create <span>account</span></> : <>Welcome <span>back</span></>}</h1>
          <p>{signup ? 'Use fictional details and a unique password.' :
            'Sign in with an account registered on this server.'}</p>
        </>}
        {demo === false && <p>Demo accounts are unavailable here. Run <code>npm run dev:demo</code> and open its Local URL to use the private login sheet.</p>}
        {demo === undefined && <p>Demo logins require the Local URL from <code>npm run dev:demo</code>.</p>}
        {demo && signup && <p>New accounts disappear when the demo server restarts.</p>}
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

function sectionName(view: string | undefined, params: URLSearchParams) {
  const tab = params.get('tab')
  const setup = params.get('setup')
  if (view === 'admin') return 'Review queue'
  if (setup === 'gym') return 'Register a gym'
  if (view === 'owner') {
    if (tab === 'memberships') return 'Memberships'
    return tab === 'hiring' ? 'Hiring' : 'Gym details'
  }
  if (tab === 'jobs' && view === 'trainer') return 'Trainer jobs'
  if (tab === 'memberships') return 'My memberships'
  if (tab === 'nutrition') return 'My nutrition'
  if (tab === 'progress') return 'Weight history'
  if (tab === 'workouts') return 'My workouts'
  return setup === 'trainer' && view === 'member' ? 'Create trainer profile' : 'Profile'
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
  const content = useRef<HTMLElement>(null)
  const section = sectionName(view, params)

  // Query-only navigation replaces the focused link without changing the page route.
  const previous = useRef(section)
  useLayoutEffect(() => {
    document.title = role ? section + ' · ' + role.name + ' · EasyFitTrack' : 'Page not found · EasyFitTrack'
    if (previous.current !== section) content.current?.focus()
    previous.current = section
  }, [role, section])

  useEffect(() => {
    if (!role) return
    return watchIdentity(view, current => {
      setUser(current)
      setError('')
    }, err => {
      setUser(undefined)
      if (err instanceof ApiError && err.status === 401) navigate('/login', { replace: true })
      else setError(messageFor(err))
    })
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
    {user && <button className="skip" onClick={() => content.current?.focus()}>Skip to {section}</button>}
    <Link to="/" className="back"><Icon name="back" size={18}/> All workspaces</Link>
    {error && <p role="alert">{error} <button className="retry" onClick={() => setRetry(retry + 1)}>Retry</button></p>}
    {user ? <div className="profile-grid">
      <div className="account-intro">
        <span className="symbol"><Icon name={role.id} size={27}/></span>
        <h1>{role.name} <span>workspace</span></h1>
        <p>{role.detail}</p>
      </div>
      <nav className="auth-form account-nav" aria-label="Account">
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
      </nav>
      <section className="profile-panel" key={user.id} ref={content} aria-label={section} tabIndex={-1}>
        {registering && <RegisterGym user={user}/>}
        {view === 'owner' && !registering && <OwnerPanel key={user.gymIds.toSorted().join(':')} user={user}/>}
        {view === 'admin' && <AdminPanel user={user}/>}
        {personal && !registering && history && <div className="business"><Memberships user={user}/></div>}
        {personal && !registering && workouts && <Workouts user={user}/>}
        {personal && !registering && nutrition && <Nutrition user={user}/>}
        {personal && !registering && progress && <Progress user={user}/>}
        {jobs && !registering && <TrainerJobs user={user}/>}
        {personal && !registering && !jobs && !nutrition && !progress && !workouts && !history && <ProfilePanel user={user} trainer={role.id === 'trainer'}/>}
      </section>
    </div> : !error && <p role="status">Checking access…</p>}
  </section>
}
