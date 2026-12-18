import { ContactInbox } from '../contact/ContactInbox'
import { lazy, Suspense, useEffect, useLayoutEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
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
import { useInbox } from '../chat/useInbox'
import { DashboardLayout } from '../dashboard/DashboardLayout'
import { dashboardNavigation, workspaceSection } from '../dashboard/navigation'

const TrainerJobs = lazy(() => import('../recruitment/Recruitment').then(module => ({ default: module.TrainerJobs })))
const Chat = lazy(() => import('../chat/Chat').then(module => ({ default: module.Chat })))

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

export function Workspace({ tools }: { tools: ReactNode }) {
  const { view } = useParams()
  const [params] = useSearchParams()
  const role = roles.find(r => r.id === view)
  const navigate = useNavigate()
  const [user, setUser] = useState<Session>()
  const [error, setError] = useState('')
  const [retry, setRetry] = useState(0)
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    if (!role) {
      document.title = 'Page not found · EasyFitTrack'
      return
    }
    document.title = role.name + ' workspace · EasyFitTrack'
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

  const inbox = useInbox(user, role?.id, params.get('gym'), params.get('tab') === 'chat')
  if (!role) return <Missing/>
  if (!user) return <section className="account-page">
    <header className="dashboard-toolbar">
      <Link to="/" className="back"><Icon name="back" size={18}/> Home</Link>
      <div className="dashboard-tools">{tools}</div>
    </header>
    {error ? <p role="alert">{error} <button className="retry" onClick={() => setRetry(retry + 1)}>Retry</button></p> :
      <p role="status">Checking access…</p>}
  </section>

  const section = workspaceSection(role.id, params)
  const navigation = dashboardNavigation(role.id, section, params, user)
  return <DashboardLayout unread={inbox.unread} key={user.id} {...navigation} role={role.name} user={user} tools={tools} busy={busy} logout={logout}>
    {error && <p className="dashboard-error" role="alert">{error}</p>}
    {section === 'register' ? <RegisterGym user={user}/> :
      section === 'chat' && role.id !== 'admin' ? <Suspense fallback={<p role="status">Loading chat…</p>}>
        <Chat key={role.id} inbox={inbox} view={role.id}/>
      </Suspense> :
      role.id === 'owner' ? <OwnerPanel key={user.gymIds.toSorted().join(':')} user={user}/> :
      section === 'contacts' ? <ContactInbox user={user}/> :
      section === 'reviews' ? <AdminPanel user={user}/> :
      section === 'memberships' ? <div className="business"><Memberships user={user}/></div> :
      section === 'workouts' ? <Workouts user={user}/> :
      section === 'nutrition' ? <Nutrition user={user}/> :
      section === 'progress' ? <Progress user={user}/> :
      section === 'jobs' || section === 'applications' ? <Suspense fallback={<p role="status">Loading applications…</p>}>
        <TrainerJobs user={user}/>
      </Suspense> :
      <ProfilePanel key={params.has('setup') ? 'dashboard' : section} overview={section === 'dashboard'} user={user} trainer={role.id === 'trainer'}/>}
  </DashboardLayout>
}
