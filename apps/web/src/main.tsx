import { StrictMode, useEffect, useLayoutEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Link, Route, Routes, useLocation } from 'react-router'
import { Icon } from './app/Icon'
import { Connection } from './app/Connection'
import { watchIdentity, type Session } from './features/auth/client'
import '@fontsource/anton/latin-400.css'
import './styles.css'

import { Directory } from './features/gyms/Directory'
import { PublicGym } from './features/gyms/Business'
import { roles } from './features/auth/roles'
import { AccountForm, Missing, Workspace } from './features/auth/Account'

import { LandingNavigation, LandingPage } from './features/landing/LandingPage'

function App() {
  const { pathname } = useLocation()
  const dashboard = pathname.startsWith('/account/')
  const landing = pathname === '/'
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

  const tools = <>
    <span className="demo">{demo === undefined ? 'Local' : demo ? 'Demo' : 'External'}</span>
    <button className="theme" onClick={() => setLight(!light)}
      aria-label={'Switch to ' + (light ? 'dark' : 'light') + ' mode'}>
      <Icon name={light ? 'moon' : 'sun'} size={20}/>
    </button>
  </>

  return (
    <div className={(dashboard ? '' : 'shell ') + 'flex min-h-dvh flex-col'}>
      {!dashboard && <header className={'flex items-center justify-between gap-3' + (landing ? ' landing-header' : '')}>
        <Link className="brand flex items-center" to="/" aria-label="EasyFitTrack home">
          <img src="/mark.svg" alt="" width="34" height="30"/>
          EasyFit<span>Track</span>
        </Link>
        {landing && <div className="landing-desktop-links"><LandingNavigation/></div>}
        <div className="flex items-center gap-4">
          {landing && <details className="landing-mobile-links" onClick={event => {
            if (event.target instanceof Element && event.target.closest('a')) event.currentTarget.open = false
          }}><summary>Explore</summary><LandingNavigation/></details>}
          {user ? <Link className="signin" to={'/account/' + user.views[0]}>Account</Link> :
            <Link className="signin" to="/login">Sign in</Link>}
          {tools}
        </div>
        {landing && !user && <a href="#audiences" className="primary">Get started <Icon name="arrow" size={16}/></a>}
      </header>}
      <main tabIndex={-1} className="grow outline-none">
        <Routes>
          <Route path="/" element={<LandingPage user={user}/>}/>
          <Route path="/workspaces/:roleId" element={<AccountForm demo={demo} key={pathname}/>}/>
          <Route path="/login" element={<AccountForm demo={demo} key="login"/>}/>
          <Route path="/register" element={<AccountForm demo={demo} key="register" register/>}/>
          <Route path="/account/:view" element={<Workspace key={pathname} tools={tools}/>}/>
          <Route path="/gyms" element={<Directory user={user}/>}/>
          <Route path="/gyms/:id" element={<PublicGym key={pathname} user={user}/>}/>
          <Route path="*" element={<Missing/>}/>
        </Routes>
      </main>
      <footer className={'flex items-center justify-between flex-wrap gap-3' + (dashboard ? ' dashboard-footer' : '')}>
        <Connection onDemo={setDemo}/>
        <span>EasyFitTrack &copy; 2026</span>
      </footer>
    </div>
  )
}

createRoot(document.getElementById('root')!).render(<StrictMode><BrowserRouter><App/></BrowserRouter></StrictMode>)
