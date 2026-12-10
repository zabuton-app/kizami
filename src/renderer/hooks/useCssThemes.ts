// CSS theme files (<userData>/themes/*.css), after meguri's useCssThemes.
// Main owns the folder, its watcher and the pick. kizami has no react-query
// cache to share the state through, so the hook is mounted once, in App: it
// keeps the state, applies the picked theme to its <style> element, and hands
// the state and the picker down to the settings view.
import { useCallback, useEffect, useState } from 'react'
import type { CssThemesState } from '../../shared/types'
import { CUSTOM_CSS_STYLE_ID } from './useCustomCss'

const STYLE_ID = 'kizami-css-theme'

export interface CssThemes {
  state: CssThemesState | undefined
  select: (file: string | null) => void
  pending: boolean
}

/** The CSS themes and the pick, with the theme's <style> kept in step. Mount once. */
export function useCssThemes(): CssThemes {
  const [state, setState] = useState<CssThemesState>()
  const [inFlight, setInFlight] = useState(0)

  useEffect(() => {
    let active = true
    void window.kizami.getCssThemes().then((next) => {
      if (active) setState(next)
    })
    const off = window.kizami.onCssThemesChanged(setState)
    return () => {
      active = false
      off()
    }
  }, [])

  // Main answers invokes in the order they were sent, so the last pick's
  // answer is also the last one written here: a family picked while a file
  // pick is in flight still ends with no CSS theme.
  const select = useCallback((file: string | null) => {
    setInFlight((n) => n + 1)
    window.kizami
      .selectCssTheme(file)
      .then(setState)
      // A file removed just before it was picked: main refuses it, so read the
      // folder again rather than leave the list waiting for the watch.
      .catch(() => window.kizami.getCssThemes().then(setState))
      .catch((e: unknown) => console.warn('[cssThemes] failed to read the themes', e))
      .finally(() => setInFlight((n) => n - 1))
  }, [])

  const css = state?.css ?? ''
  useEffect(() => {
    let el = document.getElementById(STYLE_ID) as HTMLStyleElement | null
    if (!el) {
      // After the theme variables ThemeProvider injects at import time, and
      // before custom.css whichever of the two is created first, so that
      // personal tweaks win over the theme at equal specificity.
      el = document.createElement('style')
      el.id = STYLE_ID
      const custom = document.getElementById(CUSTOM_CSS_STYLE_ID)
      if (custom) custom.before(el)
      else document.head.appendChild(el)
    }
    // textContent: the file is only ever parsed as CSS, never as markup.
    el.textContent = css
  }, [css])

  return { state, select, pending: inFlight > 0 }
}
