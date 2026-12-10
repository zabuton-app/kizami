// Settings: where CSS theme files live, after meguri's CssThemeSection. The
// files themselves are picked in the theme grid above; this section shows the
// folder and opens it. kizami has no theme gallery and no toasts: a folder
// that fails to open says so in place.
import { useCallback, useState } from 'react'
import { FolderOpen } from 'lucide-react'
import { Button } from '@/components/ui/button'
import type { CssThemes } from '@/hooks/useCssThemes'
import { t } from '../../../shared/i18n'
import type { Language } from '../../../shared/types'

export function CssThemeSection({
  language,
  cssThemes
}: {
  language: Language
  cssThemes: CssThemes
}): React.JSX.Element {
  const [failed, setFailed] = useState(false)

  const openFolder = useCallback(() => {
    setFailed(false)
    window.kizami.openCssThemesFolder().catch(() => setFailed(true))
  }, [])

  return (
    <section className="flex flex-col gap-3 border-b border-border py-3">
      <div className="flex min-w-0 flex-col">
        <span className="text-sm font-semibold text-bright-fg">
          {t(language, 'settings.cssThemes')}
        </span>
        <span className="text-xs text-muted">{t(language, 'settings.cssThemesDesc')}</span>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        {/* Selectable: the path is what the user looks for in a file manager. */}
        <span className="min-w-0 select-text break-all font-mono text-xs text-muted">
          {cssThemes.state?.dir}
        </span>
        <Button variant="outline" size="sm" className="shrink-0 gap-1.5" onClick={openFolder}>
          <FolderOpen className="size-4" />
          {t(language, 'settings.cssThemesOpenFolder')}
        </Button>
      </div>
      {failed && (
        <p className="text-xs text-error" role="status">
          {t(language, 'settings.openError')}
        </p>
      )}
    </section>
  )
}
