import { Clock, Settings, Timer, type LucideIcon } from 'lucide-react'
import { t } from '../../shared/i18n'
import type { Language } from '../../shared/types'
import { cn } from '../lib/utils'

export type RailItem = 'timer' | 'clock' | 'settings'

interface KizamiRailProps {
  language: Language
  active: RailItem
  /** A newer, non-skipped release was detected; marks Settings with a dot. */
  updateAvailable: boolean
  onSelectTimer: () => void
  onSelectClock: () => void
  onOpenSettings: () => void
}

// Rail button specs: guidelines/05-components.md.
const TILE = 'flex size-11 shrink-0 items-center justify-center rounded-card transition'
const TILE_IDLE = 'text-muted hover:bg-fg/10 hover:text-fg'
const TILE_SELECTED =
  'relative bg-primary/15 text-fg before:absolute before:inset-y-3 before:-left-2.5 before:w-0.75 before:rounded-full before:bg-primary'

export function KizamiRail({
  language,
  active,
  updateAvailable,
  onSelectTimer,
  onSelectClock,
  onOpenSettings
}: KizamiRailProps): React.JSX.Element {
  const item = (
    id: RailItem,
    Icon: LucideIcon,
    label: string,
    onClick: () => void,
    badge = false
  ): React.JSX.Element => (
    <button
      type="button"
      className={cn(
        `rail__${id}`,
        TILE,
        active === id ? TILE_SELECTED : TILE_IDLE,
        badge && 'relative'
      )}
      title={label}
      aria-label={label}
      aria-current={active === id ? 'page' : undefined}
      onClick={onClick}
    >
      <Icon className="size-5" />
      {badge && (
        <span className="absolute right-1.5 top-1.5 size-2.5 rounded-full border-2 border-chrome bg-info" />
      )}
    </button>
  )
  return (
    <nav
      data-slot="app-rail"
      className="flex w-16 shrink-0 flex-col items-center gap-2 bg-chrome pb-3 pt-1"
    >
      {item('timer', Timer, t(language, 'rail.timer'), onSelectTimer)}
      {item('clock', Clock, t(language, 'rail.clock'), onSelectClock)}
      <div className="h-px w-8 bg-border" />
      <div className="flex-1" />
      {item('settings', Settings, t(language, 'rail.settings'), onOpenSettings, updateAvailable)}
    </nav>
  )
}
