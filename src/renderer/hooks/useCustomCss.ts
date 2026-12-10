// User stylesheet (<userData>/custom.css), after meguri's useCustomCss. Main
// owns the file, its watcher and the on/off switch, so the state is fetched
// over IPC. kizami has no react-query cache to share it through, so the hook
// is mounted once, in App: it keeps the state, applies the stylesheet to its
// <style> element, and hands the state and the switch down to the settings
// view.
import { useCallback, useEffect, useState } from 'react'
import type { CustomCssState } from '../../shared/types'

/** Also read by useCssThemes, which places the theme's <style> before it. */
export const CUSTOM_CSS_STYLE_ID = 'kizami-custom-css'

export interface CustomCss {
  state: CustomCssState | undefined
  setEnabled: (enabled: boolean) => void
  pending: boolean
}

/** The custom.css state and switch, with its <style> kept in step. Mount once. */
export function useCustomCss(): CustomCss {
  const [state, setState] = useState<CustomCssState>()
  const [inFlight, setInFlight] = useState(0)

  useEffect(() => {
    let active = true
    void window.kizami.getCustomCss().then((next) => {
      if (active) setState(next)
    })
    const off = window.kizami.onCustomCssChanged(({ css: next }) => {
      setState((prev) =>
        // An event that lands after the switch went off must not bring the
        // stylesheet back.
        prev?.enabled ? { ...prev, css: next } : prev
      )
    })
    return () => {
      active = false
      off()
    }
  }, [])

  const setEnabled = useCallback((enabled: boolean) => {
    setInFlight((n) => n + 1)
    window.kizami
      .setCustomCssEnabled(enabled)
      .then(setState)
      .catch((e: unknown) => console.warn('[customCss] failed to switch', e))
      .finally(() => setInFlight((n) => n - 1))
  }, [])

  const css = state?.enabled ? (state.css ?? '') : ''
  useEffect(() => {
    let el = document.getElementById(CUSTOM_CSS_STYLE_ID) as HTMLStyleElement | null
    if (!el) {
      // Appended last, after the theme variables ThemeProvider injects at
      // import time, so that equal-specificity rules here win.
      el = document.createElement('style')
      el.id = CUSTOM_CSS_STYLE_ID
      document.head.appendChild(el)
    }
    // textContent: the file is only ever parsed as CSS, never as markup.
    el.textContent = css
  }, [css])

  return { state, setEnabled, pending: inFlight > 0 }
}
