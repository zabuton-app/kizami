import { createHashRouter } from 'react-router'
import { App } from './App'
import { ROUTES } from './routes'

/**
 * Hash routing, as the series uses (guideline 02): it is stable in a
 * file://-loaded renderer. App is the one layout route and reads the route
 * itself; the child routes carry no element. Keeping App the parent of every
 * path keeps it mounted across a navigation, so the IPC subscriptions, the
 * clock shift and the shortcuts survive opening and closing settings.
 */
export function createAppRouter(): ReturnType<typeof createHashRouter> {
  return createHashRouter([
    {
      path: ROUTES.main,
      element: <App />,
      children: [
        { path: ROUTES.settings.slice(1) },
        // An unknown hash (a stale link, a typo) shows the main view.
        { path: '*' }
      ]
    }
  ])
}
