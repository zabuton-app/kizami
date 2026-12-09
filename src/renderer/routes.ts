/**
 * The renderer's route paths, for the hash router in appRouter.tsx. The root
 * is the main view (the timer, or the clock when settings.clockMode is on).
 */
export const ROUTES = {
  main: '/',
  settings: '/settings'
} as const
