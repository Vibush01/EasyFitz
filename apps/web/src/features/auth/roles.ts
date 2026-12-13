export const roles = [
  { id: 'member', name: 'Member', summary: 'Track workouts, log meals and discover gyms.',
    count: 6, detail: 'Your personal account works with or without a gym.' },
  { id: 'trainer', name: 'Trainer', summary: 'Build your profile and find coaching opportunities.',
    count: 4, detail: 'Your trainer and member views share one personal account.' },
  { id: 'owner', name: 'Gym owner', summary: 'Manage gyms, memberships and recruitment.',
    count: 3, detail: 'Manage your gym’s plans, verification and memberships.' },
  { id: 'admin', name: 'Admin', summary: 'Review gym applications and verify listings.',
    count: 2, detail: 'Review submitted listings and private evidence.' },
] as const
