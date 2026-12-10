// Settings: About (guideline 06), in meguri's AboutSection layout with
// kizami's content: the app and runtime versions, the GitHub link, the app's
// license and the bundled third-party notices.
import { useCallback, useEffect, useState } from 'react'
import { ExternalLink, Scale } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { GITHUB_URL, THIRD_PARTY, type AboutInfo } from '../../../shared/about'
import { t } from '../../../shared/i18n'
import type { Language } from '../../../shared/types'

const APP_NAME = '刻（kizami）'

export function AboutSection({ language }: { language: Language }): React.JSX.Element {
  const [info, setInfo] = useState<AboutInfo | null>(null)

  useEffect(() => {
    let active = true
    void window.kizami.aboutInfo().then((next) => {
      if (active) setInfo(next)
    })
    return () => {
      active = false
    }
  }, [])

  const open = useCallback((url: string) => {
    void window.kizami.openAboutUrl(url)
  }, [])

  // The section opts into selection as a whole: version strings get pasted into
  // bug reports, and the attributions below are notices we are obliged to
  // surface. The app has no Edit menu or context menu to copy them any other way.
  return (
    <section className="flex select-text flex-col gap-3 py-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 flex-col">
          <h2 className="text-sm font-semibold text-bright-fg">{t(language, 'settings.about')}</h2>
          <span className="text-xs text-muted">
            {info ? `${APP_NAME} ${t(language, 'about.version')} ${info.version}` : APP_NAME}
          </span>
          {info && (
            <span className="text-xs text-muted">
              Electron {info.electron} / Chromium {info.chrome} / Node {info.node}
            </span>
          )}
        </div>
        <Button
          variant="outline"
          size="sm"
          className="shrink-0 gap-1.5"
          onClick={() => open(GITHUB_URL)}
        >
          <ExternalLink className="size-4" />
          GitHub
        </Button>
      </div>

      <p className="text-xs text-muted">
        {t(language, 'about.appLicense')}{' '}
        <button
          type="button"
          className="cursor-pointer underline hover:text-fg"
          onClick={() => open(`${GITHUB_URL}/blob/main/LICENSE`)}
        >
          MIT License
        </button>
      </p>

      <div className="flex flex-col gap-2 border-t border-border pt-3">
        <span className="text-sm font-semibold text-bright-fg">
          {t(language, 'about.ossTitle')}
        </span>
        <p className="text-xs text-muted">{t(language, 'about.ossDesc')}</p>
        <ul className="flex flex-col gap-1.5">
          {THIRD_PARTY.map((entry) => (
            <li
              key={entry.name}
              className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 rounded-card border border-border bg-bg px-3 py-2"
            >
              <span className="flex min-w-0 items-center gap-2">
                <span className="truncate text-xs text-fg">{entry.name}</span>
                <span className="shrink-0 rounded-item border border-border px-1.5 py-0.5 text-2xs text-muted">
                  {entry.license}
                </span>
              </span>
              <span className="flex shrink-0 items-center gap-1">
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-6 gap-1 px-2 text-xs"
                  onClick={() => open(entry.licenseUrl)}
                >
                  <Scale className="size-3.5" />
                  {t(language, 'about.license')}
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-6 gap-1 px-2 text-xs"
                  onClick={() => open(entry.sourceUrl)}
                >
                  <ExternalLink className="size-3.5" />
                  {t(language, 'about.source')}
                </Button>
              </span>
            </li>
          ))}
        </ul>
        <button
          type="button"
          className="cursor-pointer self-start text-xs text-muted underline hover:text-fg"
          onClick={() => open(`${GITHUB_URL}/blob/main/package.json`)}
        >
          {t(language, 'about.fullDependencies')}
        </button>
      </div>
    </section>
  )
}
