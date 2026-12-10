// Settings: the user stylesheet, after meguri's CustomCssSection. An on/off
// switch plus a button that opens custom.css (creating it from a template
// first). The switch works whether or not the file exists yet: turned on
// before the file is made, it applies the file as soon as it appears. No
// toasts in kizami: a file that fails to open says so in place.
import { useCallback, useState } from 'react'
import { FileCode } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Switch } from '@/components/ui/switch'
import type { CustomCss } from '@/hooks/useCustomCss'
import { t } from '../../../shared/i18n'
import type { Language } from '../../../shared/types'

export function CustomCssSection({
  language,
  customCss
}: {
  language: Language
  customCss: CustomCss
}): React.JSX.Element {
  const { state, setEnabled, pending } = customCss
  const [failed, setFailed] = useState(false)

  const openFile = useCallback(() => {
    setFailed(false)
    window.kizami.openCustomCss().catch(() => setFailed(true))
  }, [])

  return (
    <section className="flex flex-col gap-3 border-b border-border py-3">
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 flex-col">
          <span className="text-sm font-semibold text-bright-fg">
            {t(language, 'settings.customCss')}
          </span>
          <span className="text-xs text-muted">{t(language, 'settings.customCssDesc')}</span>
        </div>
        <Switch
          className="shrink-0"
          checked={state?.enabled ?? false}
          onCheckedChange={setEnabled}
          disabled={!state || pending}
          aria-label={t(language, 'settings.customCss')}
        />
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        {/* Selectable: the path is what the user looks for in a file manager. */}
        <span className="min-w-0 select-text break-all font-mono text-xs text-muted">
          {state?.path}
        </span>
        <Button variant="outline" size="sm" className="shrink-0 gap-1.5" onClick={openFile}>
          <FileCode className="size-4" />
          {t(language, 'settings.customCssOpen')}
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
