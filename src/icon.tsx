const paths = {
  plane: 'M21.7 3.2 18.6 20c-.2 1-1 1.2-1.8.6l-5-3.7-2.4 2.4c-.3.3-.5.5-1 .5l.4-5.2 9.4-8.5c.4-.4 0-.6-.5-.3L6 13.2 1.1 11.7c-1-.3-1-1 .2-1.5L20.2 3c.9-.4 1.7.1 1.5.2Z',
  conversations: 'M14 13a2 2 0 0 1-2 2H7l-5 4V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2z M18 8h2a2 2 0 0 1 2 2v11l-4-3h-7',
  bot: 'M12 7V3H9 M6 7h12a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2 M2 12v3m20-3v3M9 12v2m6-2v2',
  refresh: 'M20 10a8.2 8.2 0 1 0-.6 6 M20 4v6h-6',
  first: 'M6 6v12 M18 6l-6 6 6 6',
  left: 'm14.5 6-6 6 6 6',
  right: 'm9.5 6 6 6-6 6',
  menu: 'M3 6h18M3 12h18M3 18h18',
  close: 'M6 6l12 12M6 18 18 6',
  calendar: 'M5 5h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V7q0-2 2-2M7 3v4m10-4v4M3 10h18',
  warning: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 7v6m0 4h.01',
}

export function Icon({ name, size = 20 }: { name: keyof typeof paths; size?: number }) {
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24"
    fill={name === 'plane' ? 'currentColor' : 'none'} stroke="currentColor"
    strokeWidth={name === 'plane' ? 0 : 1.8} strokeLinecap="round" strokeLinejoin="round">
    <path d={paths[name]} />
  </svg>
}
