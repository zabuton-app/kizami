// The one-time move off the old built-in candy themes (kizami#25). A user
// whose settings predate the base16 themes still has `theme` set to one of
// the five candy themes; their look comes back as the bundled Candy CSS theme
// for it, over the default base16 family, with the appearance it had: dark
// for Night Pudding, light for the rest.
import { useEffect, useRef } from 'react'
import type { Settings } from '../../shared/types'
import { useTheme } from '../themes/ThemeProvider'

/** Runs the move once per start while `candyMigration` is 'pending'. Mount once, in App. */
export function useCandyMigration(
  settings: Settings | null,
  onSettings: (settings: Settings) => void
): void {
  const { setPreference } = useTheme()
  const started = useRef(false)
  const pending = settings?.candyMigration === 'pending'
  const theme = settings?.theme

  useEffect(() => {
    if (!pending || theme === undefined || started.current) return
    started.current = true
    void (async () => {
      try {
        await window.kizami.installBundledCssTheme(theme)
        setPreference(theme === 'nightPudding' ? 'dark' : 'light')
      } catch (e) {
        console.warn('[candyMigration] could not move to the Candy CSS theme', e)
      } finally {
        // Marked done even after a failure, so a broken copy is never retried
        // on every start.
        try {
          onSettings(await window.kizami.updateSettings({ candyMigration: 'done' }))
        } catch (e) {
          console.warn('[candyMigration] could not mark the move done', e)
        }
      }
    })()
  }, [pending, theme, setPreference, onSettings])
}
