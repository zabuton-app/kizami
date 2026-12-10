import { Minimize2, X } from 'lucide-react'
import { t } from '../../shared/i18n'
import type { Language } from '../../shared/types'
import logo from '../assets/app-256.png'

/**
 * The title bar only exists in the normal view; mini mode draws its own bar
 * and uses the bar itself as the drag handle. The whole strip moves the
 * window; the buttons opt out of dragging so they stay clickable.
 */
interface TitleBarProps {
  language: Language
  /** The active screen's name. */
  title: string
  /** Settings has no mini toggle, as before. */
  showMini: boolean
  onToggleMini: () => void
  onClose: () => void
}

const BUTTON =
  'flex size-7 items-center justify-center rounded-control text-muted transition [-webkit-app-region:no-drag] hover:bg-fg/10 hover:text-fg'

export function TitleBar({
  language,
  title,
  showMini,
  onToggleMini,
  onClose
}: TitleBarProps): React.JSX.Element {
  return (
    <div
      data-slot="title-bar"
      className="flex h-(--kizami-title-bar-height) shrink-0 items-center gap-3 px-4 [-webkit-app-region:drag]"
    >
      <img src={logo} alt="" draggable={false} className="size-9 shrink-0" />
      <span className="min-w-0 flex-1 truncate text-sm font-semibold text-bright-fg">{title}</span>
      {showMini && (
        <button
          type="button"
          className={`titlebar__mini ${BUTTON}`}
          title={t(language, 'titlebar.mini')}
          aria-label={t(language, 'titlebar.mini')}
          onClick={onToggleMini}
        >
          <Minimize2 className="size-4" />
        </button>
      )}
      <button
        type="button"
        className={`titlebar__close ${BUTTON}`}
        title={t(language, 'titlebar.close')}
        aria-label={t(language, 'titlebar.close')}
        onClick={onClose}
      >
        <X className="size-4" />
      </button>
    </div>
  )
}
