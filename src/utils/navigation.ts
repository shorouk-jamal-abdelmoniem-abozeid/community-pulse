export const mainNav = [
  { to: '/', key: 'home' },
  { to: '/needs', key: 'needs' },
  { to: '/initiatives', key: 'initiatives' },
  { to: '/surveys', key: 'surveys' },
  { to: '/reports', key: 'reports' },
  { to: '/about', key: 'about' },
  { to: '/contact', key: 'contact' },
] as const;

/** Routes whose real pages are built in later stages. Each renders an honest placeholder. */
export const plannedRoutes: string[] = [
  '/forgot-password',
];
