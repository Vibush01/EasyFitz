import { StrictMode, useEffect, useLayoutEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Link, Route, Routes, useLocation } from 'react-router'
import { Icon } from './app/Icon'
import { Connection } from './app/Connection'
import { watchIdentity, type Identity, type Session } from './features/auth/client'
import '@fontsource/anton/latin-400.css'
import './styles.css'

import { Directory } from './features/gyms/Directory'
import { PublicGym } from './features/gyms/Business'
import { roles } from './features/auth/roles'
import { AccountForm, Missing, Workspace } from './features/auth/Account'

function Home({ user }: { user?: Identity }) {
  return (
    <>
      <div className="hero">
        <h1>Your fitness.<br/><span>Your way.</span></h1>
        <p>One place to train, coach and manage your gym.</p>
      </div>
      <section aria-labelledby="workspaces">
        <div className="workspace-heading">
          <h2 id="workspaces">Explore workspaces</h2>
          <Link to="/gyms">Find gyms <Icon name="arrow" size={18}/></Link>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {roles.map(role => (
            <Link to={user?.views.includes(role.id) ? '/account/' + role.id :
              role.id === 'trainer' && user?.views.includes('member') ? '/account/member?setup=trainer' :
              role.id === 'owner' && user?.views.includes('member') ? '/account/member?setup=gym' :
              '/workspaces/' + role.id} key={role.id} className="workspace">
              <div className="flex items-start justify-between">
                <span className="symbol"><Icon name={role.id} size={27}/></span>
                <span className="arrow"><Icon name="arrow" size={20}/></span>
              </div>
              <h3>{role.name}</h3>
              <p>{role.summary}</p>
            </Link>
          ))}
        </div>
      </section>
    </>
  )
}

function App() {
  const { pathname } = useLocation()
  const [demo, setDemo] = useState<boolean>()
  const [user, setUser] = useState<Session>()
  useEffect(() => {
    setUser(undefined)
    if (pathname.startsWith('/account/')) return
    return watchIdentity(undefined, setUser, () => setUser(undefined))
  }, [pathname])
  const [light, setLight] = useState(() => {
    try { return localStorage.getItem('theme') === 'light' } catch { return false }
  })
  useLayoutEffect(() => {
    const theme = light ? 'light' : 'dark'
    document.documentElement.dataset.theme = theme
    try { localStorage.setItem('theme', theme) } catch { /* Session-only preference */ }
  }, [light])
  useLayoutEffect(() => {
    if (!pathname.startsWith('/account/')) {
      const role = roles.find(item => pathname === '/workspaces/' + item.id)
      const page = pathname === '/' ? 'Home' : pathname === '/register' ? 'Create account' :
        pathname === '/login' ? 'Sign in' : pathname === '/gyms' ? 'Find a gym' :
        pathname.startsWith('/gyms/') ? 'Gym details' : role ? role.name + ' sign in' : 'Page not found'
      document.title = page + ' · EasyFitTrack'
    }
    document.querySelector('main')?.focus()
    window.scrollTo(0, 0)
  }, [pathname])

  return (
    <div className="shell flex min-h-dvh flex-col">
      <header className="flex items-center justify-between">
        <Link className="brand flex items-center" to="/" aria-label="EasyFitTrack home">
          <img src="/mark.svg" alt="" width="34" height="30"/>
          EasyFit<span>Track</span>
        </Link>
        <div className="flex items-center gap-4">
          <span className="demo">{demo === undefined ? 'Local' : demo ? 'Demo' : 'External'}</span>
          {!pathname.startsWith('/account/') && (user ?
            <Link className="signin" to={'/account/' + user.views[0]}>Account</Link> :
            <Link className="signin" to="/login">Sign in</Link>)}
          <button className="theme" onClick={() => setLight(!light)}
            aria-label={'Switch to ' + (light ? 'dark' : 'light') + ' mode'}>
            <Icon name={light ? 'moon' : 'sun'} size={20}/>
          </button>
        </div>
      </header>
      <main tabIndex={-1} className="grow outline-none">
        <Routes>
          <Route path="/" element={<Home user={user}/>}/>
          <Route path="/workspaces/:roleId" element={<AccountForm demo={demo} key={pathname}/>}/>
          <Route path="/login" element={<AccountForm demo={demo} key="login"/>}/>
          <Route path="/register" element={<AccountForm demo={demo} key="register" register/>}/>
          <Route path="/account/:view" element={<Workspace key={pathname}/>}/>
          <Route path="/gyms" element={<Directory user={user}/>}/>
          <Route path="/gyms/:id" element={<PublicGym key={pathname} user={user}/>}/>
          <Route path="*" element={<Missing/>}/>
        </Routes>
      </main>
      <footer className="flex items-center justify-between flex-wrap gap-3">
        <Connection onDemo={setDemo}/>
        <span>EasyFitTrack &copy; 2026</span>
      </footer>
    </div>
  )
}

createRoot(document.getElementById('root')!).render(<StrictMode><BrowserRouter><App/></BrowserRouter></StrictMode>)
