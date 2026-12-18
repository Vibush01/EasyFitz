import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { Link, useLocation } from 'react-router'
import { Icon } from '../../app/Icon'
import type { Session } from '../auth/client'
import type { dashboardNavigation } from './navigation'
import { useIndiaDay } from './useIndiaDay'
import './dashboard.css'

const sidebarKey = 'easyfittrack.sidebar'
const today = new Intl.DateTimeFormat('en-IN', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Asia/Kolkata' })

type Props = ReturnType<typeof dashboardNavigation> & {
  role: string
  user: Session
  tools: ReactNode
  children: ReactNode
  unread: number
  busy: boolean
  logout: () => void
}

export function DashboardLayout({ role, user, groups, title, tools, children, busy, logout, unread }: Props) {
  const { key } = useLocation()
  const day = useIndiaDay()
  const dialog = useRef<HTMLDialogElement>(null)
  const content = useRef<HTMLElement>(null)
  const prior = useRef({ key, title })
  const [open, setOpen] = useState(false)

  const [collapsed, setCollapsed] = useState(() => {
    try { return localStorage.getItem(sidebarKey) === 'closed' } catch { return false }
  })
  function toggleSidebar() {
    setCollapsed(!collapsed)
    try { localStorage.setItem(sidebarKey, collapsed ? 'open' : 'closed') } catch { /* Session only */ }
  }
  const initials = user.name.split(' ').slice(0, 2).map(part => part[0]).join('').toUpperCase()

  useLayoutEffect(() => {
    document.title = title + ' · ' + role + ' · EasyFitTrack'
    const moved = prior.current.key !== key
    const closing = moved && dialog.current?.open
    if (closing) dialog.current?.close()
    if (closing || (prior.current.title !== title && !content.current?.contains(document.activeElement))) {
      content.current?.focus()
    }
    prior.current = { key, title }
  }, [key, role, title])

  useEffect(() => {
    const desktop = window.matchMedia('(min-width: 1024px)')
    function closeOnDesktop() {
      if (desktop.matches && dialog.current?.open) {
        dialog.current.close()
        content.current?.focus()
      }
    }
    desktop.addEventListener('change', closeOnDesktop)
    return () => desktop.removeEventListener('change', closeOnDesktop)
  }, [])

  function renderLinks() {
    return <nav className="dashboard-links" aria-label="Workspace navigation">
      {groups.map(group => <div key={group.label} role="group" aria-label={group.label}>
        <p className="dashboard-group">{group.label}</p>
        <ul>{group.items.map(link => <li key={link.to}>
          <Link to={link.to} aria-current={link.current ? 'page' : undefined}>
            <Icon name={link.icon} size={18}/><span>{link.label}</span>
            {link.icon === 'chat' && unread > 0 && <b className="chat-count" aria-hidden="true">{unread}</b>}
          </Link>
        </li>)}</ul>
      </div>)}
      <div className="dashboard-account">
        <Link to="/"><Icon name="home" size={18}/> Home</Link>
        <button type="button" disabled={busy} onClick={logout}><Icon name="logout" size={18}/>{busy ? 'Signing out…' : 'Sign out'}</button>
      </div>
    </nav>
  }

  return <div className="dashboard" data-collapsed={collapsed}>
    <button className="skip" onClick={() => content.current?.focus()}>Skip to {title}</button>
    <aside className="dashboard-sidebar" id="desktop-sidebar" inert={collapsed} aria-hidden={collapsed}>
      <div className="sidebar-frame">
        <Link className="brand flex items-center" to="/" aria-label="EasyFitTrack home">
          <img src="/mark.svg" alt="" width="34" height="30"/>EasyFit<span>Track</span>
        </Link>
        {renderLinks()}
      </div>
    </aside>
    <div className="dashboard-main">
      <header className="dashboard-toolbar">
        <button className="dashboard-toggle" type="button" aria-controls="desktop-sidebar"
          aria-expanded={!collapsed} aria-label={collapsed ? 'Open sidebar' : 'Close sidebar'}
          title={collapsed ? 'Open sidebar' : 'Close sidebar'} onClick={toggleSidebar}>
          <Icon name="panel" size={21}/>
        </button>
        <button className="dashboard-menu" type="button" aria-haspopup="dialog"
          aria-expanded={open} aria-controls="workspace-menu" onClick={() => {
            dialog.current?.showModal()
            setOpen(true)
          }}><Icon name="menu" size={20}/> Menu</button>
        <span className="dashboard-location">{role} <span aria-hidden="true">/</span> <strong>{title}</strong></span>
        <div className="dashboard-tools">{tools}</div>
        <div className="dashboard-user">
          <span aria-hidden="true">{initials}</span><h2>{user.name}</h2>
        </div>
      </header>
      <div className="account-page dashboard-body">
        <div className="dashboard-heading">
          <h1>{role} workspace</h1>
          <span>{today.format(new Date(day))}</span>
        </div>
        <section ref={content} className="profile-panel dashboard-content" aria-label={title} tabIndex={-1}>{children}</section>
      </div>
    </div>
    <dialog ref={dialog} id="workspace-menu" className="dashboard-drawer" aria-labelledby="workspace-menu-label"
      onClose={() => setOpen(false)} onClick={event => {
        if (event.target === event.currentTarget) dialog.current?.close()
      }}>
      <div className="dashboard-drawer-inner">
        <div className="dashboard-drawer-header">
          <h2 id="workspace-menu-label">{role} menu</h2>
          <button type="button" className="dashboard-menu" aria-label="Close menu" autoFocus onClick={() => dialog.current?.close()}>
            <Icon name="close" size={20}/>
          </button>
        </div>
        {renderLinks()}
      </div>
    </dialog>
  </div>
}
