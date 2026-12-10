// Settings: update checks, in meguri's UpdateSection layout with kizami's
// behaviour: the current version, a startup-check switch, a manual check that
// reports inline, and the offered update with View and Skip.
import { useCallback, useEffect, useState } from 'react'
import { Download, Loader2, RefreshCw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Switch } from '@/components/ui/switch'
import { t } from '../../../shared/i18n'
import type { Language, UpdateCheckResult, UpdateStatus } from '../../../shared/types'

/**
 * Manual check progress. `result` and `error` are separate states on purpose:
 * a failed check must never read as "you're up to date".
 */
type CheckState =
  | { status: 'idle' }
  | { status: 'checking' }
  | { status: 'result'; result: UpdateCheckResult }
  | { status: 'error' }

const AUTO_CHECK_ID = 'update-auto-check'

export function UpdateSection({ language }: { language: Language }): React.JSX.Element {
  const [status, setStatus] = useState<UpdateStatus | null>(null)
  const [check, setCheck] = useState<CheckState>({ status: 'idle' })

  useEffect(() => {
    let active = true
    void window.kizami.getUpdateStatus().then((next) => {
      if (active) setStatus(next)
    })
    const off = window.kizami.onUpdateChanged((next) => setStatus(next))
    return () => {
      active = false
      off()
    }
  }, [])

  const checkNow = useCallback(() => {
    setCheck({ status: 'checking' })
    void window.kizami
      .checkForUpdate()
      .then((result) => setCheck(result ? { status: 'result', result } : { status: 'error' }))
      .catch(() => setCheck({ status: 'error' }))
  }, [])

  const skip = useCallback((version: string) => {
    void window.kizami.skipUpdateVersion(version).then(() => setCheck({ status: 'idle' }))
  }, [])

  // `check` only drives the one-line outcome message for a manual check. What is
  // actually offered comes solely from `status`, which the main process pushes on
  // every change — so the banner can never disagree with the gear badge, and a
  // stale manual result cannot hide an update found later by the startup check.
  const available = status?.available === true
  const latest = status?.latestVersion ?? null
  const url = status?.url ?? null

  // Selectable as a whole, like AboutSection: the version numbers this reports
  // are the same thing users paste into bug reports.
  return (
    <section className="flex select-text flex-col gap-3 border-b border-border py-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 flex-col">
          <h2 className="text-sm font-semibold text-bright-fg">{t(language, 'settings.update')}</h2>
          <span className="text-xs text-muted">
            {t(language, 'settings.updateCurrentVersion')} {status?.currentVersion ?? '—'}
          </span>
        </div>
        <Button
          variant="outline"
          size="sm"
          className="shrink-0 gap-1.5"
          onClick={checkNow}
          disabled={check.status === 'checking'}
        >
          {check.status === 'checking' ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <RefreshCw className="size-4" />
          )}
          {t(language, 'settings.updateCheckNow')}
        </Button>
      </div>

      <div className="flex items-center justify-between gap-3 text-sm text-fg">
        <label htmlFor={AUTO_CHECK_ID} className="min-w-0 cursor-pointer">
          {t(language, 'settings.updateAuto')}
        </label>
        <Switch
          id={AUTO_CHECK_ID}
          checked={status?.autoCheck ?? false}
          disabled={!status}
          onCheckedChange={(next) => {
            void window.kizami.setUpdateAutoCheck(next).then(setStatus)
          }}
        />
      </div>

      {check.status === 'checking' && (
        <p className="text-xs text-muted" role="status">
          {t(language, 'update.checking')}
        </p>
      )}
      {check.status === 'error' && (
        <p className="text-xs text-muted" role="status">
          {t(language, 'update.checkFailed')}
        </p>
      )}
      {check.status === 'result' && !check.result.available && (
        <p className="text-xs text-muted" role="status">
          {t(language, 'update.upToDate')}
        </p>
      )}

      {available && latest && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-card border border-primary/40 bg-primary/5 px-3 py-2">
          <span className="min-w-0 text-xs text-fg">
            {t(language, 'update.available')}{' '}
            <strong className="font-semibold text-bright-fg">{latest}</strong>
          </span>
          <div className="flex shrink-0 gap-2">
            {url && (
              <Button
                variant="default"
                size="sm"
                className="gap-1.5"
                onClick={() => void window.kizami.openReleasePage(url)}
              >
                <Download className="size-4" />
                {t(language, 'update.view')}
              </Button>
            )}
            <Button variant="outline" size="sm" onClick={() => skip(latest)}>
              {t(language, 'update.skip')}
            </Button>
          </div>
        </div>
      )}
    </section>
  )
}
