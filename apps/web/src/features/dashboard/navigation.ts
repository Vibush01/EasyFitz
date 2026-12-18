import type { ComponentProps } from 'react'
import type { Icon } from '../../app/Icon'
import type { Session } from '../auth/client'
import { roles } from '../auth/roles'

type IconName = ComponentProps<typeof Icon>['name']
export type View = typeof roles[number]['id']

type MenuItem = { label: string, to: string, icon: IconName, current?: boolean }
type MenuGroup = { label: string, items: MenuItem[] }

export function workspaceSection(view: View, query: URLSearchParams) {
  const tab = query.get('tab')
  if (view === 'admin') return tab === 'contacts' ? 'contacts' : 'reviews'
  if (tab === 'chat') return 'chat'
  if (query.get('setup') === 'gym') return 'register'
  if (view === 'owner') return tab === 'memberships' || tab === 'hiring' ? tab : 'gym'
  if (query.get('setup') === 'trainer' || query.get('setup') === 'preferences') return 'profile'
  if (tab === 'jobs' && view === 'trainer') return query.get('list') === 'applications' ? 'applications' : 'jobs'
  switch (tab) {
    case 'profile': case 'memberships': case 'nutrition': case 'progress': case 'workouts': return tab
    default: return 'dashboard'
  }
}

export function dashboardNavigation(view: View, section: string, query: URLSearchParams, user: Session) {
  const base = '/account/' + view
  const gym = query.get('gym')
  const groups: MenuGroup[] = []
  const item = (id: string, label: string, icon: IconName, search = ''): MenuItem => ({
    label, icon, to: base + search, current: id === section,
  })
  function ownerItem(id: string, label: string, icon: IconName) {
    const params = new URLSearchParams()
    if (gym) params.set('gym', gym)
    if (id !== 'gym') params.set('tab', id)
    return item(id, label, icon, params.size ? '?' + params : '')
  }

  if (view === 'admin') {
    groups.push({ label: 'Gym verification', items: [item('reviews', 'Review queue', 'admin')] })
    groups.push({ label: 'Platform support', items: [item('contacts', 'Contact inbox', 'mail', '?tab=contacts')] })
  } else if (view === 'owner') {
    const registerQuery = new URLSearchParams({ setup: 'gym' })
    if (gym) registerQuery.set('gym', gym)
    groups.push({ label: 'Business', items: [
      ownerItem('gym', 'Gym details', 'owner'),
      ownerItem('memberships', 'Memberships', 'card'),
      ownerItem('hiring', 'Hiring', 'briefcase'),
      ownerItem('chat', 'Chat', 'chat'),
      item('register', 'Register a gym', 'plus', '?' + registerQuery),
    ] })
  } else {
    groups.push({ label: 'Overview', items: [
      item('dashboard', 'Dashboard', 'grid'),
      item('profile', 'Profile', 'person', '?tab=profile'),
    ] })
    if (view === 'trainer') groups.push({ label: 'Coaching', items: [
      item('jobs', 'Trainer jobs', 'briefcase', '?tab=jobs'),
      item('applications', 'My applications', 'clipboard', '?tab=jobs&list=applications'),
    ] })
    groups.push(
      { label: 'My fitness', items: [
        item('workouts', 'My workouts', 'member', '?tab=workouts'),
        item('nutrition', 'My nutrition', 'nutrition', '?tab=nutrition'),
        item('progress', 'Weight history', 'chart', '?tab=progress'),
      ] },
      { label: 'Gyms', items: [
        item('chat', 'Chat', 'chat', '?tab=chat' + (section === 'chat' && gym ? '&gym=' + encodeURIComponent(gym) : '')),
        item('memberships', 'My memberships', 'card', '?tab=memberships'),
        { label: 'Find gyms', to: '/gyms', icon: 'pin' },
        ...(!user.views.includes('owner') ? [item('register', 'Register a gym', 'plus', '?setup=gym')] : []),
      ] },
    )
  }

  const otherViews = roles.filter(role => role.id !== view && user.views.includes(role.id))
  if (otherViews.length) groups.push({
    label: 'Switch workspace',
    items: otherViews.map(role => ({ label: role.name, to: '/account/' + role.id, icon: role.id })),
  })

  const active = groups.flatMap(group => group.items).find(link => link.current)?.label
  const title = section === 'profile' && query.get('setup') === 'trainer' && !user.views.includes('trainer') ?
    'Create trainer profile' : active ?? 'Workspace'
  return { groups, title }
}
