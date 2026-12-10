import { Pause, Play, SkipForward } from 'lucide-react'
import { t } from '../../shared/i18n'
import { displaySec, formatTime } from '../../shared/timer-logic'
import {
  PROGRESS_BLOCKS,
  type Language,
  type TimeDisplayMode,
  type TimerSnapshot
} from '../../shared/types'
import {
  ExpandButton,
  ICON_OUTLINE,
  ICON_PRIMARY,
  MINI_BAR,
  MINI_TIME,
  ON_BAR,
  ProgressBlocks
} from '../components/ViewParts'
import { cn } from '../lib/utils'
import { SHORTCUT_KEYS, withShortcutHint } from '../shortcuts'

const PHASE_KEY = {
  work: 'phase.work',
  shortBreak: 'phase.shortBreak',
  longBreak: 'phase.longBreak'
} as const

interface MiniTimerViewProps {
  snapshot: TimerSnapshot
  language: Language
  timeDisplay: TimeDisplayMode
  onToggle: () => void
  onSkip: () => void
  onExitMini: () => void
}

export function MiniTimerView({
  snapshot,
  language,
  timeDisplay,
  onToggle,
  onSkip,
  onExitMini
}: MiniTimerViewProps): React.JSX.Element {
  const toggleLabel = snapshot.running
    ? t(language, 'timer.pause')
    : snapshot.fresh
      ? t(language, 'timer.start')
      : t(language, 'timer.resume')

  const skipLabel = t(language, 'timer.skip')
  const expandLabel = t(language, 'titlebar.expand')
  const phaseLabel = t(language, PHASE_KEY[snapshot.phase])

  return (
    <div data-slot="mini-bar" className={MINI_BAR}>
      {/* The dot conveys the phase by colour alone, so name it for screen
          readers — and because the two break phases share one colour. */}
      <span
        className={cn(
          'mini-bar__dot size-2.5 shrink-0 rounded-full',
          snapshot.phase === 'work' ? 'bg-primary' : 'bg-info'
        )}
        role="img"
        aria-label={phaseLabel}
        title={phaseLabel}
      />
      <div data-slot="time-display" className={MINI_TIME}>
        {formatTime(displaySec(snapshot.remainingSec, snapshot.totalSec, timeDisplay))}
      </div>
      <ProgressBlocks variant="mini" count={PROGRESS_BLOCKS} filled={snapshot.filledBlocks} />
      <button
        type="button"
        className={cn('mini-bar__toggle', ICON_PRIMARY, ON_BAR)}
        data-variant="primary"
        aria-label={toggleLabel}
        aria-keyshortcuts={SHORTCUT_KEYS.toggle}
        title={withShortcutHint(toggleLabel, SHORTCUT_KEYS.toggle)}
        onClick={onToggle}
      >
        {snapshot.running ? (
          <Pause className="size-4" aria-hidden="true" />
        ) : (
          <Play className="size-4" aria-hidden="true" />
        )}
      </button>
      <button
        type="button"
        className={cn('mini-bar__icon-btn', ICON_OUTLINE, ON_BAR)}
        data-variant="outline"
        aria-label={skipLabel}
        aria-keyshortcuts={SHORTCUT_KEYS.skip}
        title={withShortcutHint(skipLabel, SHORTCUT_KEYS.skip)}
        onClick={onSkip}
      >
        <SkipForward className="size-4" aria-hidden="true" />
      </button>
      <ExpandButton label={expandLabel} onClick={onExitMini} />
    </div>
  )
}
