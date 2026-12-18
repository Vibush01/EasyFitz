const paths = {
  chat: <path d="M21 11.5a9 9 0 0 1-9 9 10 10 0 0 1-4-.9L3 21l1.4-5A9 9 0 1 1 21 11.5ZM8 10h8m-8 4h5"/>,
  send: <path d="m3 4 18 8-18 8 3-8-3-8Zm3 8h15"/>,
  grid: <path d="M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z"/>,
  panel: <><rect x="2" y="3" width="20" height="18" rx="3"/><path d="M9 3v18m8-12-3 3 3 3"/></>,
  clipboard: <path d="M9 5H5v16h14V5h-4M9 3h6v4H9zM9 12h6m-6 4h4"/>,
  mail: <><rect x="2" y="4" width="20" height="16" rx="3"/><path d="m3 6 9 7 9-7"/></>,
  home: <path d="m3 10 9-7 9 7v11h-6v-7H9v7H3Z"/>,
  person: <><circle cx="12" cy="7" r="4"/><path d="M4 22v-2a8 8 0 0 1 16 0v2"/></>,
  menu: <path d="M3 6h18M3 12h18M3 18h18"/>,
  close: <path d="m6 6 12 12M18 6 6 18"/>,
  logout: <path d="M11 3H4v18h7m2-14 5 5-5 5m-5-5h12"/>,
  plus: <path d="M12 4v16M4 12h16"/>,
  chart: <path d="M3 3v18h18M7 15l4-5 4 2 5-6"/>,
  nutrition: <path d="M4 3v6a3 3 0 0 0 6 0V3M7 3v19M20 3v19m0-19c-4 2-5 6-5 11h5"/>,
  card: <><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 10h18M7 15h4"/></>,
  briefcase: <><rect x="3" y="7" width="18" height="14" rx="2"/><path d="M8 7V4h8v3M3 12l9 3 9-3"/></>,

  member: <g transform="rotate(-45 12 12)">
    <rect x="4" y="5" width="4" height="14" rx="1.5"/>
    <rect x="16" y="5" width="4" height="14" rx="1.5"/>
    <path d="M8 12h8M1 9v6m22-6v6M1 12h3m16 0h3"/>
  </g>,
  trainer: <><circle cx="12" cy="14" r="7.5"/><path d="M10 2h4m-2 0v4m6 2 2-2m-8 8 3-3"/></>,
  owner: <path d="M2 21h20M4 21V5l10-3v19m0-12h6v12M8 8h2m-2 4h2m-2 4h2m9-3h1m-1 4h1"/>,
  admin: <path d="M12 2c3 2 6 3 8 3v6c0 5-3 8-8 11-5-3-8-6-8-11V5c2 0 5-1 8-3Zm-3.5 9.5 2.5 2.6 4.7-5"/>,
  sun: <><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/></>,
  moon: <path d="M20.6 14.5A9 9 0 0 1 9.5 3.4 9 9 0 1 0 20.6 14.5Z"/>,
  arrow: <path d="M5 19 19 5M5 5h14v14"/>,
  back: <path d="M20 12H4m7-7-7 7 7 7"/>,
  search: <><circle cx="10.5" cy="10.5" r="7"/><path d="m16 16 5 5"/></>,
  pin: <><path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/></>,
  refresh: <path d="M20 4v6h-6m6 0a8.5 8.5 0 1 0 0 5"/>,
}

export function Icon({ name, size = 22 }: { name: keyof typeof paths, size?: number }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>
}
